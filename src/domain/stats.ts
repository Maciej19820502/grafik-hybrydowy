import type { PlanContext } from './context';
import { OFFICES, officeStatus, statusOffice, type Assignments } from './types';
import { validateSchedule } from './validator';

export interface EmployeeStats {
  employeeId: string;
  code: string;
  required: number;
  assigned: number;
  perWeek: { weekId: string; required: number; assigned: number }[];
  homeShare: number;
}

export interface Kpis {
  workDays: number;
  totalRequired: number;
  totalAssigned: number;
  avgOccupancy: Record<'A' | 'B', number>;
  avgInOffices: number;
  violations: number;
  perEmployee: EmployeeStats[];
}

export function computeKpis(ctx: PlanContext, a: Assignments | null): Kpis {
  const perEmployee: EmployeeStats[] = ctx.active.map((e) => {
    const perWeek = ctx.weeks.map((w) => ({
      weekId: w.id,
      required: ctx.required(e.id, w),
      assigned: a ? ctx.availDays(e.id, w).filter((d) => statusOffice(a[e.id]?.[d])).length : 0,
    }));
    return {
      employeeId: e.id,
      code: e.code,
      required: perWeek.reduce((s, x) => s + x.required, 0),
      assigned: perWeek.reduce((s, x) => s + x.assigned, 0),
      perWeek,
      homeShare: 0,
    };
  });
  const occ = { A: 0, B: 0 };
  if (a)
    for (const d of ctx.workDays)
      for (const o of OFFICES) occ[o] += ctx.active.filter((e) => ctx.isAvailable(e.id, d) && a[e.id]?.[d] === officeStatus(o)).length;
  const n = Math.max(1, ctx.workDays.length);
  return {
    workDays: ctx.workDays.length,
    totalRequired: perEmployee.reduce((s, x) => s + x.required, 0),
    totalAssigned: perEmployee.reduce((s, x) => s + x.assigned, 0),
    avgOccupancy: { A: occ.A / n, B: occ.B / n },
    avgInOffices: (occ.A + occ.B) / n,
    violations: a ? validateSchedule(ctx, a).length : 0,
    perEmployee,
  };
}
