// Imported by the generated Workbox worker. Keep routing and identity local.
function activeConnection() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('fridge-push', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('state').objectStore('state').get('active');
      read.onsuccess = () => resolve(read.result?.connection);
      read.onerror = () => reject(read.error);
      db.close();
    };
  });
}

self.addEventListener('push', (event) => {
  event.waitUntil(showPush(event.data));
});

async function showPush(data) {
  let message;
  try {
    message = data?.json();
  } catch {
    return;
  }
  if (message?.version !== 1 || !message.connection || typeof message.body !== 'string') return;
  const { connection, target, id, tag, body } = message;
  if (!['approval', 'result', 'history', 'dashboard', 'settings'].includes(target)) return;
  if (connection !== (await activeConnection())) return;
  await self.registration.showNotification(
    target === 'dashboard' ? '냉장고를 확인해 주세요' : '공용 냉장고',
    {
      body,
      tag,
      icon: '/pwa-192.png',
      data: { connection, target, id },
    },
  );
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openDestination(event.notification.data));
});

async function openDestination(data) {
  if (!data?.connection || data.connection !== (await activeConnection())) return;
  const windows = await self.clients.matchAll({ type: 'window' });
  const existing = windows.find((client) => new URL(client.url).pathname === '/');
  if (existing) {
    existing.postMessage({ type: 'fridge-notification', data });
    if (!existing.focused) await existing.focus();
    return;
  }
  await self.clients.openWindow('/#push=' + encodeURIComponent(JSON.stringify(data)));
}
