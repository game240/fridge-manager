import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api } from '../../../api';
import { cn } from '../../../utils/cn';
import { dateAfter } from './itemDisplay';
import { SharedItemSwitch } from './SharedItemSwitch';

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
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState(dateAfter(3));
  const [zone, setZone] = useState('FRIDGE');
  const [quantity, setQuantity] = useState(1);
  const [isShared, setShared] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    try {
      await api.createItem({ name, expiryDate, zone, quantity, isShared, userId });
      onAdded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록하지 못했습니다.');
    }
  }
  return (
    <div
      className="fixed inset-0 z-[2] flex items-end justify-center bg-[#153b3229]"
      onClick={onClose}
    >
      <section
        className="w-full max-w-[560px] max-h-[92vh] overflow-auto rounded-t-[24px] bg-[#fbfcfa] p-[24px_20px_30px] shadow-[0_-10px_35px_#173e351c]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-[25px] flex items-center justify-between">
          <div>
            <p className="m-0 text-[11px] font-extrabold tracking-[0.14em] text-[#759086]">
              NEW ITEM
            </p>
            <h2>냉장고에 넣기</h2>
          </div>
          <button
            className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-transparent text-[#687a72]"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <label>
          무엇을 넣었나요?
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 우유"
          />
        </label>
        <div className="my-[10px] mb-5 flex flex-wrap gap-[6px]">
          {quickNames.map((value) => (
            <button
              key={value}
              className={cn(
                'rounded-[9px] border border-[#dce5e0] bg-white px-[11px] py-2 text-[12px] text-[#718079]',
                name === value && 'selected',
              )}
              onClick={() => setName(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <label>
          유통기한
          <div className="mb-[9px] flex flex-wrap gap-[6px]">
            {[
              [0, '오늘'],
              [3, '+3일'],
              [7, '+7일'],
              [14, '+14일'],
            ].map(([days, label]) => (
              <button
                key={String(days)}
                className={cn(expiryDate === dateAfter(Number(days)) && 'selected')}
                onClick={() => setExpiryDate(dateAfter(Number(days)))}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
          />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <label>
            보관 위치
            <select value={zone} onChange={(event) => setZone(event.target.value)}>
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
        <SharedItemSwitch checked={isShared} onChange={() => setShared(!isShared)} />
        {error && <p className="text-[13px] text-[#c24545]">{error}</p>}
        <button
          className="flex w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!name.trim()}
          onClick={submit}
        >
          냉장고에 등록하기 <Plus size={18} />
        </button>
      </section>
    </div>
  );
}
