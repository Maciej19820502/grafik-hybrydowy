import type { ISODate } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (y: number, m: number, d: number): ISODate => `${y}-${pad(m)}-${pad(d)}`;

export function parseISO(iso: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/** Prawidłowa data ISO? */
export function isValidISO(iso: unknown): iso is ISODate {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const { y, m, d } = parseISO(iso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const toUTC = (iso: ISODate) => {
  const { y, m, d } = parseISO(iso);
  return Date.UTC(y, m - 1, d);
};
const fromUTC = (t: number): ISODate => {
  const dt = new Date(t);
  return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
};

export const addDays = (iso: ISODate, n: number): ISODate => fromUTC(toUTC(iso) + n * 86400000);

/** 1 = poniedziałek … 7 = niedziela */
export function dayOfWeek(iso: ISODate): number {
  const d = new Date(toUTC(iso)).getUTCDay();
  return d === 0 ? 7 : d;
}

export const mondayOf = (iso: ISODate): ISODate => addDays(iso, 1 - dayOfWeek(iso));

export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** „12.01” */
export const shortPL = (iso: ISODate) => {
  const { m, d } = parseISO(iso);
  return `${d}.${pad(m)}`;
};
/** „12.01.2027” */
export const longPL = (iso: ISODate) => `${shortPL(iso)}.${parseISO(iso).y}`;

/** Dzisiejsza data lokalna jako ISO. */
export function todayISO(now = new Date()): ISODate {
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
