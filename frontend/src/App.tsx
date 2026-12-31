import { useSyncExternalStore } from 'react';
import { session } from './api';
import { EntryPage } from './components/pages/access/EntryPage';
import { DashboardPage } from './components/pages/items/DashboardPage';
import { InstallAppButton } from './components/atoms/InstallAppButton';

export function App() {
  const current = useSyncExternalStore(session.subscribe, session.get, () => null);
  function enter(value: NonNullable<ReturnType<typeof session.get>>) {
    session.set(value);
  }
  return (
    <>
      {current ? (
        <DashboardPage
          current={current}
          onLogout={() => {
            session.clear();
          }}
        />
      ) : (
        <EntryPage onReady={enter} />
      )}
      <InstallAppButton />
    </>
  );
}
