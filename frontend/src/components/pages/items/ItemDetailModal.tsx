import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api, ConsumptionRequest, Item } from '@/api';
import { cn } from '@/utils/cn';
import { expiryState, formatDate } from './itemDisplay';
import { useModalBehavior } from './useModalBehavior';

export function ItemDetailModal({
  item,
  onClose,
  onEdit,
  onDelete,
  canDelete,
  canEdit,
  currentUserId,
  consumptionRequests,
  onRequestCancelled,
}: {
  item: Item;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canDelete: boolean;
  canEdit: boolean;
  currentUserId: number;
  consumptionRequests: ConsumptionRequest[];
  onRequestCancelled: (requestId: number) => void;
}) {
  const state = expiryState(item.expiryDate);
  const modalRef = useRef<HTMLElement>(null);
  const cancelModalRef = useRef<HTMLElement>(null);
  const [cancellingRequestId, setCancellingRequestId] = useState<number | null>(null);
  const [requestToCancel, setRequestToCancel] = useState<ConsumptionRequest | null>(null);
  const [requestError, setRequestError] = useState('');
  const queryClient = useQueryClient();
  const cancelRequestMutation = useMutation({
    mutationFn: (request: ConsumptionRequest) =>
      api.cancelConsumptionRequest(request.id, currentUserId),
    onSuccess: (_result, request) => {
      void queryClient.invalidateQueries({ queryKey: ['consumption-requests'] });
      onRequestCancelled(request.id);
    },
    onError: (error) => {
      setRequestError(error instanceof Error ? error.message : '요청을 취소하지 못했습니다.');
    },
  });
  useModalBehavior(
    modalRef,
    () => {
      if (requestToCancel) {
        setRequestToCancel(null);
        return;
      }
      onClose();
    },
    !requestToCancel,
  );
  useModalBehavior(cancelModalRef, () => setRequestToCancel(null), Boolean(requestToCancel));
  const itemRequests = Array.from(
    consumptionRequests
      .filter((request) => request.item.id === item.id)
      .reduce((latest, request) => {
        const previous = latest.get(request.requester.id);
        if (
          !previous ||
          request.createdAt > previous.createdAt ||
          (request.createdAt === previous.createdAt && request.id > previous.id)
        ) {
          latest.set(request.requester.id, request);
        }
        return latest;
      }, new Map<number, ConsumptionRequest>())
      .values(),
  );
  const myRequest = itemRequests.find((request) => request.requester.id === currentUserId);
  async function cancelRequest(request: ConsumptionRequest) {
    setRequestError('');
    try {
      setCancellingRequestId(request.id);
      await cancelRequestMutation.mutateAsync(request);
      return true;
    } catch {
      return false;
    } finally {
      setCancellingRequestId(null);
    }
  }
  async function confirmCancellation() {
    if (!requestToCancel) return;
    if (await cancelRequest(requestToCancel)) setRequestToCancel(null);
  }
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
        {myRequest && (
          <p className="mt-3 text-sm font-semibold text-emerald-900">
            내 먹기 요청 ·{' '}
            {
              {
                PENDING: '승인 대기',
                APPROVED: '승인됨',
                REJECTED: '거절됨',
                CANCELLED: '취소됨',
                CONSUMED: '소비 완료',
              }[myRequest.status]
            }
          </p>
        )}
        {canDelete && itemRequests.length > 0 && (
          <section className="mb-6 rounded-2xl border border-[#d9e9df] bg-[#eef8f1] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-[14px] font-extrabold text-[#173e35]">승인 목록</h3>
              <span className="text-[12px] font-bold text-[#4f7565]">{itemRequests.length}건</span>
            </div>
            <div className="mt-2 grid gap-2">
              {itemRequests.map((request) => {
                const canCancel = request.status === 'PENDING' || request.status === 'APPROVED';
                return (
                  <div className="rounded-xl bg-white p-3" key={request.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 text-[12px] text-[#36564b]">
                        <strong>{request.requester.name}</strong>님이 {request.quantity}개를
                        요청했어요.
                        <p className="m-0 mt-1 font-medium text-[#74847c]">
                          {request.status === 'PENDING'
                            ? '승인 대기'
                            : request.status === 'APPROVED'
                              ? `승인됨, ${request.remainingQuantity}개 남음`
                              : request.status === 'CONSUMED'
                                ? '소비 완료'
                                : request.status === 'CANCELLED'
                                  ? '허가 취소'
                                  : '거절됨'}
                        </p>
                      </div>
                      {canCancel && (
                        <button
                          className="shrink-0 rounded-lg border border-[#edc3bf] bg-[#fff7f6] px-2.5 py-2 text-[12px] font-bold text-[#b64a43] disabled:opacity-50"
                          onClick={() => {
                            setRequestError('');
                            setRequestToCancel(request);
                          }}
                          disabled={cancellingRequestId === request.id}
                        >
                          {cancellingRequestId === request.id ? '취소 중...' : '나만 먹을래요'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {requestError && (
              <p className="m-0 mt-2 text-[12px] font-medium text-[#c44545]" role="alert">
                {requestError}
              </p>
            )}
          </section>
        )}
        {requestToCancel && (
          <div
            className="fixed inset-0 z-[4] flex items-center justify-center bg-[#153b3240] p-5"
            onClick={() => setRequestToCancel(null)}
          >
            <section
              ref={cancelModalRef}
              className="w-full max-w-[360px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-request-title"
              onClick={(event) => event.stopPropagation()}
            >
              <h2
                id="cancel-request-title"
                className="m-0 text-[20px] font-extrabold leading-[1.3] tracking-[-0.02em] text-[#173e35]"
              >
                허가를 취소할까요?
              </h2>
              <p className="m-0 mt-3 text-[14px] font-medium leading-[1.6] text-[#586a61]">
                {requestToCancel.requester.name}님의 먹기 요청을 취소하고 이 음식은 나만 먹을 수
                있게 합니다.
              </p>
              <div className="mt-6 flex gap-2">
                <button
                  className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5 font-bold text-[#586a61]"
                  onClick={() => setRequestToCancel(null)}
                  disabled={cancellingRequestId !== null}
                >
                  돌아가기
                </button>
                <button
                  className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#b64a43] px-3.5 py-2.5 font-bold text-white disabled:opacity-50"
                  onClick={confirmCancellation}
                  disabled={cancellingRequestId !== null}
                >
                  {cancellingRequestId !== null ? '취소 중...' : '나만 먹을래요'}
                </button>
              </div>
            </section>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {canDelete && (
            <button
              className="flex min-h-11 items-center justify-center rounded-xl border border-[#edc3bf] bg-[#fff7f6] px-3 text-[14px] font-bold text-[#b64a43] transition-colors hover:bg-[#fff0ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c44545] focus-visible:ring-offset-2"
              onClick={onDelete}
            >
              삭제하기
            </button>
          )}
          {canEdit && (
            <button
              className={cn(
                'flex min-h-11 w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-3 text-[14px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-45',
                !canDelete && 'col-span-2',
              )}
              onClick={onEdit}
            >
              수정하기
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
