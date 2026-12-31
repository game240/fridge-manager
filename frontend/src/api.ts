const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';
export type User = { id: number; name: string; colorCode: string };
export type Item = {
  id: number;
  name: string;
  zone: 'FRIDGE' | 'FREEZER';
  isShared: boolean;
  quantity: number;
  initialQuantity: number;
  expiryDate: string;
  status: string;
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
export type OcrLinePayload = {
  text: string;
  score?: number;
  box?: [number, number][];
};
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
export type UpdateItemPayload = { userId: number } & Partial<
  Pick<Item, 'quantity' | 'isShared' | 'zone'>
> & {
    name?: string;
    expiryDate?: string;
  };
export const session = {
  get: () => {
    try {
      return JSON.parse(localStorage.getItem('fridge-session') ?? 'null') as {
        accessCode: string;
        userId: number;
        userName: string;
      } | null;
    } catch {
      return null;
    }
  },
  set: (value: { accessCode: string; userId: number; userName: string }) =>
    localStorage.setItem('fridge-session', JSON.stringify(value)),
  clear: () => localStorage.removeItem('fridge-session'),
};
async function request<T>(
  path: string,
  options: RequestInit = {},
  accessCode?: string,
): Promise<T> {
  const current = session.get();
  const code = accessCode ?? current?.accessCode;
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(code ? { 'x-access-code': code } : {}),
      ...options.headers,
    },
  });
  if (response.status === 401) {
    session.clear();
    throw new Error('입장 코드가 만료되었거나 올바르지 않습니다. 다시 입장해 주세요.');
  }
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.message ?? '요청을 처리하지 못했습니다.',
    );
  return response.json();
}
export const api = {
  verify: (code: string) =>
    request<{ valid: boolean }>('/auth/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  users: (accessCode?: string) => request<User[]>('/users', {}, accessCode),
  items: (params: string) => request<ItemPage>(`/items${params}`),
  expiryItems: (
    state: ExpiryItemState,
    zone?: string,
    mineUserId?: number,
    page = 1,
    limit = 20,
  ) => {
    const query = new URLSearchParams({ state, page: String(page), limit: String(limit) });
    if (zone && zone !== 'ALL') query.set('zone', zone);
    if (mineUserId) query.set('mineUserId', String(mineUserId));
    return request<ExpiryItemsResponse>(`/items/expiry?${query}`);
  },
  history: (params = '') => request<HistoryPage>(`/items/history${params}`),
  consumptionRequests: (userId: number) =>
    request<ConsumptionRequest[]>(`/items/consumption-requests?userId=${userId}`),
  requestConsumption: (id: number, userId: number, quantity: number) =>
    request<ConsumptionRequest>(`/items/${id}/consumption-requests`, {
      method: 'POST',
      body: JSON.stringify({ userId, quantity }),
    }),
  reviewConsumptionRequest: (requestId: number, userId: number, approved: boolean) =>
    request<ConsumptionRequest>(`/items/consumption-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ userId, approved }),
    }),
  cancelConsumptionRequest: (requestId: number, userId: number) =>
    request<{ id: number }>(`/items/consumption-requests/${requestId}?userId=${userId}`, {
      method: 'DELETE',
    }),
  createItem: (data: unknown) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(data) }),
  consumeItem: (id: number, userId: number, quantity: number) =>
    request<Item>(`/items/${id}/consume`, {
      method: 'POST',
      body: JSON.stringify({ userId, quantity }),
    }),
  discardItem: (id: number, userId: number, quantity: number) =>
    request<Item>(`/items/${id}/discard`, {
      method: 'POST',
      body: JSON.stringify({ userId, quantity }),
    }),
  updateItem: (id: number, data: UpdateItemPayload) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteItem: (id: number, userId: number) =>
    request<{ id: number }>(`/items/${id}?userId=${userId}`, { method: 'DELETE' }),
  parseExpiry: (data: { lines: OcrLinePayload[]; today: string; timezone: 'Asia/Seoul' }) =>
    request<ExpiryLlmParseResponse>('/ocr/expiry/parse', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
