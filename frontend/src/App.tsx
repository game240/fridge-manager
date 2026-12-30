import { useState } from 'react';
import { session } from './api';
import { EntryPage } from './components/pages/access/EntryPage';
import { DashboardPage } from './components/pages/items/DashboardPage';
import { InstallAppButton } from './components/atoms/InstallAppButton';

type CurrentUser = { accessCode: string; userId: number; userName: string };

export function App() {
  const [current, setCurrent] = useState<CurrentUser | null>(session.get());
  function enter(value: CurrentUser) {
    session.set(value);
    setCurrent(value);
  }
  return (
    <>
      {current ? (
        <DashboardPage
          current={current}
          onLogout={() => {
            session.clear();
            setCurrent(null);
          }}
        />
      ) : (
        <EntryPage onReady={enter} />
      )}
      <InstallAppButton />
    </>
  );
}
