import { Check } from 'lucide-react';
import type { Item, ItemHistory, ConsumptionRequest } from '@/api';
import { cn } from '@/utils/cn';
import { dday, expiryState, formatDateTime } from './itemDisplay';
import { ItemScopeBadge } from './ItemScopeBadge';

export function StoredItemCard({
  item,
  currentUserId,
  request,
  onOpenDetail,
  onOpenAction,
}: {
  item: Item;
  currentUserId: number;
  request?: ConsumptionRequest;
  onOpenDetail: (item: Item) => void;
  onOpenAction: (item: Item) => void;
}) {
  const state = expiryState(item.expiryDate);
  const owned = item.userId === currentUserId;
  const pending = !owned && request?.status === 'PENDING';
  return (
    <article
      className="flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border border-[#e3ebe6] bg-white p-[15px] shadow-[0_3px_12px_#173e3505]"
      onClick={() => onOpenDetail(item)}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            'grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[13px] bg-[#e8f1ed] text-[11px] font-extrabold text-[#40836c]',
            state === 'overdue' && 'bg-[#ffe7e5] text-[#c44545]',
            state === 'expiring' && 'bg-[#fff0e7] text-[#d56a40]',
          )}
        >
          {dday(item.expiryDate)}
        </span>
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-1.5">
            <span className="break-words">{item.name}</span>
            <ItemScopeBadge isShared={item.isShared} />
            <small className="font-medium">× {item.quantity}개 남음</small>
          </h3>
          <div className="flex items-center gap-[5px] text-[11px] font-medium text-[#586a61]">
            <span
              className="h-[7px] w-[7px] rounded-full"
              style={{ backgroundColor: item.user.colorCode }}
            />
            {item.user.name}
          </div>
        </div>
      </div>
      {pending ? (
        <span className="shrink-0 whitespace-nowrap rounded-[9px] border border-[#dce5e0] bg-[#f7fbf8] px-[9px] py-2 text-[13px] font-semibold text-[#71847a]">
          승인 대기 중
        </span>
      ) : (
        <button
          className={cn(
            'flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[9px] border border-[#dce9e2] bg-[#f7fbf8] px-[9px] py-2 text-[14px] font-medium text-[#4b8975]',
            state === 'overdue' && 'border-[#f0c1bd] bg-[#fff4f2] text-[#c44545]',
          )}
          onClick={(event) => {
            event.stopPropagation();
            onOpenAction(item);
          }}
        >
          <Check size={16} />{' '}
          {state === 'overdue'
            ? '버렸어요'
            : owned || request?.status === 'APPROVED'
              ? '먹었어요'
              : '제가 먹을래요'}
        </button>
      )}
    </article>
  );
}

export function HistoryCard({ entry }: { entry: ItemHistory }) {
  return (
    <article className="rounded-2xl border border-[#e3ebe6] bg-white p-[15px] shadow-[0_3px_12px_#173e3505]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-1.5">
            <span className="break-words">{entry.item.name}</span>
            <ItemScopeBadge isShared={entry.item.isShared} />
            <small className="font-medium">× {entry.quantity}개</small>
          </h3>
          <div className="mt-1 grid gap-1 text-[11px] font-medium text-[#586a61]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-bold text-[#36564b]">주인</span>
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.item.user.colorCode }}
              />
              {entry.item.user.name}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-bold text-[#36564b]">
                {entry.action === 'CONSUMED' ? '먹은 사람' : '처리한 사람'}
              </span>
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.user.colorCode }}
              />
              {entry.user.name}
            </div>
            <span className="text-[#74847c]">{formatDateTime(entry.occurredAt)}</span>
          </div>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold',
            entry.action === 'CONSUMED'
              ? 'border-[#b9d9c8] bg-[#eef8f1] text-[#1f674d]'
              : 'border-[#f0d2c1] bg-[#fff0e7] text-[#d56a40]',
          )}
        >
          {entry.action === 'CONSUMED' ? '소비' : '폐기'}
        </span>
      </div>
      <p className="m-0 mt-3 text-[12px] font-medium text-[#586a61]">
        처리 후 {entry.remainingQuantity}개 남음
      </p>
    </article>
  );
}
