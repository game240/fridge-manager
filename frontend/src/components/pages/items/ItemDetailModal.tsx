import { X } from 'lucide-react';
import { Item } from '../../../api';
import { expiryState, formatDate } from './itemDisplay';

export function ItemDetailModal({
  item,
  onClose,
  onEdit,
}: {
  item: Item;
  onClose: () => void;
  onEdit: () => void;
}) {
  const state = expiryState(item.expiryDate);
  return (
    <div
      className="fixed inset-0 z-[2] flex items-center justify-center bg-[#153b3229] p-5"
      onClick={onClose}
    >
      <section
        className="w-full max-w-[400px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533] pb-[22px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-[25px] flex items-center justify-between">
          <div>
            <p className="m-0 text-[11px] font-extrabold tracking-[0.14em] text-[#759086]">
              품목 정보
            </p>
            <h2 id="item-detail-title">{item.name}</h2>
          </div>
          <button
            className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-transparent text-[#687a72]"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <div className="my-1 mb-[22px] grid border-t border-[#e3ebe6]">
          <div>
            <span>남은 수량</span>
            <strong>{item.quantity}개</strong>
          </div>
          <div>
            <span>최초 수량</span>
            <strong>{item.initialQuantity}개</strong>
          </div>
          <div>
            <span>보관 위치</span>
            <strong>{item.zone === 'FRIDGE' ? '냉장' : '냉동'}</strong>
          </div>
          <div>
            <span>유통기한</span>
            <strong className={state === 'overdue' ? 'text-[#c44545]' : ''}>
              {formatDate(item.expiryDate)}
            </strong>
          </div>
          <div>
            <span>상태</span>
            <strong>
              {state === 'overdue' ? '기한 지남' : state === 'expiring' ? '곧 만료' : '보관 중'}
            </strong>
          </div>
          <div>
            <span>담당자</span>
            <strong>{item.user.name}</strong>
          </div>
          <div>
            <span>공용 여부</span>
            <strong>{item.isShared ? '공용' : '개인'}</strong>
          </div>
        </div>
        <button
          className="flex w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
          onClick={onEdit}
        >
          수정하기
        </button>
      </section>
    </div>
  );
}
