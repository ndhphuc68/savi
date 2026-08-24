export function createUtcDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0
) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
}

export function getCurrentUtcMonthStart(now = new Date()) {
  return createUtcDate(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
}

export function getUtcMonthStart(date: Date) {
  return createUtcDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

export function addUtcMonths(date: Date, offset: number) {
  return createUtcDate(date.getUTCFullYear(), date.getUTCMonth() + 1 + offset, 1);
}

export function getUtcMonthBounds(month: Date) {
  if (!Number.isFinite(month.getTime())) throw new RangeError('Month must be a valid date.');

  const start = getUtcMonthStart(month);
  const nextMonth = addUtcMonths(start, 1);
  return { start: start.getTime(), nextMonth: nextMonth.getTime() };
}

export function formatUtcDateInput(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseUtcDateInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = createUtcDate(year, month, day);
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null;
}
