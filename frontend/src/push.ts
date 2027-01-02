import type { Session } from './session';

type Binding = { userId: number; connection: string };
export type Proof = { userId: number; endpoint: string; auth: string };

export function binding(value?: Binding | null) {
  return new Promise<Binding | undefined>((resolve, reject) => {
    const open = indexedDB.open('fridge-push', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('state', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('state');
      if (value === null) store.delete('active');
      else if (value) store.put(value, 'active');
      const read = store.get('active');
      tx.oncomplete = () => resolve(read.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}

export function proof(userId: number, sub: PushSubscription): Proof {
  const auth = sub.toJSON().keys?.auth;
  if (!auth) throw new Error('알림 구독 정보를 읽을 수 없어요.');
  return { userId, endpoint: sub.endpoint, auth };
}

export async function disconnect(current: Session, expired = false, logout = false) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  const active = await binding();
  if (active && active.userId !== current.userId) return;
  // Invalidate a signed-out session immediately, even when the server is offline.
  if (logout) await binding(null);
  const reg = await navigator.serviceWorker.getRegistration();
  const notifications = (await reg?.getNotifications?.().catch(() => [])) ?? [];
  notifications.forEach((n) => n.close());
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) {
    if (!logout) await binding(null);
    return;
  }
  // Cleanup must not re-enter the normal 401 session handler.
  const removal = expired
    ? undefined
    : fetch((import.meta.env.VITE_API_BASE ?? '/api') + '/alerts/push/subscription', {
        method: 'DELETE',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'x-access-code': current.accessCode },
        body: JSON.stringify(proof(current.userId, sub)),
      }).then((response) => {
        if (!response.ok) throw new Error('알림 연결 해제에 실패했어요.');
      });
  try {
    // Keep the browser proof for an explicit retry if the server is offline.
    if (logout) await Promise.all([removal, sub.unsubscribe()]);
    else {
      await removal;
      await binding(null);
      await sub.unsubscribe();
    }
  } catch {
    throw new Error('알림 해제를 완료하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.');
  }
}
