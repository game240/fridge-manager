import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type OcrLineInput = {
  text: string;
  score?: number;
  box?: number[][];
};

type ExpiryLabel = 'expiry' | 'best_before' | 'unknown';

export type LlmExpiryResult = {
  expiryDate: string;
  label: ExpiryLabel;
  confidence: number;
  evidence: string;
  needsConfirmation: boolean;
};

type ParseExpiryInput = {
  lines: OcrLineInput[];
  today: string;
  timezone: 'Asia/Seoul';
};

type OpenAiResponse = {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
};

const SYSTEM_PROMPT = [
  'You parse OCR text from Korean food packaging to identify the expiry or best-before date.',
  'Return one JSON object only with keys expiryDate, label, confidence, evidence, needsConfirmation.',
  'expiryDate must be YYYY-MM-DD or null when no date can be identified.',
  'label must be one of expiry, best_before, unknown.',
  'Choose the end date for a range such as from X to Y or X~Y.',
  'Do not treat a manufacturing date as an expiry date unless the text clearly indicates it.',
  'Use the supplied OCR text and scores as evidence. Never invent a date.',
  'Set needsConfirmation to true when the label or date meaning is uncertain.',
].join(' ');

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);

  constructor(private readonly config: ConfigService) {}

  async parseExpiry(input: ParseExpiryInput) {
    if (!this.isRealDate(input.today)) {
      throw new BadRequestException('Invalid today date');
    }
    const settings = this.getSettings();
    if (!settings) return { enabled: false, result: null };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), settings.timeoutMs);
    try {
      const response = await fetch(settings.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: settings.model,
          temperature: 0,
          max_tokens: 300,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: JSON.stringify({
                lines: this.sanitizeLines(input.lines),
                today: input.today,
                timezone: input.timezone,
              }),
            },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        this.logger.warn(`LLM upstream returned HTTP ${String(response.status)}`);
        throw new ServiceUnavailableException('LLM parser is unavailable');
      }

      const payload = (await response.json()) as OpenAiResponse;
      const content = this.getContent(payload);
      const parsed = this.parseJson(content);
      const result = this.validateResult(parsed);
      return { enabled: true, result };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      const reason = error instanceof DOMException && error.name === 'AbortError' ? 'timeout' : 'request-failed';
      this.logger.warn(`LLM parser ${reason}`);
      throw new ServiceUnavailableException('LLM parser is unavailable');
    } finally {
      clearTimeout(timeout);
    }
  }

  private sanitizeLines(lines: OcrLineInput[]) {
    return lines.map((line) => ({
      text: line.text,
      ...(line.score === undefined ? {} : { score: line.score }),
      ...(this.isValidBox(line.box) ? { box: line.box } : {}),
    }));
  }

  private isValidBox(box: number[][] | undefined): box is number[][] {
    return Boolean(
      box &&
        box.length > 0 &&
        box.length <= 4 &&
        box.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every((value) => typeof value === 'number' && Number.isFinite(value)),
        ),
    );
  }

  private getSettings() {
    const enabled = this.config.get<string>('EXPIRY_LLM_ENABLED', 'false').toLowerCase() === 'true';
    const baseUrl = this.config.get<string>('EXPIRY_LLM_BASE_URL')?.trim();
    const model = this.config.get<string>('EXPIRY_LLM_MODEL')?.trim();
    if (!enabled || !baseUrl || !model) return null;

    const endpoint = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl.replace(/\/$/, '')}/chat/completions`;
    const configuredTimeout = Number(this.config.get<string>('EXPIRY_LLM_TIMEOUT_MS', '5000'));
    const timeoutMs = Number.isFinite(configuredTimeout)
      ? Math.min(15000, Math.max(1000, configuredTimeout))
      : 5000;
    return {
      endpoint,
      model,
      apiKey: this.config.get<string>('EXPIRY_LLM_API_KEY')?.trim(),
      timeoutMs,
    };
  }

  private getContent(payload: OpenAiResponse) {
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.map((part) => part.text ?? '').join('');
    throw new ServiceUnavailableException('LLM parser returned an invalid response');
  }

  private parseJson(content: string) {
    const normalized = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try {
      return JSON.parse(normalized) as Record<string, unknown>;
    } catch {
      throw new ServiceUnavailableException('LLM parser returned invalid JSON');
    }
  }

  private validateResult(value: Record<string, unknown>): LlmExpiryResult | null {
    if (value.expiryDate === null) return null;
    if (typeof value.expiryDate !== 'string' || !this.isRealDate(value.expiryDate)) {
      throw new ServiceUnavailableException('LLM parser returned an invalid date');
    }
    const label = value.label;
    if (label !== 'expiry' && label !== 'best_before' && label !== 'unknown') {
      throw new ServiceUnavailableException('LLM parser returned an invalid label');
    }
    if (typeof value.confidence !== 'number' || !Number.isFinite(value.confidence) || value.confidence < 0 || value.confidence > 1) {
      throw new ServiceUnavailableException('LLM parser returned an invalid confidence');
    }
    if (typeof value.evidence !== 'string' || value.evidence.length > 500) {
      throw new ServiceUnavailableException('LLM parser returned invalid evidence');
    }
    if (typeof value.needsConfirmation !== 'boolean') {
      throw new ServiceUnavailableException('LLM parser returned an invalid confirmation flag');
    }
    return {
      expiryDate: value.expiryDate,
      label,
      confidence: value.confidence,
      evidence: value.evidence,
      needsConfirmation:
        value.needsConfirmation || label === 'unknown' || value.confidence < 0.8,
    };
  }

  private isRealDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }
}
