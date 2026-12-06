export function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Explicit +/- prefix (e.g. "+$5.00", "-$12.50") -- used anywhere a figure
// represents a signed change/net, like the "This Month" KPI.
export function formatSignedMoney(n: number): string {
  const sign = n < 0 ? '-' : '+';
  return `${sign}${formatMoney(Math.abs(n))}`;
}

// Calendar dates (finance entry/expense dates) arrive as "YYYY-MM-DD" or as
// midnight UTC ("YYYY-MM-DDT00:00:00.000Z"). Formatting those in the viewer's
// local zone showed the previous day west of UTC, so they're formatted in UTC.
// Real timestamps (any other time of day) still show in local time.
const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}(T00:00:00(\.0+)?Z)?$/;

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '--';
  const s = String(iso);
  const isCalendarDate = CALENDAR_DATE.test(s);
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00Z` : s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(isCalendarDate && { timeZone: 'UTC' }),
  });
}
