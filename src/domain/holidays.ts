import { addDays, toISO } from './dates';
import type { ISODate } from './types';

/**
 * Wielkanoc (kalendarz gregoriański) – algorytm Meeusa/Jonesa/Butchera.
 */
export function easterSunday(year: number): ISODate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toISO(year, month, day);
}

export interface Holiday {
  date: ISODate;
  name: string;
}

/**
 * Dni ustawowo wolne od pracy (art. 1 pkt 1 ustawy o dniach wolnych od pracy, Dz.U. 2025 poz. 296).
 * Wigilia (24.12) – od 2025 r. (nowelizacja Dz.U. 2024 poz. 1965, w życiu od 1.02.2025).
 * Niedziele (pkt 2) nie są tu wymieniane – są i tak dniami nieroboczymi.
 */
export function polishHolidays(year: number): Holiday[] {
  const easter = easterSunday(year);
  const list: Holiday[] = [
    { date: toISO(year, 1, 1), name: 'Nowy Rok' },
    { date: toISO(year, 1, 6), name: 'Święto Trzech Króli' },
    { date: easter, name: 'Wielkanoc (pierwszy dzień)' },
    { date: addDays(easter, 1), name: 'Wielkanoc (drugi dzień)' },
    { date: toISO(year, 5, 1), name: 'Święto Państwowe (1 Maja)' },
    { date: toISO(year, 5, 3), name: 'Święto Narodowe Trzeciego Maja' },
    { date: addDays(easter, 49), name: 'Zielone Świątki (pierwszy dzień)' },
    { date: addDays(easter, 60), name: 'Boże Ciało' },
    { date: toISO(year, 8, 15), name: 'Wniebowzięcie Najświętszej Maryi Panny' },
    { date: toISO(year, 11, 1), name: 'Wszystkich Świętych' },
    { date: toISO(year, 11, 11), name: 'Narodowe Święto Niepodległości' },
  ];
  if (year >= 2025) list.push({ date: toISO(year, 12, 24), name: 'Wigilia Bożego Narodzenia' });
  list.push(
    { date: toISO(year, 12, 25), name: 'Boże Narodzenie (pierwszy dzień)' },
    { date: toISO(year, 12, 26), name: 'Boże Narodzenie (drugi dzień)' },
  );
  return list.sort((x, y) => x.date.localeCompare(y.date));
}

export function holidayMap(year: number): Map<ISODate, string> {
  return new Map(polishHolidays(year).map((h) => [h.date, h.name]));
}
