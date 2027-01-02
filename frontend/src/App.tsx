import { useEffect, useState, useSyncExternalStore } from 'react';
import { binding } from './push';
import { SettingsPage } from './components/pages/settings/SettingsPage';
import { session } from './api';
import { EntryPage } from './components/pages/access/EntryPage';
import { DashboardPage } from './components/pages/items/DashboardPage';
import { InstallAppButton } from './components/atoms/InstallAppButton';

export type Destination = {
  target: 'approval' | 'result' | 'history' | 'dashboard' | 'settings';
  id?: number;
  connection: string;
};

export function App() {
  const current = useSyncExternalStore(session.subscribe, session.get, () => null);
  const [settings, setSettings] = useState(false);
  const [destination, setDestination] = useState<Destination | null>(null);
  useEffect(() => {
    setSettings(false);
    setDestination(null);
    async function open(data: Destination) {
      if (!current || !data?.connection) return;
      const local = await binding().catch(() => undefined);
      if (
        session.get() !== current ||
        local?.userId !== current.userId ||
        local.connection !== data.connection
      )
        return;
      setSettings(data.target === 'settings');
      setDestination(data.target === 'settings' ? null : data);
    }
    function message(event: MessageEvent) {
      if (event.data?.type === 'fridge-notification') void open(event.data.data);
    }
    if (location.hash.startsWith('#push=')) {
      const raw = location.hash.slice(6);
      history.replaceState(null, '', location.pathname + location.search);
      try {
        void open(JSON.parse(decodeURIComponent(raw)));
      } catch {
        /* Ignore invalid links. */
      }
    }
    navigator.serviceWorker?.addEventListener('message', message);
    return () => navigator.serviceWorker?.removeEventListener('message', message);
  }, [current]);
  function enter(value: NonNullable<ReturnType<typeof session.get>>) {
    session.set(value);
  }
  return (
    <>
      {current ? (
        <>
          {settings && <SettingsPage current={current} onBack={() => setSettings(false)} />}
          <div hidden={settings}>
            <DashboardPage
              key={current.userId}
              onSettings={() => setSettings(true)}
              destination={destination}
              onOpened={setDestination}
              current={current}
              onLogout={() => {
                session.clear();
              }}
            />
          </div>
        </>
      ) : (
        <EntryPage onReady={enter} />
      )}
      {!settings && <InstallAppButton />}
    </>
  );
}
