export type ExpiryDateLabel = 'expiry' | 'best_before' | 'unknown';

export type ExpiryDateCandidate = {
  rawText: string;
  normalizedDate: string;
  label: ExpiryDateLabel;
  confidence?: number;
  rangeRole?: 'start' | 'end';
  needsConfirmation?: boolean;
};

export type OcrLine = {
  text: string;
  score?: number;
  box?: [number, number][];
};

export type ExpiryOcrResult = {
  candidates: ExpiryDateCandidate[];
  rawText: string[];
  lines: OcrLine[];
};

export type OcrStatus = 'idle' | 'loading' | 'recognizing' | 'parsing' | 'error';
