import { useEffect, useMemo, useState } from 'react';
import { Check, LogOut, Plus, Refrigerator, Snowflake } from 'lucide-react';
import { api, Item } from '../../../api';
import { cn } from '../../../utils/cn';
import { AddItem } from './AddItemModal';
import { ItemDetailModal } from './ItemDetailModal';
import { ItemEditModal } from './ItemEditModal';
import { dday, expiryState, zoneLabels } from './itemDisplay';

export function DashboardPage({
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
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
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
    <main className="relative min-h-screen max-w-[560px] mx-auto bg-[#f4f7f5] px-5 pt-6 pb-[100px] md:mt-5 md:min-h-[calc(100vh-40px)] md:rounded-3xl">
      <header className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-[#173e35] text-white">
            <Refrigerator size={20} />
          </span>
          <div className="min-w-0">
            <h1 className="m-0 max-w-[320px] text-2xl font-extrabold leading-[1.15] tracking-[-0.01em] text-[#173e35] whitespace-nowrap">
              공용 냉장고 반출입 관리 체계
            </h1>
          </div>
        </div>
        <button
          className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-transparent text-[#687a72]"
          onClick={onLogout}
        >
          <LogOut size={18} />
        </button>
      </header>
      <section className="flex items-center justify-between mx-0.5 mt-[38px] mb-[22px]">
        <div>
          <p>안녕하세요, {current.userName}님</p>
          <h2>냉장고를 살펴볼까요?</h2>
        </div>
        <div className="grid place-items-center w-[42px] h-[42px] rounded-full bg-[#4a8d75] font-bold text-white">
          {current.userName[0]}
        </div>
      </section>
      {overdueCount > 0 ? (
        <section className="flex items-center justify-between gap-3 rounded-2xl bg-[#fff0ef] p-[15px] text-[#7c3431]">
          <div className="grid place-items-center w-[31px] h-[31px] shrink-0 rounded-[10px] bg-[#f1bc4d] font-extrabold text-white">
            !
          </div>
          <div className="min-w-0 flex-1">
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
        <section className="flex items-center justify-between gap-3 rounded-2xl bg-[#fff7df] p-[15px] text-[#675022]">
          <div className="grid place-items-center w-[31px] h-[31px] shrink-0 rounded-[10px] bg-[#f1bc4d] font-extrabold text-white">
            !
          </div>
          <div className="min-w-0 flex-1">
            <strong>곧 만료되는 음식이 {expiringCount}개 있어요</strong>
            <p>오늘부터 먼저 먹어보세요</p>
          </div>
          <span>›</span>
        </section>
      ) : null}
      <div className="flex items-center gap-[9px] mt-[25px] overflow-auto">
        <div className="flex h-10 gap-1 rounded-[11px] bg-[#e6ece8] p-1">
          {Object.entries(zoneLabels).map(([key, label]) => (
            <button
              key={key}
              className={cn(
                'flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-transparent px-[11px] text-[12px] text-[#7d8c84]',
                zone === key && 'bg-white font-bold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
              )}
              onClick={() => setZone(key as keyof typeof zoneLabels)}
            >
              {key === 'FRIDGE' && <Refrigerator size={15} />}{' '}
              {key === 'FREEZER' && <Snowflake size={15} />} {label}
            </button>
          ))}
        </div>
        <button
          className={cn(
            'flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#dce5e0] bg-transparent px-[11px] py-2 text-[12px] text-[#7d8c84] ml-auto',
            mine && 'bg-white font-bold text-[#183e35] shadow-[0_2px_8px_#193e3512]',
          )}
          onClick={() => setMine(!mine)}
        >
          내 것만
        </button>
      </div>
      <div className="flex items-center justify-between mx-0.5 mt-6 mb-[11px] text-[12px] text-[#77857e]">
        <span>{zoneLabels[zone]} 보관 중</span>
        <strong>{items.length}개</strong>
      </div>
      {loading ? (
        <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] text-[#95a29c]">
          냉장고를 확인하는 중...
        </div>
      ) : items.length === 0 ? (
        <div className="grid justify-items-center gap-[9px] px-5 py-[70px] text-center text-[13px] text-[#95a29c]">
          아직 보관 중인 음식이 없어요
        </div>
      ) : (
        <div className="grid gap-[9px]">
          {items.map((item) => (
            <article
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border border-[#e3ebe6] bg-white p-[15px] shadow-[0_3px_12px_#173e3505]',
                expiryState(item.expiryDate),
              )}
              key={item.id}
              onClick={() => setDetailItem(item)}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'grid place-items-center w-[43px] h-[43px] shrink-0 rounded-[13px] bg-[#e8f1ed] text-[11px] font-extrabold text-[#40836c]',
                    expiryState(item.expiryDate) === 'overdue' && 'bg-[#ffe7e5] text-[#c44545]',
                    expiryState(item.expiryDate) === 'expiring' && 'bg-[#fff0e7] text-[#d56a40]',
                  )}
                >
                  {dday(item.expiryDate)}
                </span>
                <div>
                  <h3>
                    {item.name} <small>× {item.quantity}</small>
                  </h3>
                  <div className="flex items-center gap-[5px] text-[11px] text-[#89968f]">
                    <span
                      className="h-[7px] w-[7px] rounded-full"
                      style={{ backgroundColor: item.user.colorCode }}
                    />
                    {item.user.name}
                    {item.isShared && <b>공용</b>}
                  </div>
                </div>
              </div>
              <button
                className={cn(
                  'flex items-center gap-1 whitespace-nowrap rounded-[9px] border border-[#dce9e2] bg-[#f7fbf8] px-[9px] py-2 text-[11px] text-[#4b8975]',
                  expiryState(item.expiryDate) === 'overdue' &&
                    'border-[#f0c1bd] bg-[#fff4f2] text-[#c44545]',
                )}
                onClick={(event) => {
                  event.stopPropagation();
                  setActionItem(item);
                }}
              >
                <Check size={16} />{' '}
                {expiryState(item.expiryDate) === 'overdue' ? '버렸어요' : '먹었어요'}
              </button>
            </article>
          ))}
        </div>
      )}
      <button
        className="fixed bottom-[25px] right-[22px] grid h-14 w-14 place-items-center rounded-[18px] bg-[#173e35] text-white shadow-[0_10px_22px_#173e3544]"
        onClick={() => setAdding(true)}
      >
        <Plus />
      </button>
      {adding && (
        <AddItem userId={current.userId} onClose={() => setAdding(false)} onAdded={load} />
      )}
      {detailItem && !editingItem && (
        <ItemDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
          onEdit={() => setEditingItem(detailItem)}
        />
      )}
      {editingItem && (
        <ItemEditModal
          item={editingItem}
          onClose={() => {
            setEditingItem(null);
            setDetailItem(null);
          }}
          onSaved={(updated) => {
            setItems((currentItems) =>
              currentItems.map((item) => (item.id === updated.id ? updated : item)),
            );
            setEditingItem(null);
            setDetailItem(updated);
          }}
        />
      )}
      {actionItem && (
        <div
          className="fixed inset-0 z-[2] flex items-center justify-center bg-[#153b3229] p-5"
          onClick={() => setActionItem(null)}
        >
          <section
            className="w-full max-w-[400px] rounded-[22px] bg-[#fbfcfa] p-[26px_22px_22px] shadow-[0_18px_45px_#173e3533]"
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
            <p className="m-0 text-[14px] leading-[1.6] text-[#718079]">
              다음 품목이 보관 목록에서 사라집니다.
              <strong>{actionItem.name}</strong>
            </p>
            <div className="mt-6 flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
                onClick={() => setActionItem(null)}
              >
                취소
              </button>
              <button
                className="flex min-h-11 flex-1 items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white"
                onClick={confirmAction}
              >
                {expiryState(actionItem.expiryDate) === 'overdue' ? '네, 버렸어요' : '네, 먹었어요'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
