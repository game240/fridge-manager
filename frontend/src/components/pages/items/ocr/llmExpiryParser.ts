import { api } from '../../../../api';
import { getKstTodayIso } from './expiryDateParser';
import type { ExpiryDateCandidate, ExpiryOcrResult } from './ocrTypes';

export function shouldUseLlm(result: ExpiryOcrResult) {
  return result.lines.length > 0;
}

export async function parseExpiryWithLlm(
  result: ExpiryOcrResult,
): Promise<ExpiryDateCandidate | null> {
  const response = await api.parseExpiry({
    lines: result.lines,
    today: getKstTodayIso(),
    timezone: 'Asia/Seoul',
  });
  if (!response.enabled || !response.result) return null;
  return {
    rawText: response.result.evidence || response.result.expiryDate,
    normalizedDate: response.result.expiryDate,
    label: response.result.label,
    confidence: response.result.confidence,
    needsConfirmation: response.result.needsConfirmation,
  };
}
