import type { PlanContext } from './context';
import { eachDay, isValidISO, longPL } from './dates';
import type { Absence, ISODate } from './types';

export const ABS_ERR = {
  noEmployee: 'Wybierz pracownika.',
  badDate: 'Podaj poprawne daty (od i do).',
  reversed: 'Data „do” jest wcześniejsza niż data „od”. Zamień daty miejscami.',
  outside: (first: string, last: string) =>
    `Nieobecność jest poza planowanym miesiącem (${first}–${last}). Zmień daty albo przełącz planowany miesiąc.`,
  overlap: (from: string, to: string) =>
    `Ten pracownik ma już nieobecność ${from}–${to}, która nakłada się na podane daty. Edytuj istniejącą nieobecność.`,
  noWorkDays: 'W podanym zakresie nie ma dni roboczych (same weekendy lub święta). Nieobecność nie zmienia grafiku.',
};

export interface AbsenceCheck {
  errors: string[];
  warnings: string[];
  /** Dni robocze objęte nieobecnością w planowanym miesiącu. */
  workDays: ISODate[];
}

/** Walidacja formularza nieobecności. Weekendy i święta w zakresie są pomijane bez błędu. */
export function checkAbsence(ctx: PlanContext, a: Partial<Absence>, existing: Absence[]): AbsenceCheck {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!a.employeeId || !ctx.employees.some((e) => e.id === a.employeeId)) errors.push(ABS_ERR.noEmployee);
  if (!isValidISO(a.from) || !isValidISO(a.to)) {
    errors.push(ABS_ERR.badDate);
    return { errors, warnings, workDays: [] };
  }
  if (a.from > a.to) {
    errors.push(ABS_ERR.reversed);
    return { errors, warnings, workDays: [] };
  }
  const first = ctx.days[0].date;
  const last = ctx.days[ctx.days.length - 1].date;
  if (a.to < first || a.from > last) errors.push(ABS_ERR.outside(longPL(first), longPL(last)));
  const clash = existing.find((x) => x.id !== a.id && x.employeeId === a.employeeId && x.from <= a.to! && a.from! <= x.to);
  if (clash) errors.push(ABS_ERR.overlap(longPL(clash.from), longPL(clash.to)));
  const workDays = eachDay(a.from < first ? first : a.from, a.to > last ? last : a.to).filter((d) => ctx.dayMap.get(d)?.kind === 'WORK');
  if (!errors.length && workDays.length === 0) warnings.push(ABS_ERR.noWorkDays);
  return { errors, warnings, workDays };
}
