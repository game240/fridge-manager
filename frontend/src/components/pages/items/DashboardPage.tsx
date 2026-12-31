import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  History as HistoryIcon,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  Refrigerator,
  Snowflake,
} from 'lucide-react';
import { api, ExpiryItemState, Item } from '@/api';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../atoms/Tooltip';
import { cn } from '@/utils/cn';
import { AddItem } from './AddItemModal';
import { ItemDetailModal } from './ItemDetailModal';
import { ItemEditModal } from './ItemEditModal';
import { ExpiryItemsPage } from './expiry/ExpiryItemsPage';
import { expiryState, zoneLabels } from './itemDisplay';
import { useModalBehavior } from './useModalBehavior';
import { latestRequestPerRequester, RequestErrorState } from './dashboardHelpers';
import { HistoryCard, StoredItemCard } from './ItemCards';
import { useDashboardModalState } from './useDashboardModalState';

export function DashboardPage({
  current,
  onLogout,
}: {
  current: { accessCode: string; userId: number; userName: string };
  onLogout: () => void;
}) {
  type View = 'stored' | 'history' | 'expiry';
  const PAGE_SIZE = 20;
  const [view, setView] = useState<View>('stored');
  const [zone, setZone] = useState<keyof typeof zoneLabels>('ALL');
  const [mine, setMine] = useState(false);
  const modalState = useDashboardModalState();
  const {
    adding,
    setAdding,
    actionItem,
    setActionItem,
    detailItem,
    setDetailItem,
    deleteItem,
    setDeleteItem,
    editingItem,
    setEditingItem,
    expiryStateFilter,
    expiryRefreshKey,
    setExpiryRefreshKey,
    actionQuantity,
    setActionQuantity,
    actionError,
    setActionError,
    deleteError,
    setDeleteError,
    openAction,
    openExpiry,
  } = modalState;
  const [actionSaving, setActionSaving] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const noticeQuery = useQuery({
    queryKey: ['dashboard-notice'],
    queryFn: async () => {
      const [overdue, expiring] = await Promise.all([
        api.expiryItems('overdue', undefined, undefined, 1, 1),
        api.expiryItems('expiring', undefined, undefined, 1, 1),
      ]);
      return { overdue: overdue.count, expiring: expiring.count };
    },
  });
  const queryClient = useQueryClient();
  const consumptionRequestsQuery = useQuery({
    queryKey: ['consumption-requests', current.userId],
    queryFn: () => api.consumptionRequests(current.userId),
  });
  const consumptionRequests = consumptionRequestsQuery.data ?? [];
  const storedItemsQuery = useInfiniteQuery({
    queryKey: ['stored-items', zone, mine ? current.userId : null],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam), limit: String(PAGE_SIZE) });
      if (zone !== 'ALL') query.set('zone', zone);
      if (mine) query.set('mineUserId', String(current.userId));
      return api.items(`?${query}`, signal);
    },
    getNextPageParam: (lastPage, pages) => (lastPage.hasMore ? pages.length + 1 : undefined),
  });
  const items = storedItemsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const itemsTotal = storedItemsQuery.data?.pages[0]?.total ?? 0;
  const itemsHasMore = Boolean(storedItemsQuery.hasNextPage);
  const itemsLoadingMore = storedItemsQuery.isFetchingNextPage;
  const loading = storedItemsQuery.isLoading;
  const loadError = storedItemsQuery.error instanceof Error ? storedItemsQuery.error.message : '';
  const historyQuery = useInfiniteQuery({
    queryKey: ['item-history', mine ? current.userId : null],
    initialPageParam: 1,
    enabled: view === 'history',
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam), limit: String(PAGE_SIZE) });
      if (mine) query.set('userId', String(current.userId));
      return api.history(`?${query}`, signal);
    },
    getNextPageParam: (lastPage, pages) => (lastPage.hasMore ? pages.length + 1 : undefined),
  });
  const history = historyQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const historyHasMore = Boolean(historyQuery.hasNextPage);
  const historyLoadingMore = historyQuery.isFetchingNextPage;
  const historyLoading = historyQuery.isLoading;
  const historyError = historyQuery.error instanceof Error ? historyQuery.error.message : '';
  const itemActionMutation = useMutation({
    mutationFn: async ({ item, quantity }: { item: Item; quantity: number }) => {
      if (expiryState(item.expiryDate) === 'overdue') {
        return api.discardItem(item.id, current.userId, quantity);
      }
      const request = consumptionRequests.find(
        (candidate) => candidate.item.id === item.id && candidate.requester.id === current.userId,
      );
      if (item.userId !== current.userId && request?.status !== 'APPROVED') {
        return api.requestConsumption(item.id, current.userId, quantity);
      }
      return api.consumeItem(item.id, current.userId, quantity);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
      void queryClient.invalidateQueries({ queryKey: ['item-history'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-notice'] });
      void queryClient.invalidateQueries({ queryKey: ['consumption-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['expiry-items'] });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (item: Item) => api.deleteItem(item.id, current.userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
      void queryClient.invalidateQueries({ queryKey: ['item-history'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-notice'] });
      void queryClient.invalidateQueries({ queryKey: ['expiry-items'] });
    },
  });
  const reviewMutation = useMutation({
    mutationFn: ({ requestId, approved }: { requestId: number; approved: boolean }) =>
      api.reviewConsumptionRequest(requestId, current.userId, approved),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['consumption-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
    },
  });
  const actionModalRef = useRef<HTMLElement>(null);
  const deleteModalRef = useRef<HTMLElement>(null);
  const itemsEndRef = useRef<HTMLDivElement>(null);
  const historyEndRef = useRef<HTMLDivElement>(null);
  useModalBehavior(actionModalRef, () => setActionItem(null), Boolean(actionItem));
  useModalBehavior(deleteModalRef, () => setDeleteItem(null), Boolean(deleteItem));
  const latestConsumptionRequests = useMemo(
    () => latestRequestPerRequester(consumptionRequests),
    [consumptionRequests],
  );
  async function loadNotice(signal?: AbortSignal) {
    if (!signal?.aborted) await noticeQuery.refetch({ cancelRefetch: true });
  }
  async function loadConsumptionRequests(signal?: AbortSignal) {
    if (!signal?.aborted) await consumptionRequestsQuery.refetch({ cancelRefetch: true });
  }
  async function load(signal?: AbortSignal) {
    void loadNotice(signal);
    void loadConsumptionRequests(signal);
    await storedItemsQuery.refetch();
  }
  async function loadMoreItems() {
    if (!storedItemsQuery.hasNextPage || storedItemsQuery.isFetchingNextPage) return;
    await storedItemsQuery.fetchNextPage();
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [zone, mine]);
  async function loadHistory(signal?: AbortSignal) {
    if (signal?.aborted) return;
    await historyQuery.refetch();
  }
  useEffect(() => {
    if (view !== 'history') return;
    const controller = new AbortController();
    void loadHistory(controller.signal);
    return () => controller.abort();
  }, [view, mine]);
  async function loadMoreHistory() {
    if (!historyQuery.hasNextPage || historyQuery.isFetchingNextPage) return;
    await historyQuery.fetchNextPage();
  }
  useEffect(() => {
    const target =
      view === 'stored' ? itemsEndRef.current : view === 'history' ? historyEndRef.current : null;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (view === 'stored') void loadMoreItems();
        if (view === 'history') void loadMoreHistory();
      },
      { rootMargin: '240px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    view,
    items.length,
    itemsHasMore,
    itemsLoadingMore,
    history.length,
    historyHasMore,
    historyLoadingMore,
  ]);
  const overdueCount = noticeQuery.data?.overdue ?? 0;
  const expiringCount = noticeQuery.data?.expiring ?? 0;
  function requestFor(item: Item) {
    return latestConsumptionRequests.find(
      (request) => request.item.id === item.id && request.requester.id === current.userId,
    );
  }
  function openExpiryView(state: ExpiryItemState) {
    openExpiry(state);
    setView('expiry');
  }
  async function confirmAction() {
    if (!actionItem) {
      return;
    }
    const isDiscard = expiryState(actionItem.expiryDate) === 'overdue';
    setActionError('');
    setActionSaving(true);
    try {
      if (isDiscard) {
        await itemActionMutation.mutateAsync({ item: actionItem, quantity: actionQuantity });
      } else {
        await itemActionMutation.mutateAsync({ item: actionItem, quantity: actionQuantity });
      }
      setActionItem(null);
      await load();
      await loadConsumptionRequests();
      setExpiryRefreshKey((value) => value + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '처리하지 못했습니다.');
    } finally {
      setActionSaving(false);
    }
  }
  async function confirmDelete() {
    if (!deleteItem) return;
    setDeleteSaving(true);
    setDeleteError('');
    try {
      await deleteMutation.mutateAsync(deleteItem);
      await storedItemsQuery.refetch();
      setDeleteItem(null);
      setDetailItem(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : '삭제하지 못했습니다.');
    } finally {
      setDeleteSaving(false);
    }
  }
  const expiryNotice =
    overdueCount > 0 ? (
      <button
        type="button"
        className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-[#fff0ef] p-[15px] text-left text-[#7c3431] transition-colors hover:bg-[#ffe7e5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c44545] focus-visible:ring-offset-2"
        onClick={() => openExpiryView('overdue')}
        aria-label={`기한이 지난 음식 ${overdueCount}개 확인하기`}
      >
        <div className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-[10px] bg-[#f1bc4d] font-extrabold text-white">
          !
        </div>
        <div className="min-w-0 flex-1">
          <strong>기한이 지난 음식이 {overdueCount}개 있어요</strong>
          <p className="font-medium">
            {expiringCount > 0
              ? `곧 만료되는 음식도 ${expiringCount}개 있어요`
              : '먼저 확인해 주세요'}
          </p>
        </div>
        <span aria-hidden="true">›</span>
      </button>
    ) : expiringCount > 0 ? (
      <button
        type="button"
        className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-[#fff7df] p-[15px] text-left text-[#675022] transition-colors hover:bg-[#fff0c2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c48a25] focus-visible:ring-offset-2"
        onClick={() => openExpiryView('expiring')}
        aria-label={`곧 만료되는 음식 ${expiringCount}개 확인하기`}
      >
        <div className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-[10px] bg-[#f1bc4d] font-extrabold text-white">
          !
        </div>
        <div className="min-w-0 flex-1">
          <strong>곧 만료되는 음식이 {expiringCount}개 있어요</strong>
          <p className="font-medium">오늘부터 먼저 먹어보세요</p>
        </div>
        <span aria-hidden="true">›</span>
      </button>
    ) : null;
  const pendingApprovals = latestConsumptionRequests.filter(
    (request) => request.item.userId === current.userId && request.status === 'PENDING',
  );
  const actionNeedsApproval = Boolean(
    actionItem &&
    actionItem.userId !== current.userId &&
    expiryState(actionItem.expiryDate) !== 'overdue' &&
    requestFor(actionItem)?.status !== 'APPROVED',
  );
  return (
    <main className="relative min-h-screen max-w-[560px] mx-auto bg-[#f4f7f5] px-5 pt-6 pb-[100px] md:mt-5 md:min-h-[calc(100vh-40px)] md:rounded-3xl">
      <header className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-[#173e35] text-white">
            <Refrigerator size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="m-0 max-w-full break-words text-2xl font-extrabold leading-[1.15] tracking-[-0.01em] text-[#173e35]">
              공용 냉장고 반출입 관리 체계
            </h1>
          </div>
        </div>
      </header>
      <section className="mx-0.5 mb-[22px] mt-[38px] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words font-medium">안녕하세요, {current.userName}님</p>
          <h2>냉장고를 살펴볼까요?</h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="grid h-[42px] w-[42px] place-items-center rounded-full bg-[#4a8d75] font-bold text-white">
            {current.userName[0]}
          </div>
          <button
            className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-transparent text-[#687a72] transition-colors hover:bg-[#eef4f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
            onClick={onLogout}
            aria-label="로그아웃"
          >
            <LogOut size={18} />
          </button>
        </div>
      </section>
      {view !== 'expiry' && expiryNotice}
      {view === 'stored' && pendingApprovals.length > 0 && (
        <section className="mt-4 rounded-2xl border border-[#d9e9df] bg-[#eef8f1] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-[15px] font-extrabold text-[#173e35]">먹어도 될까요?</h2>
              <p className="m-0 mt-1 text-[12px] font-medium text-[#4f7565]">
                내 음식을 먹고 싶은 사람이 있어요.
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-[#1f674d]">
              {pendingApprovals.length}건
            </span>
          </div>
          <div className="mt-3 grid gap-2">
            {pendingApprovals.map((request) => (
              <div className="rounded-xl bg-white p-3" key={request.id}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 text-[13px] text-[#36564b]">
                    <strong>{request.requester.name}</strong>님이{' '}
                    <strong>{request.item.name}</strong> {request.quantity}개를 신청했어요.
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      className="rounded-lg bg-[#173e35] px-2.5 py-2 text-[12px] font-bold text-white disabled:opacity-50"
                      onClick={async () => {
                        await reviewMutation.mutateAsync({ requestId: request.id, approved: true });
                        await load();
                      }}
                    >
                      승인
                    </button>
                    <button
                      className="rounded-lg border border-[#dce5e0] bg-white px-2.5 py-2 text-[12px] font-bold text-[#586a61]"
                      onClick={async () => {
                        await reviewMutation.mutateAsync({
                          requestId: request.id,
                          approved: false,
                        });
                        await load();
                      }}
                    >
                      거절
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {view !== 'expiry' && (
        <div className="mt-[25px] flex h-11 gap-1 rounded-xl bg-[#e6ece8] p-1">
          <button
            className={cn(
              'flex flex-1 items-center justify-center gap-1 rounded-lg bg-transparent text-[14px] font-bold text-[#586a61]',
              view === 'stored' &&
                'bg-white font-semibold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
            )}
            onClick={() => {
              setMine(false);
              setView('stored');
            }}
          >
            보관 중
          </button>
          <button
            className={cn(
              'flex flex-1 items-center justify-center gap-1 rounded-lg bg-transparent text-[14px] font-bold text-[#586a61]',
              view === 'history' &&
                'bg-white font-semibold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
            )}
            onClick={() => {
              setMine(false);
              setView('history');
            }}
          >
            <HistoryIcon size={14} /> 소비 기록
          </button>
        </div>
      )}
      {view === 'expiry' ? (
        <ExpiryItemsPage
          currentUserId={current.userId}
          consumptionRequests={consumptionRequests}
          zone={zone}
          mine={mine}
          initialState={expiryStateFilter}
          refreshKey={expiryRefreshKey}
          onBack={() => setView('stored')}
          onOpenDetail={setDetailItem}
          onOpenAction={openAction}
        />
      ) : view === 'stored' ? (
        <>
          <div className="mt-3 flex items-center gap-2">
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="flex h-10 w-max gap-1 rounded-[11px] bg-[#e6ece8] p-1">
                {Object.entries(zoneLabels).map(([key, label]) => (
                  <button
                    key={key}
                    className={cn(
                      'flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-transparent px-[11px] text-[14px] font-semibold text-[#586a61]',
                      zone === key &&
                        'bg-white font-bold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
                    )}
                    onClick={() => setZone(key as keyof typeof zoneLabels)}
                  >
                    {key === 'FRIDGE' && <Refrigerator size={15} />}{' '}
                    {key === 'FREEZER' && <Snowflake size={15} />} {label}
                  </button>
                ))}
              </div>
            </div>
            <button
              className={cn(
                'flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-2 py-1.5 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2',
                mine
                  ? 'border-[#173e35] bg-[#173e35] font-bold text-white shadow-[0_2px_8px_#173e3533] hover:border-[#245448] hover:bg-[#245448]'
                  : 'border-[#b9d0c5] bg-white font-semibold text-[#586a61] shadow-[0_1px_2px_#173e3512] hover:border-[#4c9b7b] hover:bg-[#f7faf8]',
              )}
              onClick={() => setMine(!mine)}
              aria-pressed={mine}
            >
              내 것만
            </button>
          </div>
          <div className="mx-0.5 mb-3 mt-4 flex items-center justify-between text-[12px] font-medium text-[#586a61]">
            <span>보관 중</span>
            <div className="flex items-center gap-2">
              <strong>{itemsTotal}개</strong>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="grid h-8 w-8 place-items-center rounded-lg text-[#586a61] transition-colors hover:bg-[#e6ece8] hover:text-[#36564b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                    onClick={() => void load()}
                    aria-label="보관 목록 새로고침"
                    disabled={loading}
                  >
                    <RefreshCw size={16} className={cn(loading && 'animate-spin')} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>새로고침</TooltipContent>
              </Tooltip>
            </div>
          </div>
          {loading ? (
            <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] font-medium text-[#586a61]">
              냉장고를 확인하는 중...
            </div>
          ) : loadError ? (
            <RequestErrorState message={loadError} onRetry={load} />
          ) : items.length === 0 ? (
            <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] font-medium text-[#586a61]">
              아직 보관 중인 음식이 없어요
            </div>
          ) : (
            <>
              <div className="grid gap-[9px]">
                {items.map((item) => (
                  <StoredItemCard
                    key={item.id}
                    item={item}
                    currentUserId={current.userId}
                    request={requestFor(item)}
                    onOpenDetail={setDetailItem}
                    onOpenAction={openAction}
                  />
                ))}
              </div>
              <div ref={itemsEndRef} className="h-1" aria-hidden="true" />
              {itemsLoadingMore && (
                <p className="m-0 py-4 text-center text-[12px] font-medium text-[#586a61]">
                  더 불러오는 중...
                </p>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between text-[12px] font-medium text-[#586a61]">
            <span>소비 기록</span>
            <button
              className={cn(
                'flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-2 py-1.5 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2',
                mine
                  ? 'border-[#173e35] bg-[#173e35] font-bold text-white shadow-[0_2px_8px_#173e3533] hover:border-[#245448] hover:bg-[#245448]'
                  : 'border-[#b9d0c5] bg-white font-semibold text-[#586a61] shadow-[0_1px_2px_#173e3512] hover:border-[#4c9b7b] hover:bg-[#f7faf8]',
              )}
              onClick={() => setMine(!mine)}
              aria-pressed={mine}
            >
              내 기록만
            </button>
          </div>
          {historyLoading ? (
            <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] font-medium text-[#586a61]">
              소비 기록을 확인하는 중...
            </div>
          ) : historyError ? (
            <RequestErrorState message={historyError} onRetry={loadHistory} />
          ) : history.length === 0 ? (
            <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] font-medium text-[#586a61]">
              아직 소비 기록이 없어요
            </div>
          ) : (
            <>
              <div className="mt-3 grid gap-[9px]">
                {history.map((entry) => (
                  <HistoryCard key={entry.id} entry={entry} />
                ))}
              </div>
              <div ref={historyEndRef} className="h-1" aria-hidden="true" />
              {historyLoadingMore && (
                <p className="m-0 py-4 text-center text-[12px] font-medium text-[#586a61]">
                  더 불러오는 중...
                </p>
              )}
            </>
          )}
        </>
      )}
      <button
        className="fixed bottom-[25px] right-[22px] grid h-14 w-14 place-items-center rounded-[18px] bg-[#173e35] text-white shadow-[0_10px_22px_#173e3544] md:left-[calc(50%_+_202px)] md:right-auto"
        onClick={() => setAdding(true)}
        aria-label="음식 추가"
      >
        <Plus />
      </button>
      {adding && (
        <AddItem userId={current.userId} onClose={() => setAdding(false)} onAdded={load} />
      )}
      {detailItem && !editingItem && (
        <ItemDetailModal
          item={detailItem}
          currentUserId={current.userId}
          canEdit={detailItem.userId === current.userId}
          consumptionRequests={consumptionRequests}
          onClose={() => setDetailItem(null)}
          onEdit={() => setEditingItem(detailItem)}
          onRequestCancelled={(_requestId) => {
            void consumptionRequestsQuery.refetch();
          }}
          canDelete={detailItem.userId === current.userId}
          onDelete={() => {
            setDetailItem(null);
            setDeleteError('');
            setDeleteItem(detailItem);
          }}
        />
      )}
      {editingItem && (
        <ItemEditModal
          item={editingItem}
          currentUserId={current.userId}
          onClose={() => {
            setEditingItem(null);
            setDetailItem(null);
          }}
          onSaved={(updated) => {
            void storedItemsQuery.refetch();
            setExpiryRefreshKey((value) => value + 1);
            setEditingItem(null);
            setDetailItem(updated);
          }}
        />
      )}
      {actionItem && (
        <div
          className="fixed inset-0 z-[2] flex items-center justify-center bg-[#153b3229] p-5"
          onClick={() => setActionItem(null)}
        >
          <section
            ref={actionModalRef}
            className="w-full max-w-[400px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="consume-confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="consume-confirmation-title"
              className="m-0 text-[20px] font-extrabold leading-[1.3] tracking-[-0.02em] text-[#173e35]"
            >
              {expiryState(actionItem.expiryDate) === 'overdue'
                ? '버린 음식으로 처리할까요?'
                : actionNeedsApproval
                  ? '이 음식, 제가 먹어도 될까요?'
                  : '먹은 음식으로 처리할까요?'}
            </h2>
            <p className="m-0 text-[14px] font-medium leading-[1.6] text-[#586a61]">
              {actionItem.name}의 남은 수량은 {actionItem.quantity}개입니다.
              <br />
              {actionNeedsApproval
                ? '소유자가 승인하면 먹었어요 버튼이 열립니다.'
                : `${current.userName}님이 처리한 수량을 기록합니다.`}
            </p>
            <div className="mt-5 rounded-xl border border-[#e3ebe6] bg-white p-3.5">
              <div className="flex items-center justify-between text-[12px] font-medium text-[#586a61]">
                <span>처리할 수량</span>
                <strong className="text-[#173e35]">최대 {actionItem.quantity}개</strong>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl bg-[#f4f7f5] p-1.5">
                <button
                  className="grid h-10 w-10 place-items-center rounded-lg bg-white text-[#4b8975] disabled:opacity-40"
                  disabled={actionQuantity <= 1}
                  onClick={() => setActionQuantity(Math.max(1, actionQuantity - 1))}
                  aria-label="처리 수량 줄이기"
                >
                  <Minus size={16} />
                </button>
                <label className="flex items-center gap-2 text-lg font-extrabold text-[#173e35]">
                  <input
                    className="h-10 w-16 rounded-lg border border-[#dce5e0] bg-white text-center"
                    type="number"
                    min={1}
                    max={actionItem.quantity}
                    value={actionQuantity}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      if (Number.isInteger(next)) {
                        setActionQuantity(Math.min(actionItem.quantity, Math.max(1, next)));
                      }
                    }}
                    aria-label="처리할 수량"
                  />
                  개
                </label>
                <button
                  className="grid h-10 w-10 place-items-center rounded-lg bg-white text-[#4b8975] disabled:opacity-40"
                  disabled={actionQuantity >= actionItem.quantity}
                  onClick={() =>
                    setActionQuantity(Math.min(actionItem.quantity, actionQuantity + 1))
                  }
                  aria-label="처리 수량 늘리기"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            {actionError && (
              <p className="m-0 mt-3 text-[13px] text-[#c24545]" role="alert">
                {actionError}
              </p>
            )}
            <div className="mt-6 flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
                onClick={() => setActionItem(null)}
                disabled={actionSaving}
              >
                취소
              </button>
              <button
                className="flex min-h-11 flex-1 items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white"
                onClick={confirmAction}
                disabled={actionSaving}
              >
                {actionSaving
                  ? '처리 중...'
                  : expiryState(actionItem.expiryDate) === 'overdue'
                    ? '네, 버렸어요'
                    : actionNeedsApproval
                      ? '허락 요청하기'
                      : '네, 먹었어요'}
              </button>
            </div>
          </section>
        </div>
      )}
      {deleteItem && (
        <div
          className="fixed inset-0 z-[3] flex items-center justify-center bg-[#153b3229] p-5"
          onClick={() => setDeleteItem(null)}
        >
          <section
            ref={deleteModalRef}
            className="w-full max-w-[400px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-confirmation-title">음식을 삭제할까요?</h2>
            <p className="m-0 text-[14px] font-medium leading-[1.6] text-[#586a61]">
              {deleteItem.name}을(를) 삭제하면 다시 복구할 수 없습니다.
            </p>
            {deleteError && (
              <p className="m-0 mt-3 text-[13px] text-[#c24545]" role="alert">
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
                onClick={() => setDeleteItem(null)}
                disabled={deleteSaving}
              >
                취소
              </button>
              <button
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#b64a43] px-[18px] py-3.5 font-bold text-white"
                onClick={confirmDelete}
                disabled={deleteSaving}
              >
                {deleteSaving ? '삭제 중...' : '삭제하기'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
