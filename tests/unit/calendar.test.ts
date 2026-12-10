import { describe, expect, it } from 'vitest';
import { monthDays, planWeeks, workDaysCount } from '../../src/domain/calendar';
import { easterSunday, polishHolidays } from '../../src/domain/holidays';

describe('Przypadek 1: święta i kalendarz', () => {
  it('styczeń 2027: 1.01 i 6.01, 19 dni roboczych', () => {
    const days = monthDays(2027, 1);
    const hol = days.filter((d) => d.holidayName);
    expect(hol.map((d) => d.date)).toEqual(['2027-01-01', '2027-01-06']);
    expect(hol[0].holidayName).toBe('Nowy Rok');
    expect(workDaysCount(days)).toBe(19);
  });

  it('tygodnie stycznia 2027: 4, 5, 5, 5 dni; tydzień z 1.01 pominięty', () => {
    const weeks = planWeeks(monthDays(2027, 1));
    expect(weeks.map((w) => [w.id, w.workDays.length])).toEqual([
      ['2027-01-04', 4],
      ['2027-01-11', 5],
      ['2027-01-18', 5],
      ['2027-01-25', 5],
    ]);
    expect(weeks[0].label).toBe('4.01–8.01');
  });

  it.each([
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
  ])('Wielkanoc %i = %s', (y, d) => expect(easterSunday(y)).toBe(d));

  const expected: Record<number, string[]> = {
    2026: ['01-01', '01-06', '04-05', '04-06', '05-01', '05-03', '05-24', '06-04', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26'],
    2027: ['01-01', '01-06', '03-28', '03-29', '05-01', '05-03', '05-16', '05-27', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26'],
    2028: ['01-01', '01-06', '04-16', '04-17', '05-01', '05-03', '06-04', '06-15', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26'],
  };
  it.each([2026, 2027, 2028])('komplet 14 świąt w %i (w tym Boże Ciało i Wigilia)', (y) => {
    const list = polishHolidays(y);
    expect(list.map((h) => h.date.slice(5))).toEqual(expected[y]);
    expect(list.find((h) => h.name === 'Boże Ciało')).toBeTruthy();
    expect(list.find((h) => h.name.startsWith('Wigilia'))?.date).toBe(`${y}-12-24`);
  });

  it('Wigilia nie jest dniem wolnym przed 2025 r.', () => {
    expect(polishHolidays(2024).some((h) => h.date === '2024-12-24')).toBe(false);
    expect(polishHolidays(2025).some((h) => h.date === '2025-12-24')).toBe(true);
  });

  it('dodatkowy dzień wolny (za święto w sobotę) jest traktowany jak święto', () => {
    const days = monthDays(2027, 1, { extraDaysOff: ['2027-01-15'] });
    expect(days.find((d) => d.date === '2027-01-15')?.kind).toBe('HOLIDAY');
    expect(workDaysCount(days)).toBe(18);
  });
});
