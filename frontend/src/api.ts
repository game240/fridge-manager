import { session } from './session';
import type { Proof } from './push';
import type {
  ConsumptionRequest,
  CreateItemPayload,
  ExpiryItemState,
  ExpiryItemsResponse,
  ExpiryLlmParseResponse,
  HistoryPage,
  Item,
  ItemHistory,
  ItemPage,
  OcrLinePayload,
  UpdateItemPayload,
  User,
} from './api/types';

export type * from './api/types';

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
export { session } from './session';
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
    session.clear(true);
    throw new ApiError('입장 코드가 만료되었거나 올바르지 않습니다. 다시 입장해 주세요.', 401);
  }
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    throw new ApiError(details?.message ?? '요청을 처리하지 못했습니다.', response.status, details);
  }
  return response.json();
}
export const api = {
  pushConfig: () => request<{ publicKey: string | null }>('/alerts/push/config'),
  pushStatus: (value: Proof) =>
    request<{ connection: string | null }>('/alerts/push/subscription/status', {
      method: 'POST',
      body: JSON.stringify(value),
    }),
  pushRegister: (value: Proof & { p256dh: string }) =>
    request<{ connection: string }>('/alerts/push/subscription', {
      method: 'PUT',
      body: JSON.stringify(value),
    }),
  pushTest: (value: Proof) =>
    request<{ scheduled: true }>('/alerts/push/test', {
      method: 'POST',
      body: JSON.stringify(value),
    }),
  historyEntry: (id: number) => request<ItemHistory>('/items/history/' + id),
  verify: (code: string) =>
    request<{ valid: boolean }>('/auth/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  users: (accessCode?: string) => request<User[]>('/users', {}, accessCode),
  items: (params: string, signal?: AbortSignal) => request<ItemPage>(`/items${params}`, { signal }),
  expiryItems: (
    state: ExpiryItemState,
    zone?: string,
    mineUserId?: number,
    page = 1,
    limit = 20,
    signal?: AbortSignal,
  ) => {
    const query = new URLSearchParams({ state, page: String(page), limit: String(limit) });
    if (zone && zone !== 'ALL') query.set('zone', zone);
    if (mineUserId) query.set('mineUserId', String(mineUserId));
    return request<ExpiryItemsResponse>(`/items/expiry?${query}`, { signal });
  },
  history: (params = '', signal?: AbortSignal) =>
    request<HistoryPage>(`/items/history${params}`, { signal }),
  consumptionRequests: (userId: number, signal?: AbortSignal) =>
    request<ConsumptionRequest[]>(`/items/consumption-requests?userId=${userId}`, { signal }),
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
  createItem: (data: CreateItemPayload) =>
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
