import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { api, type Item } from '@/api';
import { cn } from '@/utils/cn';
import { Input } from '../../atoms/Input';
import { Select } from '../../atoms/Select';
import { DateField } from './DateField';
import { dateAfter } from './itemDisplay';
import { SharedItemSwitch } from './SharedItemSwitch';
import { useModalBehavior } from './useModalBehavior';
import { ExpiryOcrCapture } from './ocr/ExpiryOcrCapture';

const quickNames = ['우유', '계란', '두부', '닭가슴살', '반찬', '김치'];

export function AddItem({
  userId,
  onClose,
  onAdded,
}: {
  userId: number;
  onClose: () => void;
  onAdded: () => void;
}) {
  const modalRef = useRef<HTMLElement>(null);
  useModalBehavior(modalRef, onClose);
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState(dateAfter(3));
  const [zone, setZone] = useState<Item['zone']>('FRIDGE');
  const [quantity, setQuantity] = useState(1);
  const [isShared, setShared] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const createItemMutation = useMutation({
    mutationFn: () => api.createItem({ name, expiryDate, zone, quantity, isShared, userId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-notice'] });
      void queryClient.invalidateQueries({ queryKey: ['expiry-items'] });
      onAdded();
      onClose();
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : '등록하지 못했습니다.');
    },
  });
  async function submit() {
    if (saving || createItemMutation.isPending) return;
    setSaving(true);
    setError('');
    try {
      await createItemMutation.mutateAsync();
    } catch {
      // The mutation error is rendered below.
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-[2] flex items-end justify-center bg-[#153b3229]"
      onClick={onClose}
    >
      <section
        ref={modalRef}
        className="grid max-h-[92dvh] w-full max-w-[560px] gap-4 overflow-auto overscroll-contain rounded-t-[24px] bg-[#fbfcfa] px-5 pb-[calc(30px_+_env(safe-area-inset-bottom))] pt-6 shadow-[0_-10px_35px_#173e351c]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="m-0 text-[11px] font-extrabold tracking-[0.14em] text-[#586a61]">
              NEW ITEM
            </p>
            <h2 id="add-item-title">냉장고에 넣기</h2>
          </div>
          <button
            className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-transparent text-[#687a72]"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <label className="grid gap-2 font-medium">
          무엇을 넣었나요?
          <Input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 우유"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {quickNames.map((value) => (
            <button
              key={value}
              className={cn(
                'min-h-10 rounded-[10px] border border-[#dce5e0] bg-white px-3 py-2 text-[12px] font-medium text-[#586a61] transition-colors hover:border-[#b9d0c5] hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2',
                name === value && 'border-[#9bcab5] bg-[#e8f1ed] font-bold text-[#31755e]',
              )}
              onClick={() => setName(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <label className="grid gap-2 font-medium">
          유통기한
          <div className="grid grid-cols-4 gap-2">
            {[
              [0, '오늘'],
              [3, '+3일'],
              [7, '+7일'],
              [14, '+14일'],
            ].map(([days, label]) => (
              <button
                key={String(days)}
                className={cn(
                  'min-h-10 w-full rounded-[10px] border border-[#dce5e0] bg-white px-2 py-2 text-[12px] font-medium text-[#586a61] transition-colors hover:border-[#b9d0c5] hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2',
                  expiryDate === dateAfter(Number(days)) &&
                    'border-[#9bcab5] bg-[#e8f1ed] font-bold text-[#31755e]',
                )}
                onClick={() => setExpiryDate(dateAfter(Number(days)))}
              >
                {label}
              </button>
            ))}
          </div>
          <DateField value={expiryDate} label="유통기한" onChange={setExpiryDate} />
          <ExpiryOcrCapture
            onDateDetected={(date) => {
              setExpiryDate(date);
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-2 font-medium">
            보관 위치
            <Select value={zone} onChange={(event) => setZone(event.target.value as Item['zone'])}>
              <option value="FRIDGE">냉장</option>
              <option value="FREEZER">냉동</option>
            </Select>
          </label>
          <label className="grid gap-2 font-medium">
            수량
            <div className="flex h-[47px] items-center justify-between rounded-xl border border-[#dce5e0] bg-white p-1">
              <button
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce5e0] bg-white text-[#4b8975] transition-colors hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="수량 줄이기"
              >
                −
              </button>
              <strong>{quantity}</strong>
              <button
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce5e0] bg-white text-[#4b8975] transition-colors hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
                onClick={() => setQuantity(quantity + 1)}
                aria-label="수량 늘리기"
              >
                +
              </button>
            </div>
          </label>
        </div>
        <SharedItemSwitch checked={isShared} onChange={() => setShared(!isShared)} />
        {error && <p className="m-0 text-[13px] text-[#c24545]">{error}</p>}
        <button
          className="flex w-full items-center justify-center gap-2.25 rounded-xl border border-[#173e35] bg-[#173e35] px-[18px] py-3.5 font-bold text-white transition-colors hover:bg-[#245448] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!name.trim() || saving}
          onClick={submit}
        >
          {saving ? '등록 중...' : '냉장고에 등록하기'} <Plus size={18} />
        </button>
      </section>
    </div>
  );
}
