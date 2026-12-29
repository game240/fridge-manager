export type ExpiryDateLabel = 'expiry' | 'best_before' | 'unknown';

export type ExpiryDateCandidate = {
  rawText: string;
  normalizedDate: string;
  label: ExpiryDateLabel;
  confidence?: number;
  rangeRole?: 'start' | 'end';
  needsConfirmation?: boolean;
};

export type ExpiryOcrResult = {
  candidates: ExpiryDateCandidate[];
  rawText: string[];
};

export type OcrStatus = 'idle' | 'loading' | 'recognizing' | 'error';
