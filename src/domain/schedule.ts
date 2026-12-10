import type { PlanContext } from './context';
import type { Assignments, CellStatus, ISODate } from './types';

/** Status komórki siatki: blokady (weekend, święto, nieobecność) wyliczane z kalendarza i nieobecności. */
export function cellStatus(ctx: PlanContext, a: Assignments, empId: string, date: ISODate): CellStatus {
  const day = ctx.dayMap.get(date);
  if (!day || day.kind === 'WEEKEND') return 'WEEKEND';
  if (day.kind === 'HOLIDAY') return 'SWIETO';
  if (!ctx.active.some((e) => e.id === empId)) return 'NIEAKTYWNY';
  if (ctx.isAbsent(empId, date)) return 'NIEOBECNOSC';
  return a[empId]?.[date] ?? 'ZDALNIE';
}

export const cloneAssignments = (a: Assignments): Assignments =>
  Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { ...v }]));
