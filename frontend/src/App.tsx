import { useEffect, useMemo, useState } from 'react';
import { Check, LogOut, Plus, Refrigerator, Snowflake, X } from 'lucide-react';
import { api, Item, session, User } from './api';
import { cn } from './utils/cn';

const zoneLabels = { ALL: '전체', FRIDGE: '냉장', FREEZER: '냉동' } as const;
const quickNames = ['우유', '계란', '두부', '닭가슴살', '반찬', '김치'];
const dayDiff = (date: string) =>
  Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
const dday = (date: string) => {
  const diff = dayDiff(date);
  return diff === 0 ? 'D-0' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
};
const expiryState = (date: string) => {
  const diff = dayDiff(date);
  if (diff < 0) return 'overdue';
  if (diff <= 2) return 'expiring';
  return 'normal';
};
const dateAfter = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function Entry({
  onReady,
}: {
  onReady: (value: { accessCode: string; userId: number; userName: string }) => void;
}) {
  const [code, setCode] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [newName, setNewName] = useState('');
  const [color, setColor] = useState('#2563EB');
  async function verify() {
    setError('');
    try {
      const enteredCode = code.trim();
      const result = await api.verify(enteredCode);
      if (!result.valid) throw new Error('입장 코드가 올바르지 않습니다.');
      setUsers(await api.users(enteredCode));
      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '입장할 수 없습니다.');
    }
  }
  async function create() {
    try {
      const user = await api.createUser(newName.trim(), color, code.trim());
      onReady({ accessCode: code.trim(), userId: user.id, userName: user.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : '사용자를 만들 수 없습니다.');
    }
  }
  return (
    <main className="entry">
      <div className="brand-mark">
        <Refrigerator size={26} />
      </div>
      <p className="eyebrow">공용 냉장고 반출입 관리 체계</p>
      <h1>
        우리 냉장고를
        <br />
        <em>가볍게</em> 관리해요
      </h1>
      {!verified ? (
        <div className="entry-form">
          <label>
            공용 입장 코드
            <input
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="입장 코드"
              onKeyDown={(event) => event.key === 'Enter' && verify()}
            />
          </label>
          <button className="primary wide" onClick={verify}>
            냉장고 들어가기
          </button>
        </div>
      ) : (
        <div className="entry-form">
          <label>
            나는 누구인가요
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">이름을 선택하세요</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <button
              className="primary wide"
              onClick={() => {
                const user = users.find((item) => String(item.id) === selected)!;
                onReady({ accessCode: code, userId: user.id, userName: user.name });
              }}
            >
              이 이름으로 시작하기 <Check size={18} />
            </button>
          )}
          <div className="new-user">
            <span>새 이름</span>
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="이름"
            />
            <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
            <button className="secondary" onClick={create}>
              추가
            </button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </main>
  );
}

function AddItem({
  userId,
  onClose,
  onAdded,
}: {
  userId: number;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState(dateAfter(3));
  const [zone, setZone] = useState('FRIDGE');
  const [quantity, setQuantity] = useState(1);
  const [isShared, setShared] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    try {
      await api.createItem({ name, expiryDate, zone, quantity, isShared, userId });
      onAdded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록하지 못했습니다.');
    }
  }
  return (
    <div className="scrim" onClick={onClose}>
      <section className="sheet" onClick={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <div>
            <p className="eyebrow">NEW ITEM</p>
            <h2>냉장고에 넣기</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X />
          </button>
        </div>
        <label>
          무엇을 넣었나요?
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 우유"
          />
        </label>
        <div className="chips">
          {quickNames.map((value) => (
            <button
              key={value}
              className={cn('chip', name === value && 'selected')}
              onClick={() => setName(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <label>
          유통기한
          <div className="date-options">
            {[
              [0, '오늘'],
              [3, '+3일'],
              [7, '+7일'],
              [14, '+14일'],
            ].map(([days, label]) => (
              <button
                key={String(days)}
                className={cn(expiryDate === dateAfter(Number(days)) && 'selected')}
                onClick={() => setExpiryDate(dateAfter(Number(days)))}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
          />
        </label>
        <div className="split">
          <label>
            보관 위치
            <select value={zone} onChange={(event) => setZone(event.target.value)}>
              <option value="FRIDGE">냉장</option>
              <option value="FREEZER">냉동</option>
            </select>
          </label>
          <label>
            수량
            <div className="stepper">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
              <strong>{quantity}</strong>
              <button onClick={() => setQuantity(quantity + 1)}>+</button>
            </div>
          </label>
        </div>
        <button
          className={cn('shared-toggle', isShared && 'selected')}
          onClick={() => setShared(!isShared)}
        >
          함께 먹을 수 있어요 <i />
        </button>
        {error && <p className="error">{error}</p>}
        <button className="primary wide" disabled={!name.trim()} onClick={submit}>
          냉장고에 등록하기 <Plus size={18} />
        </button>
      </section>
    </div>
  );
}

function Dashboard({
  current,
  onLogout,
}: {
  current: { accessCode: string; userId: number; userName: string };
  onLogout: () => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [zone, setZone] = useState<keyof typeof zoneLabels>('ALL');
  const [mine, setMine] = useState(false);
  const [adding, setAdding] = useState(false);
  const [actionItem, setActionItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    const query = new URLSearchParams();
    if (zone !== 'ALL') query.set('zone', zone);
    if (mine) query.set('mineUserId', String(current.userId));
    try {
      setItems(await api.items(`?${query}`));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [zone, mine]);
  const overdueCount = useMemo(
    () => items.filter((item) => expiryState(item.expiryDate) === 'overdue').length,
    [items],
  );
  const expiringCount = useMemo(
    () => items.filter((item) => expiryState(item.expiryDate) === 'expiring').length,
    [items],
  );
  async function confirmAction() {
    if (!actionItem) {
      return;
    }
    const status = expiryState(actionItem.expiryDate) === 'overdue' ? 'DISCARDED' : 'CONSUMED';
    await api.updateItem(actionItem.id, { status });
    setActionItem(null);
    load();
  }
  return (
    <main className="app-shell">
      <header>
        <div className="header-title">
          <span className="logo">
            <Refrigerator size={20} />
          </span>
          <div>
            <h1>공용 냉장고 반출입 관리 체계</h1>
          </div>
        </div>
        <button className="icon-button" onClick={onLogout}>
          <LogOut size={18} />
        </button>
      </header>
      <section className="welcome">
        <div>
          <p>안녕하세요, {current.userName}님</p>
          <h2>냉장고를 살펴볼까요?</h2>
        </div>
        <div className="avatar">{current.userName[0]}</div>
      </section>
      {overdueCount > 0 ? (
        <section className="alert-card overdue-alert">
          <div className="alert-icon">!</div>
          <div>
            <strong>기한이 지난 음식이 {overdueCount}개 있어요</strong>
            <p>
              {expiringCount > 0
                ? `곧 만료되는 음식도 ${expiringCount}개 있어요`
                : '먼저 확인해 주세요'}
            </p>
          </div>
          <span>›</span>
        </section>
      ) : expiringCount > 0 ? (
        <section className="alert-card">
          <div className="alert-icon">!</div>
          <div>
            <strong>곧 만료되는 음식이 {expiringCount}개 있어요</strong>
            <p>오늘부터 먼저 먹어보세요</p>
          </div>
          <span>›</span>
        </section>
      ) : null}
      <div className="toolbar">
        <div className="tabs">
          {Object.entries(zoneLabels).map(([key, label]) => (
            <button
              key={key}
              className={cn(zone === key && 'active')}
              onClick={() => setZone(key as keyof typeof zoneLabels)}
            >
              {key === 'FRIDGE' && <Refrigerator size={15} />}{' '}
              {key === 'FREEZER' && <Snowflake size={15} />} {label}
            </button>
          ))}
        </div>
        <button className={cn('mine-toggle', mine && 'active')} onClick={() => setMine(!mine)}>
          내 것만
        </button>
      </div>
      <div className="list-head">
        <span>{zoneLabels[zone]} 보관 중</span>
        <strong>{items.length}개</strong>
      </div>
      {loading ? (
        <div className="empty">냉장고를 확인하는 중...</div>
      ) : items.length === 0 ? (
        <div className="empty">아직 보관 중인 음식이 없어요</div>
      ) : (
        <div className="item-list">
          {items.map((item) => (
            <article className={cn('item-card', expiryState(item.expiryDate))} key={item.id}>
              <div className="item-main">
                <span
                  className={cn(
                    'dday',
                    expiryState(item.expiryDate) === 'overdue' && 'overdue',
                    expiryState(item.expiryDate) === 'expiring' && 'urgent',
                  )}
                >
                  {dday(item.expiryDate)}
                </span>
                <div>
                  <h3>
                    {item.name} <small>× {item.quantity}</small>
                  </h3>
                  <div className="meta">
                    <span className="owner-dot" style={{ backgroundColor: item.user.colorCode }} />
                    {item.user.name}
                    {item.isShared && <b>공용</b>}
                  </div>
                </div>
              </div>
              <button
                className={cn('consume', expiryState(item.expiryDate) === 'overdue' && 'discard')}
                onClick={() => setActionItem(item)}
              >
                <Check size={16} />{' '}
                {expiryState(item.expiryDate) === 'overdue' ? '버렸어요' : '먹었어요'}
              </button>
            </article>
          ))}
        </div>
      )}
      <button className="fab" onClick={() => setAdding(true)}>
        <Plus />
      </button>
      {adding && (
        <AddItem userId={current.userId} onClose={() => setAdding(false)} onAdded={load} />
      )}
      {actionItem && (
        <div className="scrim confirmation-scrim" onClick={() => setActionItem(null)}>
          <section
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="consume-confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="consume-confirmation-title">
              {expiryState(actionItem.expiryDate) === 'overdue'
                ? '버린 음식으로 처리할까요?'
                : '먹은 음식으로 처리할까요?'}
            </h2>
            <p className="confirmation-copy">
              다음 품목이 보관 목록에서 사라집니다.
              <strong>{actionItem.name}</strong>
            </p>
            <div className="confirmation-actions">
              <button className="secondary confirmation-button" onClick={() => setActionItem(null)}>
                취소
              </button>
              <button className="primary confirmation-button" onClick={confirmAction}>
                {expiryState(actionItem.expiryDate) === 'overdue' ? '네, 버렸어요' : '네, 먹었어요'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
export function App() {
  const [current, setCurrent] = useState(session.get());
  function enter(value: { accessCode: string; userId: number; userName: string }) {
    session.set(value);
    setCurrent(value);
  }
  return current ? (
    <Dashboard
      current={current}
      onLogout={() => {
        session.clear();
        setCurrent(null);
      }}
    />
  ) : (
    <Entry onReady={enter} />
  );
}
