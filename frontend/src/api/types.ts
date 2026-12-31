export type User = { id: number; name: string; colorCode: string };
export type Item = {
  id: number;
  name: string;
  zone: 'FRIDGE' | 'FREEZER';
  isShared: boolean;
  quantity: number;
  initialQuantity: number;
  expiryDate: string;
  status: 'STORED' | 'CONSUMED' | 'DISCARDED';
  userId: number;
  user: User;
};
export type ItemHistory = {
  id: number;
  action: 'CONSUMED' | 'DISCARDED';
  quantity: number;
  remainingQuantity: number;
  occurredAt: string;
  user: User;
  item: Item;
};
export type ConsumptionRequest = {
  id: number;
  quantity: number;
  remainingQuantity: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONSUMED' | 'CANCELLED';
  createdAt: string;
  reviewedAt: string | null;
  requester: User;
  item: Item;
};
export type ExpiryItemState = 'overdue' | 'expiring';
export type ItemPage = { items: Item[]; total: number; hasMore: boolean };
export type HistoryPage = { items: ItemHistory[]; total: number; hasMore: boolean };
export type ExpiryItemsResponse = {
  state: ExpiryItemState;
  count: number;
  items: Item[];
  hasMore: boolean;
};
export type OcrLinePayload = { text: string; score?: number; box?: [number, number][] };
export type ExpiryLlmParseResponse = {
  enabled: boolean;
  result: {
    expiryDate: string;
    label: 'expiry' | 'best_before' | 'unknown';
    confidence: number;
    evidence: string;
    needsConfirmation: boolean;
  } | null;
};
export type CreateItemPayload = {
  name: string;
  zone: Item['zone'];
  isShared: boolean;
  quantity: number;
  expiryDate: string;
  userId: number;
};
export type UpdateItemPayload = { userId: number } & Partial<
  Pick<Item, 'quantity' | 'isShared' | 'zone'>
> & { name?: string; expiryDate?: string };
