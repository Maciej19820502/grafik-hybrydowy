import type { PlanContext } from './context';
import { hashString, mulberry32 } from './rng';
import type { Assignments, ISODate, OfficeId, WeekInfo } from './types';
import { statusOffice } from './types';
import { solveWeek, type EmployeeShort, type OfficeShort, type PinConflict, type WeekSolution } from './weekModel';

export interface GenerateResult {
  assignments: Assignments;
  /** true = wszystkie ograniczenia twarde spełnione. */
  feasible: boolean;
  employeeShort: EmployeeShort[];
  officeShort: OfficeShort[];
  pinConflicts: PinConflict[];
  seed: number;
}

/** S4: biuro „macierzyste” – na przemian A, B wg kolejności oznaczeń. */
export function homeOffices(ctx: PlanContext): Map<string, OfficeId> {
  const sorted = [...ctx.active].sort((a, b) => a.code.localeCompare(b.code, 'pl'));
  return new Map(sorted.map((e, i) => [e.id, i % 2 === 0 ? 'A' : 'B']));
}

const weekRng = (seed: number, week: WeekInfo) => mulberry32((Math.imul(seed + 1, 2654435761) ^ hashString(week.id)) >>> 0);

function officeDows(ctx: PlanContext, a: Assignments, week: WeekInfo): Map<string, Set<number>> {
  const m = new Map<string, Set<number>>();
  for (const e of ctx.active) {
    const s = new Set<number>();
    for (const d of week.workDays) if (statusOffice(a[e.id]?.[d])) s.add(ctx.dayMap.get(d)!.dow);
    m.set(e.id, s);
  }
  return m;
}

function merge(target: Assignments, sol: WeekSolution) {
  for (const [e, byDay] of Object.entries(sol.assignments)) Object.assign((target[e] ??= {}), byDay);
}

/**
 * Generuje grafik na cały miesiąc. Determinizm: te same dane + ziarno → ten sam grafik.
 * Gdy grafik jest niewykonalny, zwraca „najlepszy możliwy” z feasible = false (UI nie pokazuje go bez zgody).
 */
export function generateSchedule(ctx: PlanContext, seed = 1): GenerateResult {
  const home = homeOffices(ctx);
  const assignments: Assignments = {};
  const monthSurplus = new Map<string, number>();
  let prevWeekDows = new Map<string, Set<number>>();
  const res: GenerateResult = { assignments, feasible: true, employeeShort: [], officeShort: [], pinConflicts: [], seed };
  for (const week of ctx.weeks) {
    const sol = solveWeek(ctx, week, { mode: 'generate', rng: weekRng(seed, week), homeOffice: home, monthSurplus, prevWeekDows });
    merge(assignments, sol);
    for (const [e, s] of sol.surplus) monthSurplus.set(e, (monthSurplus.get(e) ?? 0) + s);
    prevWeekDows = officeDows(ctx, assignments, week);
    res.employeeShort.push(...sol.employeeShort);
    res.officeShort.push(...sol.officeShort);
    res.pinConflicts.push(...sol.pinConflicts);
  }
  res.feasible = res.employeeShort.length === 0 && res.officeShort.length === 0 && res.pinConflicts.length === 0;
  return res;
}

/**
 * Przelicza wskazane tygodnie w trybie „naprawy minimalnej” (DECYZJE.md D-06):
 * zachowuje jak najwięcej obecnych komórek. Pozostałe tygodnie kopiuje bez zmian.
 */
export function repairWeeks(ctx: PlanContext, current: Assignments, weekIds: ISODate[], seed = 1): GenerateResult {
  const home = homeOffices(ctx);
  const assignments: Assignments = {};
  // kopia obecnego stanu, tylko komórki w dniach, w których pracownik jest dostępny
  for (const e of ctx.active)
    for (const d of ctx.workDays) {
      const s = current[e.id]?.[d];
      if (ctx.isAvailable(e.id, d)) (assignments[e.id] ??= {})[d] = s ?? 'ZDALNIE';
    }
  const res: GenerateResult = { assignments, feasible: true, employeeShort: [], officeShort: [], pinConflicts: [], seed };
  const ids = new Set(weekIds);
  for (const week of ctx.weeks) {
    if (!ids.has(week.id)) continue;
    const sol = solveWeek(ctx, week, {
      mode: 'repair',
      rng: weekRng(seed, week),
      homeOffice: home,
      monthSurplus: new Map(),
      prevWeekDows: new Map(),
      current,
    });
    merge(assignments, sol);
    res.employeeShort.push(...sol.employeeShort);
    res.officeShort.push(...sol.officeShort);
    res.pinConflicts.push(...sol.pinConflicts);
  }
  res.feasible = res.employeeShort.length === 0 && res.officeShort.length === 0 && res.pinConflicts.length === 0;
  return res;
}
