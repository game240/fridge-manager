import { useState } from 'react';
import { X } from 'lucide-react';
import { api, Item } from '../../../api';
import { SharedItemSwitch } from './SharedItemSwitch';

export function ItemEditModal({
  item,
  onClose,
  onSaved,
}: {
  item: Item;
  onClose: () => void;
  onSaved: (item: Item) => void;
}) {
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(item.quantity);
  const [expiryDate, setExpiryDate] = useState(item.expiryDate.slice(0, 10));
  const [zone, setZone] = useState(item.zone);
  const [isShared, setShared] = useState(item.isShared);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim()) {
      setError('품목명을 입력해 주세요.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await api.updateItem(item.id, {
        name: name.trim(),
        quantity,
        expiryDate,
        zone,
        isShared,
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : '수정하지 못했습니다.');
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
        className="w-full max-w-[560px] max-h-[92vh] overflow-auto rounded-t-[24px] bg-[#fbfcfa] p-[24px_20px_30px] shadow-[0_-10px_35px_#173e351c] grid gap-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-item-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-[25px] flex items-center justify-between">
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
        <label>
          품목명
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <label>
            보관 위치
            <select value={zone} onChange={(event) => setZone(event.target.value as Item['zone'])}>
              <option value="FRIDGE">냉장</option>
              <option value="FREEZER">냉동</option>
            </select>
          </label>
          <label>
            수량
            <div className="flex h-[47px] items-center justify-between rounded-xl border border-[#dce5e0] bg-white p-[5px]">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
              <strong>{quantity}</strong>
              <button onClick={() => setQuantity(quantity + 1)}>+</button>
            </div>
          </label>
        </div>
        <label>
          유통기한
          <input
            type="date"
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
          />
        </label>
        <SharedItemSwitch checked={isShared} onChange={() => setShared(!isShared)} />
        {error && <p className="text-[13px] text-[#c24545]">{error}</p>}
        <div className="mt-6 flex gap-2">
          <button
            className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
            onClick={onClose}
          >
            취소
          </button>
          <button
            className="flex min-h-11 flex-1 items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white"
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
