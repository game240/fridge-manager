import { useState } from 'react';
import type { ExpiryItemState, Item } from '@/api';

export function useDashboardModalState() {
  const [adding, setAdding] = useState(false);
  const [actionItem, setActionItem] = useState<Item | null>(null);
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [deleteItem, setDeleteItem] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [expiryStateFilter, setExpiryStateFilter] = useState<ExpiryItemState>('overdue');
  const [expiryRefreshKey, setExpiryRefreshKey] = useState(0);
  const [actionQuantity, setActionQuantity] = useState(1);
  const [actionError, setActionError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  function openAction(item: Item) {
    setActionItem(item);
    setActionQuantity(1);
    setActionError('');
  }

  function openExpiry(state: ExpiryItemState) {
    setExpiryStateFilter(state);
  }

  return {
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
    setExpiryStateFilter,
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
  };
}
