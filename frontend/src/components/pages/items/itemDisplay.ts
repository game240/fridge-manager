export const zoneLabels = { ALL: '전체', FRIDGE: '냉장', FREEZER: '냉동' } as const;

const KST = 'Asia/Seoul';

function kstDateKey(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: KST }).format(date);
}

function dateKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return kstDateKey(new Date(value));
}

export const dayDiff = (date: string) => {
  const target = Date.parse(`${dateKey(date)}T00:00:00Z`);
  const today = Date.parse(`${kstDateKey(new Date())}T00:00:00Z`);
  return Math.round((target - today) / 86400000);
};

export const dday = (date: string) => {
  const diff = dayDiff(date);
  return diff === 0 ? 'D-0' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
};

export const expiryState = (date: string) => {
  const diff = dayDiff(date);
  if (diff < 0) return 'overdue';
  if (diff <= 2) return 'expiring';
  return 'normal';
};

export const dateAfter = (days: number) => {
  const date = new Date(`${kstDateKey(new Date())}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: KST }).format(new Date(date));

export function formatDateTime(date: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: KST,
  }).format(new Date(date));
}
