export const zoneLabels = { ALL: '전체', FRIDGE: '냉장', FREEZER: '냉동' } as const;

export const dayDiff = (date: string) =>
  Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);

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
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(
    new Date(date),
  );

export function formatDateTime(date: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Seoul',
  }).format(new Date(date));
}
