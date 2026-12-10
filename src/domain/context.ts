import { monthDays, planWeeks } from './calendar';
import { eachDay } from './dates';
import { requiredFor } from './rules';
import type { Absence, CalendarOptions, DayInfo, Employee, ISODate, Pins, Rules, WeekInfo } from './types';

export interface PlanInput {
  year: number;
  month: number; // 1–12
  employees: Employee[];
  rules: Rules;
  absences: Absence[];
  calendar: CalendarOptions;
  pins?: Pins;
}

export interface PlanContext extends PlanInput {
  pins: Pins;
  days: DayInfo[];
  dayMap: Map<ISODate, DayInfo>;
  weeks: WeekInfo[];
  weekOf: Map<ISODate, WeekInfo>;
  active: Employee[];
  workDays: ISODate[];
  isAbsent(empId: string, date: ISODate): boolean;
  /** Dzień roboczy, pracownik aktywny i nieobecny = false. */
  isAvailable(empId: string, date: ISODate): boolean;
  availDays(empId: string, week: WeekInfo): ISODate[];
  required(empId: string, week: WeekInfo): number;
  availableOn(date: ISODate): Employee[];
}

export function buildContext(input: PlanInput): PlanContext {
  const days = monthDays(input.year, input.month, input.calendar);
  const dayMap = new Map(days.map((d) => [d.date, d]));
  const weeks = planWeeks(days);
  const weekOf = new Map<ISODate, WeekInfo>();
  for (const w of weeks) for (const d of w.days) weekOf.set(d, w);
  const active = input.employees.filter((e) => e.active);
  const activeIds = new Set(active.map((e) => e.id));
  const absent = new Set<string>();
  const first = days[0].date;
  const last = days[days.length - 1].date;
  for (const a of input.absences) {
    if (!a.from || !a.to || a.from > a.to) continue;
    const from = a.from < first ? first : a.from;
    const to = a.to > last ? last : a.to;
    if (from > to) continue;
    for (const d of eachDay(from, to)) absent.add(`${a.employeeId}|${d}`);
  }
  const isAbsent = (e: string, d: ISODate) => absent.has(`${e}|${d}`);
  const isAvailable = (e: string, d: ISODate) =>
    activeIds.has(e) && dayMap.get(d)?.kind === 'WORK' && !isAbsent(e, d);
  const availDays = (e: string, w: WeekInfo) => w.workDays.filter((d) => isAvailable(e, d));
  return {
    ...input,
    pins: input.pins ?? {},
    days,
    dayMap,
    weeks,
    weekOf,
    active,
    workDays: days.filter((d) => d.kind === 'WORK').map((d) => d.date),
    isAbsent,
    isAvailable,
    availDays,
    required: (e, w) => requiredFor(input.rules, availDays(e, w).length),
    availableOn: (d) => active.filter((e) => isAvailable(e.id, d)),
  };
}
