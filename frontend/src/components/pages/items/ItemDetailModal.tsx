import { useRef } from 'react';
import { X } from 'lucide-react';
import { Item } from '../../../api';
import { cn } from '../../../utils/cn';
import { expiryState, formatDate } from './itemDisplay';
import { useModalBehavior } from './useModalBehavior';

export function ItemDetailModal({
  item,
  onClose,
  onEdit,
  onDelete,
  canDelete,
}: {
  item: Item;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const state = expiryState(item.expiryDate);
  const modalRef = useRef<HTMLElement>(null);
  useModalBehavior(modalRef, onClose);
  const detailRows = [
    { label: '남은 수량', value: `${item.quantity}개` },
    { label: '최초 수량', value: `${item.initialQuantity}개` },
    { label: '보관 위치', value: item.zone === 'FRIDGE' ? '냉장' : '냉동' },
    { label: '유통기한', value: formatDate(item.expiryDate) },
    {
      label: '상태',
      value: state === 'overdue' ? '기한 지남' : state === 'expiring' ? '곧 만료' : '보관 중',
      valueClassName: state === 'overdue' ? 'text-[#c44545]' : undefined,
    },
    { label: '담당자', value: item.user.name },
    { label: '공용 여부', value: item.isShared ? '공용' : '개인' },
  ];

  return (
    <div
      className="fixed inset-0 z-[2] flex items-center justify-center bg-[#153b3229] p-5"
      onClick={onClose}
    >
      <section
        ref={modalRef}
        className="w-full max-w-[400px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533] pb-[22px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-[25px] flex items-center justify-between">
          <div>
            <p className="m-0 text-[11px] font-extrabold tracking-[0.14em] text-[#586a61]">
              품목 정보
            </p>
            <h2 id="item-detail-title">{item.name}</h2>
          </div>
          <button
            className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-transparent text-[#687a72] transition-colors hover:bg-[#eef4f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
            onClick={onClose}
            aria-label="상세 모달 닫기"
          >
            <X />
          </button>
        </div>
        <div className="mb-6 grid gap-3">
          {detailRows.map(({ label, value, valueClassName }) => (
            <div key={label} className="flex items-center justify-between gap-4">
              <span className="shrink-0 text-[12px] font-medium text-[#586a61]">{label}</span>
              <strong
                className={cn(
                  'min-w-0 max-w-[68%] break-words text-right text-[13px] font-bold text-[#36564b]',
                  valueClassName,
                )}
              >
                {value}
              </strong>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {canDelete && (
            <button
              className="flex min-h-11 items-center justify-center rounded-xl border border-[#edc3bf] bg-[#fff7f6] px-3 text-[14px] font-bold text-[#b64a43] transition-colors hover:bg-[#fff0ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c44545] focus-visible:ring-offset-2"
              onClick={onDelete}
            >
              삭제하기
            </button>
          )}
          <button
            className={cn(
              'flex min-h-11 w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-3 text-[14px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45',
              !canDelete && 'col-span-2',
            )}
            onClick={onEdit}
          >
            수정하기
          </button>
        </div>
      </section>
    </div>
  );
}
