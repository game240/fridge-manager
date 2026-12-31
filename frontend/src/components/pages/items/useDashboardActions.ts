import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type ConsumptionRequest, type Item } from '@/api';
import { expiryState } from './itemDisplay';

export function useDashboardActions(
  currentUserId: number,
  consumptionRequests: ConsumptionRequest[],
) {
  const queryClient = useQueryClient();
  const invalidateItems = () => {
    void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
    void queryClient.invalidateQueries({ queryKey: ['item-history'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-notice'] });
    void queryClient.invalidateQueries({ queryKey: ['expiry-items'] });
  };
  const itemActionMutation = useMutation({
    mutationFn: async ({ item, quantity }: { item: Item; quantity: number }) => {
      if (expiryState(item.expiryDate) === 'overdue') {
        return api.discardItem(item.id, currentUserId, quantity);
      }
      const request = consumptionRequests.find(
        (candidate) => candidate.item.id === item.id && candidate.requester.id === currentUserId,
      );
      if (item.userId !== currentUserId && request?.status !== 'APPROVED') {
        return api.requestConsumption(item.id, currentUserId, quantity);
      }
      return api.consumeItem(item.id, currentUserId, quantity);
    },
    onSuccess: invalidateItems,
  });
  const deleteMutation = useMutation({
    mutationFn: (item: Item) => api.deleteItem(item.id, currentUserId),
    onSuccess: invalidateItems,
  });
  const reviewMutation = useMutation({
    mutationFn: ({ requestId, approved }: { requestId: number; approved: boolean }) =>
      api.reviewConsumptionRequest(requestId, currentUserId, approved),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['consumption-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['stored-items'] });
    },
  });
  return { itemActionMutation, deleteMutation, reviewMutation };
}
