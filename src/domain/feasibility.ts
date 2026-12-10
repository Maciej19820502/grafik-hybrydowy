import { buildContext, type PlanContext, type PlanInput } from './context';
import { shortPL } from './dates';
import { generateSchedule, type GenerateResult } from './generator';
import { cap, maxTotal, minTotal, requiredFor } from './rules';
import { MSG, P4_LABEL } from '../texts/pl';
import type { ISODate, PartialWeekRule, Rules, WeekInfo } from './types';

export interface DayBalance {
  date: ISODate;
  available: number;
  /** P1_A + P1_B */
  needed: number;
  /** min(P2_A + P2_B, dostępni) */
  places: number;
  ok: boolean;
}

export interface WeekBalance {
  week: WeekInfo;
  /** Σ wymaganych dni w biurze (minima pracowników). */
  required: number;
  /** Σ po dniach min(P2_A + P2_B, dostępni). */
  places: number;
  /** Σ po dniach (P1_A + P1_B) – ile osobodni potrzeba do minimalnej obsady. */
  minCoverage: number;
  /** max(0, required − places) */
  deficit: number;
  /** Przy P5 = NIE: max(0, minCoverage − required). */
  noSurplusShort: number;
  days: DayBalance[];
  ok: boolean;
}

export interface FeasibilityReport {
  weeks: WeekBalance[];
  /** Wynik prostej tabeli sum (warunek konieczny). */
  aggregateOk: boolean;
  /** Wynik dokładny (silnik przepływowy). */
  feasible: boolean;
  problems: string[];
  totalRequired: number;
  totalPlaces: number;
  totalDeficit: number;
  /** Najlepszy możliwy grafik (gdy feasible – optymalny). */
  best: GenerateResult;
}

export function weekBalances(ctx: PlanContext): WeekBalance[] {
  const { rules } = ctx;
  return ctx.weeks.map((week) => {
    const required = ctx.active.reduce((s, e) => s + ctx.required(e.id, week), 0);
    const days: DayBalance[] = week.workDays.map((date) => {
      const available = ctx.availableOn(date).length;
      const needed = minTotal(rules);
      const places = Math.min(maxTotal(rules), available);
      return { date, available, needed, places, ok: available >= needed };
    });
    const places = days.reduce((s, d) => s + d.places, 0);
    const minCoverage = days.reduce((s, d) => s + d.needed, 0);
    const deficit = Math.max(0, required - places);
    const noSurplusShort = rules.allowSurplus ? 0 : Math.max(0, minCoverage - required);
    return { week, required, places, minCoverage, deficit, noSurplusShort, days, ok: deficit === 0 && noSurplusShort === 0 && days.every((d) => d.ok) };
  });
}

export function analyzeFeasibility(ctx: PlanContext, seed = 1): FeasibilityReport {
  const weeks = weekBalances(ctx);
  const best = generateSchedule(ctx, seed);
  const problems: string[] = [];
  const code = new Map(ctx.employees.map((e) => [e.id, e.code]));
  for (const w of weeks) {
    if (w.deficit > 0) problems.push(MSG.weekDeficit(w.week.label, w.required, w.places));
    for (const d of w.days) if (!d.ok) problems.push(MSG.dayShort(shortPL(d.date), d.available, d.needed));
    if (w.noSurplusShort > 0) problems.push(MSG.noSurplusShort(w.week.label, w.required, w.minCoverage));
  }
  const aggregateOk = weeks.every((w) => w.ok);
  for (const p of best.pinConflicts) {
    if (p.kind === 'NOT_AVAILABLE') problems.push(MSG.pinNotAvailable(code.get(p.employeeId!) ?? '?', shortPL(p.date)));
    else problems.push(MSG.pinOverCap(p.office!, shortPL(p.date)));
  }
  if (aggregateOk && !best.feasible) {
    const weekIds = new Set([...best.employeeShort.map((s) => s.weekId), ...best.officeShort.map((s) => ctx.weekOf.get(s.date)!.id)]);
    for (const w of weeks.filter((x) => weekIds.has(x.week.id))) problems.push(MSG.structural(w.week.label));
    for (const s of best.employeeShort) problems.push(MSG.empCannot(code.get(s.employeeId) ?? '?', ctx.weeks.find((w) => w.id === s.weekId)!.label, s.required, s.got));
    for (const s of best.officeShort) problems.push(MSG.officeCannot(s.office, shortPL(s.date), s.min, s.got));
  }
  return {
    weeks,
    aggregateOk,
    feasible: best.feasible,
    problems,
    totalRequired: weeks.reduce((s, w) => s + w.required, 0),
    totalPlaces: weeks.reduce((s, w) => s + w.places, 0),
    totalDeficit: weeks.reduce((s, w) => s + w.deficit, 0),
    best,
  };
}

export interface Suggestion {
  id: string;
  text: string;
  patch: Partial<Rules>;
}

const isFeasible = (input: PlanInput, rules: Rules) => generateSchedule(buildContext({ ...input, rules }), 1).feasible;

/** 2–3 konkretne propozycje zmian parametrów, każda sprawdzona silnikiem (daje grafik wykonalny). */
export function suggestFixes(input: PlanInput, max = 3): Suggestion[] {
  const r = input.rules;
  const out: Suggestion[] = [];
  const n = input.employees.filter((e) => e.active).length;
  const fullReq = n * requiredFor(r, 5);

  // 1. pojemność
  if (r.maxStaff.A !== null || r.maxStaff.B !== null) {
    const start = Math.max(cap(r.maxStaff.A) === Infinity ? 0 : r.maxStaff.A!, cap(r.maxStaff.B) === Infinity ? 0 : r.maxStaff.B!, r.minStaff.A, r.minStaff.B);
    for (let k = start + 1; k <= n; k++) {
      const rules = { ...r, maxStaff: { A: k, B: k } };
      if (isFeasible(input, rules)) {
        out.push({ id: 'capacity', text: MSG.suggestCapacity(k, 5 * Math.min(2 * k, n), fullReq), patch: { maxStaff: { A: k, B: k } } });
        break;
      }
    }
    if (isFeasible(input, { ...r, maxStaff: { A: null, B: null } }))
      out.push({ id: 'unlimited', text: MSG.suggestUnlimited, patch: { maxStaff: { A: null, B: null } } });
  }
  // 2. reguła tygodni niepełnych
  for (const rule of ['PROPORTIONAL', 'PROPORTIONAL_DOWN', 'RIGID'] as PartialWeekRule[]) {
    if (rule === r.partialWeekRule) continue;
    if (isFeasible(input, { ...r, partialWeekRule: rule }))
      out.push({ id: `p4-${rule}`, text: MSG.suggestP4(P4_LABEL[rule]), patch: { partialWeekRule: rule } });
  }
  // 3. minimum dni w tygodniu
  for (let k = r.minDaysFullWeek - 1; k >= 1; k--) {
    const rules = { ...r, minDaysFullWeek: k };
    if (isFeasible(input, rules)) {
      out.push({ id: 'p3', text: MSG.suggestP3(k, n * requiredFor(rules, 5), 5 * Math.min(maxTotal(r), n)), patch: { minDaysFullWeek: k } });
      break;
    }
  }
  // 4. minimalna obsada
  for (let k = Math.max(r.minStaff.A, r.minStaff.B) - 1; k >= 1; k--) {
    const rules = { ...r, minStaff: { A: Math.min(k, r.minStaff.A), B: Math.min(k, r.minStaff.B) } };
    if (isFeasible(input, rules)) {
      out.push({ id: 'p1', text: MSG.suggestMinStaff(k), patch: { minStaff: rules.minStaff } });
      break;
    }
  }
  // 5. nadwyżka
  if (!r.allowSurplus && isFeasible(input, { ...r, allowSurplus: true }))
    out.push({ id: 'p5', text: MSG.suggestSurplus, patch: { allowSurplus: true } });
  // „bez limitu” pokazujemy tylko gdy nie ma propozycji konkretnej pojemności lub jest miejsce
  const ordered = [...out.filter((s) => s.id !== 'unlimited'), ...out.filter((s) => s.id === 'unlimited')];
  return ordered.slice(0, max);
}
