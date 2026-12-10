import type { CalendarOptions, Employee, Pins, Rules, Absence, Assignments } from '../domain/types';
import type { Notice, SwapProposal } from '../domain/swaps';
import { DEFAULT_RULES } from '../domain/rules';

export const SCHEMA_VERSION = 1;

export interface StoredSchedule {
  year: number;
  month: number;
  assignments: Assignments;
  seed: number;
  generatedAt: string;
  /** true = „najlepszy możliwy” mimo niewykonalności (z naruszeniami). */
  bestEffort: boolean;
}

export interface AppState {
  schemaVersion: number;
  plan: { year: number; month: number };
  employees: Employee[];
  rules: Rules;
  /** Parametry zapamiętane przed scenariuszem „dokładnie 3”. */
  savedRules: Rules | null;
  absences: Absence[];
  calendar: CalendarOptions;
  pins: Pins;
  schedule: StoredSchedule | null;
  seed: number;
  swaps: SwapProposal[];
  notices: Notice[];
  /** 'ADMIN' albo id pracownika. */
  actingAs: string;
}

export const makeEmployees = (codes = 'ABCDEFGHIJKLMNO'): Employee[] =>
  codes.split('').map((c) => ({ id: `e${c}`, code: c, active: true, hoursPerDay: 8 }));

export function initialState(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: { year: 2027, month: 1 },
    employees: makeEmployees(),
    rules: structuredClone(DEFAULT_RULES),
    savedRules: null,
    absences: [],
    calendar: { extraDaysOff: [] },
    pins: {},
    schedule: null,
    seed: 1,
    swaps: [],
    notices: [],
    actingAs: 'ADMIN',
  };
}
