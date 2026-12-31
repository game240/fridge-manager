import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { api, ConsumptionRequest, ExpiryItemState, Item } from '../../../../api';
import { cn } from '../../../../utils/cn';
import { ItemScopeBadge } from '../ItemScopeBadge';
import { dday, zoneLabels } from '../itemDisplay';

type ExpiryItemsPageProps = {
  currentUserId: number;
  consumptionRequests: ConsumptionRequest[];
  zone: keyof typeof zoneLabels;
  mine: boolean;
  initialState: ExpiryItemState;
  refreshKey: number;
  onBack: () => void;
  onOpenDetail: (item: Item) => void;
  onOpenAction: (item: Item) => void;
};

const stateLabels: Record<ExpiryItemState, { title: string; description: string }> = {
  overdue: {
    title: '기한이 지난 음식',
    description: '먼저 확인하고 소비 또는 폐기해 주세요.',
  },
  expiring: {
    title: '곧 만료되는 음식',
    description: '오늘부터 먼저 먹어보세요.',
  },
};

export function ExpiryItemsPage({
  currentUserId,
  consumptionRequests,
  zone,
  mine,
  initialState,
  refreshKey,
  onBack,
  onOpenDetail,
  onOpenAction,
}: ExpiryItemsPageProps) {
  const [state, setState] = useState<ExpiryItemState>(initialState);
  const PAGE_SIZE = 20;
  const [items, setItems] = useState<Item[]>([]);
  const [count, setCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .expiryItems(state, zone, mine ? currentUserId : undefined, 1, PAGE_SIZE)
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setCount(result.count);
        setHasMore(result.hasMore);
      })
      .catch((err) => {
        if (cancelled) return;
        setHasMore(false);
        setError(err instanceof Error ? err.message : '유통기한 목록을 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, mine, refreshKey, retryKey, state, zone]);

  async function loadMore() {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const result = await api.expiryItems(
        state,
        zone,
        mine ? currentUserId : undefined,
        Math.floor(items.length / PAGE_SIZE) + 1,
        PAGE_SIZE,
      );
      setItems((currentItems) => [...currentItems, ...result.items]);
      setHasMore(result.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err.message : '유통기한 목록을 더 불러오지 못했습니다.');
    } finally {
      setLoadingMore(false);
    }
  }
  useEffect(() => {
    const target = endRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: '240px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, items.length, loading, loadingMore]);

  const labels = stateLabels[state];
  return (
    <section className="mt-6">
      <header className="flex items-center gap-3">
        <button
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#36564b] transition-colors hover:bg-[#eef4f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
          onClick={onBack}
          aria-label="보관 목록으로 돌아가기"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="m-0 break-words text-xl font-extrabold text-[#173e35]">{labels.title}</h2>
        </div>
        <strong className="mr-1 shrink-0 text-sm font-semibold text-[#36564b]">{count}개</strong>
      </header>
      <p className="m-0 mt-2 text-[13px] font-medium text-[#586a61]">{labels.description}</p>
      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#e6ece8] p-1">
        {(['overdue', 'expiring'] as const).map((filter) => (
          <button
            key={filter}
            className={cn(
              'min-h-10 rounded-lg text-[14px] font-semibold text-[#586a61] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-inset',
              state === filter && 'bg-white font-bold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
            )}
            onClick={() => setState(filter)}
            aria-pressed={state === filter}
          >
            {filter === 'overdue' ? '기한 지남' : '곧 만료'}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] font-medium text-[#586a61]">
          유통기한 목록을 확인하는 중...
        </div>
      ) : error ? (
        <div className="grid justify-items-center gap-3 px-5 py-12 text-center" role="alert">
          <p className="m-0 text-[13px] text-[#c44545]">{error}</p>
          <button
            className="rounded-lg border border-[#dce5e0] bg-white px-3.5 py-2 text-[12px] font-bold text-[#36564b] transition-colors hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
            onClick={() => setRetryKey((value) => value + 1)}
          >
            다시 시도
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] text-[#586a61]">
          {state === 'overdue' ? '기한이 지난 음식이 없어요.' : '곧 만료되는 음식이 없어요.'}
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-[9px]">
            {items.map((item) => (
              <article
                className="flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border border-[#e3ebe6] bg-white p-[15px] shadow-[0_3px_12px_#173e3505]"
                key={item.id}
                onClick={() => onOpenDetail(item)}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      'grid h-[43px] w-[43px] shrink-0 place-items-center rounded-[13px] text-[11px] font-extrabold',
                      state === 'overdue'
                        ? 'bg-[#ffe7e5] text-[#c44545]'
                        : 'bg-[#fff0e7] text-[#d56a40]',
                    )}
                  >
                    {dday(item.expiryDate)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="break-words">
                      {item.name} <small className="font-medium">× {item.quantity}개 남음</small>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-[5px] text-[11px] font-medium text-[#586a61]">
                      <span
                        className="h-[7px] w-[7px] rounded-full"
                        style={{ backgroundColor: item.user.colorCode }}
                      />
                      {item.user.name}
                      <ItemScopeBadge isShared={item.isShared} />
                    </div>
                  </div>
                </div>
                <button
                  className={cn(
                    'flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[9px] border px-[9px] py-2 text-[14px] font-medium',
                    state === 'overdue'
                      ? 'border-[#f0c1bd] bg-[#fff4f2] text-[#c44545]'
                      : 'border-[#dce9e2] bg-[#f7fbf8] text-[#4b8975]',
                    consumptionRequests.some(
                      (request) =>
                        request.item.id === item.id &&
                        request.requester.id === currentUserId &&
                        request.status === 'PENDING',
                    ) && 'cursor-not-allowed opacity-60',
                  )}
                  disabled={consumptionRequests.some(
                    (request) =>
                      request.item.id === item.id &&
                      request.requester.id === currentUserId &&
                      request.status === 'PENDING',
                  )}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenAction(item);
                  }}
                >
                  <Check size={16} />{' '}
                  {state === 'overdue'
                    ? '버렸어요'
                    : item.userId === currentUserId ||
                        consumptionRequests.some(
                          (request) =>
                            request.item.id === item.id &&
                            request.requester.id === currentUserId &&
                            request.status === 'APPROVED',
                        )
                      ? '먹었어요'
                      : consumptionRequests.some(
                            (request) =>
                              request.item.id === item.id &&
                              request.requester.id === currentUserId &&
                              request.status === 'PENDING',
                          )
                        ? '승인 대기 중'
                        : '제가 먹을래요'}
                </button>
              </article>
            ))}
          </div>
          <div ref={endRef} className="h-1" aria-hidden="true" />
          {loadingMore && (
            <p className="m-0 py-4 text-center text-[12px] font-medium text-[#586a61]">
              더 불러오는 중...
            </p>
          )}
        </>
      )}
    </section>
  );
}
