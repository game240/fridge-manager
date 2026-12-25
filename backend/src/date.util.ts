const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
export function parseKstDate(value: string): Date {
  const match = /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!match) throw new Error('Date must use YYYY-MM-DD');
  return new Date(`${value}T00:00:00.000+09:00`);
}
export function kstDayStart(date = new Date()): Date {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - KST_OFFSET_MS);
}
export function addDays(date: Date, days: number) { return new Date(date.getTime() + days * 86400000); }
export function dayDifference(expiry: Date, today = new Date()) {
  return Math.round((kstDayStart(expiry).getTime() - kstDayStart(today).getTime()) / 86400000);
}

