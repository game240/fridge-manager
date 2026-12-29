import { useRef, useState } from 'react';
import { Camera, LoaderCircle, RotateCcw } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { parseExpiryWithLlm, shouldUseLlm } from './llmExpiryParser';
import { recognizeExpiry } from './ocrEngine';
import type { ExpiryDateCandidate, OcrStatus } from './ocrTypes';

type ExpiryOcrCaptureProps = {
  onDateDetected: (date: string, candidate: ExpiryDateCandidate) => void;
};

const statusMessages: Record<Exclude<OcrStatus, 'idle' | 'error'>, string> = {
  loading: '문자 인식 기능을 준비하고 있어요...',
  recognizing: '사진에서 유통기한을 찾고 있어요...',
  parsing: '인식한 날짜의 의미를 확인하고 있어요...',
};

export function ExpiryOcrCapture({ onDateDetected }: ExpiryOcrCaptureProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<OcrStatus>('idle');
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<ExpiryDateCandidate[]>([]);
  const [rawText, setRawText] = useState<string[]>([]);

  async function recognize(file: File) {
    setError('');
    setCandidates([]);
    setRawText([]);
    setStatus('loading');
    try {
      setStatus('recognizing');
      const result = await recognizeExpiry(file);
      let candidates = result.candidates;
      setRawText(result.rawText);
      if (shouldUseLlm(result)) {
        setStatus('parsing');
        try {
          const llmCandidate = await parseExpiryWithLlm(result);
          if (llmCandidate) candidates = [llmCandidate];
        } catch {
          // Keep the rule-based candidates when the optional LLM parser is unavailable.
        }
      }
      setCandidates(candidates);
      const preferredCandidate =
        candidates.find((candidate) => candidate.rangeRole === 'end') ??
        (candidates.length === 1 ? candidates[0] : undefined);
      if (preferredCandidate && !preferredCandidate.needsConfirmation) {
        setCandidates([preferredCandidate]);
        const candidate = preferredCandidate;
        onDateDetected(candidate.normalizedDate, candidate);
      } else if (candidates.length === 0) {
        setError('유통기한 날짜를 찾지 못했어요. 날짜가 잘 보이게 다시 찍어 주세요.');
      }
    } catch {
      setStatus('error');
      setError('문자 인식을 준비하지 못했어요. 사진을 다시 선택하거나 날짜를 직접 입력해 주세요.');
    } finally {
      setStatus((current) => (current === 'error' ? current : 'idle'));
    }
  }

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const [file] = event.target.files ?? [];
    event.target.value = '';
    if (!file) return;
    void recognize(file);
  }

  return (
    <div className="grid gap-2">
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onFileChange}
      />
      <button
        type="button"
        className={cn(
          'flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-[#9bcab5] bg-[#e8f1ed] px-3 py-2 text-[12px] font-bold text-[#31755e] transition-colors hover:bg-[#dceee5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        )}
        disabled={status !== 'idle' && status !== 'error'}
        onClick={() => inputRef.current?.click()}
      >
        {status !== 'idle' && status !== 'error' ? (
          <LoaderCircle className="animate-spin" size={16} />
        ) : (
          <Camera size={16} />
        )}
        {status !== 'idle' && status !== 'error'
          ? statusMessages[status]
          : '사진으로 유통기한 입력'}
      </button>
      {(candidates.length > 1 || candidates.some((candidate) => candidate.needsConfirmation)) && (
        <div
          className="grid gap-2 rounded-xl border border-[#dce5e0] bg-white p-3"
          role="group"
          aria-label="유통기한 후보"
        >
          <p className="m-0 text-[12px] font-bold text-[#36564b]">
            {candidates.length === 1
              ? '이 날짜가 유통기한인지 확인해 주세요'
              : '날짜 후보를 선택해 주세요'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {candidates.map((candidate) => (
              <button
                key={`${candidate.normalizedDate}-${candidate.rawText}`}
                type="button"
                className="rounded-lg border border-[#dce5e0] bg-[#f7faf8] px-2 py-2 text-[12px] font-bold text-[#36564b] hover:bg-[#e8f1ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
                onClick={() => onDateDetected(candidate.normalizedDate, candidate)}
              >
                {candidate.normalizedDate}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && (
        <p className="m-0 text-[12px] text-[#c24545]" role="alert">
          {error}
        </p>
      )}
      {rawText.length > 0 && candidates.length > 0 && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#687a72]">
          <span className="min-w-0 truncate">읽은 글자: {rawText.join(' ')}</span>
          <button
            type="button"
            className="flex shrink-0 items-center gap-1 font-bold text-[#4b8975] hover:text-[#31755e]"
            onClick={() => inputRef.current?.click()}
          >
            <RotateCcw size={13} /> 다시 찍기
          </button>
        </div>
      )}
    </div>
  );
}
