import type { PlanContext } from './context';
import { shortPL } from './dates';
import { cap } from './rules';
import { MSG } from '../texts/pl';
import { OFFICES, officeStatus, statusOffice, type Assignments, type Violation } from './types';

/**
 * NIEZALEŻNY walidator H1–H3 (DECYZJE.md D-08). Liczy wszystko wprost z komórek grafiku.
 * Brak wpisu w dniu dostępności traktowany jest jak praca zdalna.
 */
export function validateSchedule(ctx: PlanContext, a: Assignments): Violation[] {
  const v: Violation[] = [];
  const code = new Map(ctx.employees.map((e) => [e.id, e.code]));
  const activeIds = new Set(ctx.active.map((e) => e.id));

  // H3: przydział do biura w dniu niedostępnym
  for (const [eid, byDay] of Object.entries(a)) {
    for (const [date, st] of Object.entries(byDay)) {
      if (!statusOffice(st)) continue;
      const day = ctx.dayMap.get(date);
      if (!day) continue; // poza planowanym miesiącem
      let why: string | null = null;
      if (day.kind === 'WEEKEND') why = MSG.h3Why.WEEKEND;
      else if (day.kind === 'HOLIDAY') why = MSG.h3Why.HOLIDAY;
      else if (!activeIds.has(eid)) why = MSG.h3Why.INACTIVE;
      else if (ctx.isAbsent(eid, date)) why = MSG.h3Why.ABSENT;
      if (why)
        v.push({ rule: 'H3', date, employeeId: eid, office: statusOffice(st)!, message: MSG.h3(code.get(eid) ?? eid, shortPL(date), why) });
    }
  }

  // H1: obsada każdego biura w każdym dniu roboczym
  for (const date of ctx.workDays) {
    for (const o of OFFICES) {
      const n = ctx.active.filter((e) => ctx.isAvailable(e.id, date) && a[e.id]?.[date] === officeStatus(o)).length;
      if (n < ctx.rules.minStaff[o])
        v.push({ rule: 'H1', date, office: o, message: MSG.h1Below(o, shortPL(date), n, ctx.rules.minStaff[o]) });
      if (n > cap(ctx.rules.maxStaff[o]))
        v.push({ rule: 'H1', date, office: o, message: MSG.h1Above(o, shortPL(date), n, ctx.rules.maxStaff[o]!) });
    }
  }

  // H2: tygodniowe minimum
  for (const w of ctx.weeks) {
    for (const e of ctx.active) {
      const avail = ctx.availDays(e.id, w);
      const req = ctx.required(e.id, w);
      const got = avail.filter((d) => statusOffice(a[e.id]?.[d]) !== null).length;
      if (got < req)
        v.push({ rule: 'H2', weekId: w.id, employeeId: e.id, message: MSG.h2(e.code, w.label, got, req) });
    }
  }
  return v;
}
