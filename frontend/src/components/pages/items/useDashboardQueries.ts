import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '@/api';

export function useDashboardQueries({
  currentUserId,
  zone,
  mine,
  view,
  pageSize,
}: {
  currentUserId: number;
  zone: keyof typeof import('./itemDisplay').zoneLabels;
  mine: boolean;
  view: 'stored' | 'history' | 'expiry';
  pageSize: number;
}) {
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
  const consumptionRequestsQuery = useQuery({
    queryKey: ['consumption-requests', currentUserId],
    queryFn: () => api.consumptionRequests(currentUserId),
  });
  const storedItemsQuery = useInfiniteQuery({
    queryKey: ['stored-items', zone, mine ? currentUserId : null],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam), limit: String(pageSize) });
      if (zone !== 'ALL') query.set('zone', zone);
      if (mine) query.set('mineUserId', String(currentUserId));
      return api.items(`?${query}`, signal);
    },
    getNextPageParam: (lastPage, pages) => (lastPage.hasMore ? pages.length + 1 : undefined),
  });
  const historyQuery = useInfiniteQuery({
    queryKey: ['item-history', mine ? currentUserId : null],
    initialPageParam: 1,
    enabled: view === 'history',
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ page: String(pageParam), limit: String(pageSize) });
      if (mine) query.set('userId', String(currentUserId));
      return api.history(`?${query}`, signal);
    },
    getNextPageParam: (lastPage, pages) => (lastPage.hasMore ? pages.length + 1 : undefined),
  });
  return {
    noticeQuery,
    consumptionRequestsQuery,
    storedItemsQuery,
    historyQuery,
    consumptionRequests: consumptionRequestsQuery.data ?? [],
    items: storedItemsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    itemsTotal: storedItemsQuery.data?.pages[0]?.total ?? 0,
    itemsHasMore: Boolean(storedItemsQuery.hasNextPage),
    itemsLoadingMore: storedItemsQuery.isFetchingNextPage,
    loading: storedItemsQuery.isLoading,
    loadError: storedItemsQuery.error instanceof Error ? storedItemsQuery.error.message : '',
    history: historyQuery.data?.pages.flatMap((page) => page.items) ?? [],
    historyHasMore: Boolean(historyQuery.hasNextPage),
    historyLoadingMore: historyQuery.isFetchingNextPage,
    historyLoading: historyQuery.isLoading,
    historyError: historyQuery.error instanceof Error ? historyQuery.error.message : '',
  };
}
