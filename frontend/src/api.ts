const API_BASE =
  import.meta.env.VITE_API_BASE ??
  (window.location.port === '5173'
    ? `${window.location.protocol}//${window.location.hostname}:3000/api`
    : '/api');
export type User = { id: number; name: string; colorCode: string };
export type Item = {
  id: number;
  name: string;
  zone: 'FRIDGE' | 'FREEZER';
  isShared: boolean;
  quantity: number;
  expiryDate: string;
  status: string;
  userId: number;
  user: User;
};
export type UpdateItemPayload = Partial<Pick<Item, 'quantity' | 'isShared' | 'zone'>> & {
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
  createUser: (name: string, colorCode: string, accessCode?: string) =>
    request<User>(
      '/users',
      { method: 'POST', body: JSON.stringify({ name, colorCode }) },
      accessCode,
    ),
  items: (params: string) => request<Item[]>(`/items${params}`),
  createItem: (data: unknown) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(data) }),
  updateItem: (id: number, data: UpdateItemPayload | { status: 'CONSUMED' | 'DISCARDED' }) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};
