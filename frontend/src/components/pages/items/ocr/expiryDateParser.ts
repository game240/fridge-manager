import type { ExpiryDateCandidate, ExpiryDateLabel } from './ocrTypes';

type OcrLine = { text: string; score?: number };
type DateMatch = { match: string; date: string; score: number; index: number };

const expiryLabelPattern = /유통기한|소비기한|까지|exp(?:iry)?\.?|best\s*before/i;
const manufacturingLabelPattern = /제조일자|제조일|제조|mfg(?:\.)?/i;
const rangePattern = /부터|~|까지/;

function normalizeDigits(value: string) {
  return value.replace(/[０-９]/g, (digit) =>
    String.fromCharCode(digit.charCodeAt(0) - 0xff10 + 0x30),
  );
}

function normalizeText(value: string) {
  return normalizeDigits(value)
    .replace(/[년월일]/g, (character) => (character === '년' ? '-' : character === '월' ? '-' : ''))
    .replace(/[\s]+/g, ' ')
    .trim();
}

function getKstTodayIso() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isRealDate(year: number, month: number, day: number) {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function normalizeDate(year: number, month: number, day: number) {
  if (!isRealDate(year, month, day)) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDateCandidates(text: string) {
  const normalized = normalizeText(text);
  const matches: DateMatch[] = [];
  const datePattern = /(?:^|[^\d])(\d{4})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})(?!\d)/g;
  const spacedDatePattern = /(?:^|[^\d])(\d{4})\s+(\d{1,2})\s+(\d{1,2})(?!\d)/g;
  const shortDatePattern = /(?:^|[^\d])(\d{2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})(?!\d)/g;
  const compactDatePattern = /(?:^|[^\d])(20\d{2})(\d{2})(\d{2})(?!\d)/g;

  for (const match of normalized.matchAll(datePattern)) {
    const date = normalizeDate(Number(match[1]), Number(match[2]), Number(match[3]));
    if (date && match.index !== undefined) {
      matches.push({ match: match[0].trim(), date, score: 30, index: match.index });
    }
  }
  for (const match of normalized.matchAll(spacedDatePattern)) {
    const date = normalizeDate(Number(match[1]), Number(match[2]), Number(match[3]));
    if (date && match.index !== undefined) {
      matches.push({ match: match[0].trim(), date, score: 25, index: match.index });
    }
  }
  for (const match of normalized.matchAll(shortDatePattern)) {
    const date = normalizeDate(2000 + Number(match[1]), Number(match[2]), Number(match[3]));
    if (date && match.index !== undefined) {
      matches.push({ match: match[0].trim(), date, score: 20, index: match.index });
    }
  }
  for (const match of normalized.matchAll(compactDatePattern)) {
    const date = normalizeDate(Number(match[1]), Number(match[2]), Number(match[3]));
    if (date && match.index !== undefined) {
      matches.push({ match: match[0].trim(), date, score: 25, index: match.index });
    }
  }

  return matches.sort((left, right) => left.index - right.index);
}

function getLabel(text: string): { label: ExpiryDateLabel; score: number } {
  if (expiryLabelPattern.test(text)) {
    return { label: /소비기한|best\s*before/i.test(text) ? 'best_before' : 'expiry', score: 40 };
  }
  if (manufacturingLabelPattern.test(text)) return { label: 'unknown', score: -35 };
  return { label: 'unknown', score: 0 };
}

function getDateLabel(text: string, dateMatch: DateMatch) {
  const contextBefore = text.slice(Math.max(0, dateMatch.index - 20), dateMatch.index);
  const contextAfter = text.slice(
    dateMatch.index + dateMatch.match.length,
    dateMatch.index + dateMatch.match.length + 20,
  );
  const localLabel = getLabel(`${contextBefore} ${contextAfter}`);
  if (manufacturingLabelPattern.test(contextBefore) && !expiryLabelPattern.test(contextBefore)) {
    return { label: 'unknown' as const, score: -35 };
  }
  return localLabel;
}

export function parseExpiryCandidates(lines: OcrLine[]) {
  const candidates = new Map<string, ExpiryDateCandidate & { rank: number }>();
  const rawText = lines.map((line) => line.text.trim()).filter(Boolean);
  const today = getKstTodayIso();

  lines.forEach((line, index) => {
    const text = normalizeText(line.text);
    if (!text) return;
    const dateMatches = parseDateCandidates(text);
    const isRange = dateMatches.length > 1 && rangePattern.test(text);
    const neighboringText = [lines[index - 1]?.text, lines[index + 1]?.text]
      .filter(Boolean)
      .join(' ');
    const neighboringLabel = getLabel(neighboringText);

    dateMatches.forEach((dateMatch, dateIndex) => {
      const localLabel = getDateLabel(text, dateMatch);
      const hasLocalLabel = localLabel.label !== 'unknown' || localLabel.score < 0;
      const inheritedLabel = hasLocalLabel ? localLabel : neighboringLabel;
      const isRangeEnd = isRange && dateIndex === dateMatches.length - 1;
      const rangeRole = isRange ? (isRangeEnd ? 'end' : 'start') : undefined;
      const effectiveLabel = isRangeEnd ? 'expiry' : inheritedLabel.label;
      const labelScore = isRangeEnd ? Math.max(40, inheritedLabel.score) : inheritedLabel.score;
      const temporalScore = dateMatch.date < today ? -8 : 4;
      const rangeScore = isRange ? (isRangeEnd ? 80 : -20) : 0;
      const confidence = Math.max(0, Math.min(1, (line.score ?? 0.7) + labelScore / 100));
      const rank =
        dateMatch.score + labelScore + temporalScore + rangeScore + (line.score ?? 0) * 10;
      const candidate: ExpiryDateCandidate & { rank: number } = {
        rawText: dateMatch.match || text,
        normalizedDate: dateMatch.date,
        label: effectiveLabel,
        confidence,
        rangeRole,
        needsConfirmation: effectiveLabel === 'unknown',
        rank,
      };
      const previous = candidates.get(candidate.normalizedDate);
      if (!previous || candidate.rank > previous.rank)
        candidates.set(candidate.normalizedDate, candidate);
    });
  });

  return {
    candidates: [...candidates.values()]
      .sort((left, right) => right.rank - left.rank)
      .map(({ rank: _rank, ...candidate }) => candidate),
    rawText,
  };
}
