import { dayOfWeek, daysInMonth, mondayOf, shortPL, toISO } from './dates';
import { holidayMap } from './holidays';
import type { CalendarOptions, DayInfo, ISODate, WeekInfo } from './types';

export const EXTRA_DAY_OFF_NAME = 'Dzień wolny (decyzja firmy / za święto w sobotę)';

/** Wszystkie dni miesiąca z oznaczeniem rodzaju. Miesiąc 1–12. */
export function monthDays(year: number, month: number, opts: CalendarOptions = { extraDaysOff: [] }): DayInfo[] {
  const holidays = holidayMap(year);
  const extra = new Set(opts.extraDaysOff);
  const out: DayInfo[] = [];
  for (let d = 1; d <= daysInMonth(year, month); d++) {
    const date = toISO(year, month, d);
    const dow = dayOfWeek(date);
    const hName = holidays.get(date) ?? (extra.has(date) ? EXTRA_DAY_OFF_NAME : undefined);
    const kind = dow >= 6 ? 'WEEKEND' : hName ? 'HOLIDAY' : 'WORK';
    out.push({ date, dow, kind, holidayName: hName, weekId: mondayOf(date) });
  }
  return out;
}

/**
 * Tygodnie (pon–nd) miesiąca. Tygodnie bez dni roboczych w miesiącu są pomijane
 * (np. 28.12.2026–3.01.2027 dla stycznia 2027) – patrz DECYZJE.md D-03.
 */
export function planWeeks(days: DayInfo[]): WeekInfo[] {
  const map = new Map<ISODate, DayInfo[]>();
  for (const d of days) {
    if (!map.has(d.weekId)) map.set(d.weekId, []);
    map.get(d.weekId)!.push(d);
  }
  const weeks: WeekInfo[] = [];
  for (const [id, ds] of map) {
    const workDays = ds.filter((d) => d.kind === 'WORK').map((d) => d.date);
    if (workDays.length === 0) continue;
    const mondayToFriday = ds.filter((d) => d.dow <= 5);
    weeks.push({
      id,
      days: ds.map((d) => d.date),
      workDays,
      label: `${shortPL(mondayToFriday[0]?.date ?? ds[0].date)}–${shortPL(mondayToFriday[mondayToFriday.length - 1]?.date ?? ds[ds.length - 1].date)}`,
      isFull: workDays.length === 5,
    });
  }
  return weeks;
}

export const workDaysCount = (days: DayInfo[]) => days.filter((d) => d.kind === 'WORK').length;
