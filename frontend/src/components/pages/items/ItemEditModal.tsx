import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api, Item } from '@/api';
import { Input } from '../../atoms/Input';
import { Select } from '../../atoms/Select';
import { DateField } from './DateField';
import { SharedItemSwitch } from './SharedItemSwitch';
import { useModalBehavior } from './useModalBehavior';

export function ItemEditModal({
  item,
  currentUserId,
  onClose,
  onSaved,
}: {
  item: Item;
  currentUserId: number;
  onClose: () => void;
  onSaved: (item: Item) => void;
}) {
  const modalRef = useRef<HTMLElement>(null);
  useModalBehavior(modalRef, onClose);
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(item.quantity);
  const [expiryDate, setExpiryDate] = useState(item.expiryDate.slice(0, 10));
  const [zone, setZone] = useState(item.zone);
  const [isShared, setShared] = useState(item.isShared);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const updateItemMutation = useMutation({
    mutationFn: () =>
      api.updateItem(item.id, {
        userId: currentUserId,
        name: name.trim(),
        quantity,
        expiryDate,
        zone,
        isShared,
      }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
      void queryClient.invalidateQueries({ queryKey: ['expiry-items'] });
      onSaved(updated);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : '수정하지 못했습니다.');
    },
  });

  async function save() {
    if (!name.trim()) {
      setError('품목명을 입력해 주세요.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateItemMutation.mutateAsync();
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
        aria-labelledby="edit-item-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="edit-item-title">품목 수정</h2>
          </div>
          <button
            className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-transparent text-[#687a72]"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <label className="grid gap-2 font-medium">
          품목명
          <Input value={name} onChange={(event) => setName(event.target.value)} />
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
        <label className="grid gap-2 font-medium">
          유통기한
          <DateField value={expiryDate} label="유통기한" onChange={setExpiryDate} />
        </label>
        <SharedItemSwitch checked={isShared} onChange={() => setShared(!isShared)} />
        {error && <p className="m-0 text-[13px] text-[#c24545]">{error}</p>}
        <div className="flex gap-2">
          <button
            className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
            onClick={onClose}
          >
            취소
          </button>
          <button
            className="flex min-h-11 flex-1 items-center justify-center gap-2.25 rounded-xl border border-[#173e35] bg-[#173e35] px-[18px] py-3.5 font-bold text-white transition-colors hover:bg-[#245448] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
            disabled={saving}
            onClick={save}
          >
            {saving ? '저장 중...' : '저장하기'}
          </button>
        </div>
      </section>
    </div>
  );
}
