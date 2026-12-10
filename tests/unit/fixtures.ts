import { buildContext, type PlanInput } from '../../src/domain/context';
import { DEFAULT_RULES } from '../../src/domain/rules';
import type { Absence, Employee, Rules } from '../../src/domain/types';

export const CODES = 'ABCDEFGHIJKLMNO'.split('');
export const employees = (n = 15): Employee[] =>
  CODES.slice(0, n).map((c) => ({ id: `e${c}`, code: c, active: true, hoursPerDay: 8 }));

export type InputOver = Partial<Omit<PlanInput, "rules">> & { rules?: Partial<Rules> };
export function input(over: InputOver = {}): PlanInput {
  return {
    year: 2027,
    month: 1,
    employees: over.employees ?? employees(),
    rules: { ...DEFAULT_RULES, ...(over.rules ?? {}) },
    absences: over.absences ?? [],
    calendar: over.calendar ?? { extraDaysOff: [] },
    pins: over.pins ?? {},
  };
}
export const ctxOf = (over: InputOver = {}) => buildContext(input(over));

let n = 0;
export const absence = (code: string, from: string, to = from, kind: Absence['kind'] = 'URLOP_WYPOCZYNKOWY'): Absence => ({
  id: `abs${++n}`,
  employeeId: `e${code}`,
  from,
  to,
  kind,
});

export const DEMO_ABSENCES = () => [
  absence('C', '2027-01-11', '2027-01-15'),
  absence('H', '2027-01-20', '2027-01-22'),
  absence('M', '2027-01-07', '2027-01-07', 'DELEGACJA'),
  absence('K', '2027-01-25', '2027-01-29'),
];
