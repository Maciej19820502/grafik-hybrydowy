import type { PlanContext } from './context';
import { analyzeFeasibility } from './feasibility';
import { repairWeeks } from './generator';
import { cellStatus } from './schedule';
import type { Assignments, CellStatus, ISODate } from './types';

export interface CellChange {
  employeeId: string;
  date: ISODate;
  from: CellStatus;
  to: CellStatus;
  /** NIEOBECNOSC/POWROT – wynik samej zmiany nieobecności; NAPRAWA – zmiana zaproponowana przez naprawę. */
  kind: 'NIEOBECNOSC' | 'POWROT' | 'NAPRAWA';
}

export interface RepairProposal {
  assignments: Assignments;
  changes: CellChange[];
  affectedWeeks: ISODate[];
  feasible: boolean;
  problems: string[];
}

/** Tygodnie, w których zmieniła się dostępność pracowników między dwoma kontekstami. */
export function changedWeeks(oldCtx: PlanContext, newCtx: PlanContext): ISODate[] {
  const ids: ISODate[] = [];
  for (const w of newCtx.weeks) {
    const changed = newCtx.employees.some((e) => w.workDays.some((d) => oldCtx.isAvailable(e.id, d) !== newCtx.isAvailable(e.id, d)));
    if (changed) ids.push(w.id);
  }
  return ids;
}

export function diffCells(oldCtx: PlanContext, oldA: Assignments, newCtx: PlanContext, newA: Assignments): CellChange[] {
  const out: CellChange[] = [];
  for (const e of newCtx.employees) {
    for (const d of newCtx.workDays) {
      const from = cellStatus(oldCtx, oldA, e.id, d);
      const to = cellStatus(newCtx, newA, e.id, d);
      if (from === to) continue;
      const kind = to === 'NIEOBECNOSC' ? 'NIEOBECNOSC' : from === 'NIEOBECNOSC' ? 'POWROT' : 'NAPRAWA';
      out.push({ employeeId: e.id, date: d, from, to, kind });
    }
  }
  return out;
}

/**
 * Naprawa minimalna po zmianie nieobecności (lub innej zmianie dostępności).
 * Przelicza tylko tygodnie, których zmiana dotyczy, z karą za każdą zmienioną komórkę.
 * Gdy naprawa jest niemożliwa – feasible = false i problemy z analizy wykonalności (moduł D).
 */
export function proposeRepair(oldCtx: PlanContext, newCtx: PlanContext, current: Assignments, weeks?: ISODate[], seed = 1): RepairProposal {
  const affectedWeeks = weeks ?? changedWeeks(oldCtx, newCtx);
  const res = repairWeeks(newCtx, current, affectedWeeks, seed);
  const changes = diffCells(oldCtx, current, newCtx, res.assignments);
  const problems = res.feasible ? [] : analyzeFeasibility(newCtx, seed).problems;
  return { assignments: res.assignments, changes, affectedWeeks, feasible: res.feasible, problems };
}
