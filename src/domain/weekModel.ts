import type { PlanContext } from './context';
import { MinCostFlow } from './mcf';
import { cap } from './rules';
import { OFFICES, officeStatus, statusOffice, type ISODate, type OfficeId, type WeekInfo, type WorkStatus } from './types';

/** Skala kosztów – kryteria leksykograficznie (DECYZJE.md D-02, D-06). */
export const COST = {
  BIG: 1_000_000_000, // H1/H2 – jednostka obowiązkowa
  KEEP: 1_000_000, // naprawa: nagroda za pozostawienie komórki bez zmian
  CHANGE: 1_000_000, // naprawa: kara za nową komórkę w biurze
  SURPLUS: 100_000, // S1: dzień ponad minimum
  FAIR: 1_000, // S3: kolejne nadwyżki tej samej osoby w miesiącu
  WEEK_LOAD: 100, // naprawa: preferuj osoby z najmniejszą liczbą dni w biurze w tygodniu
  DAY_SPREAD: 60, // równomierne rozłożenie na dni: koszt k-tej osoby w biurach danego dnia (wypukły)
  SPREAD: 50, // S2: koszt k-tej osoby w danym biurze danego dnia (wypukły → równowaga A/B)
  HOME: 30, // S4: praca poza biurem „macierzystym”
  ROTATION: 25, // S5: ten sam dzień tygodnia co w poprzednim tygodniu
  RANDOM: 20, // S5: losowe zróżnicowanie (ziarno)
};

export interface WeekSolveOptions {
  mode: 'generate' | 'repair';
  rng: () => number;
  homeOffice: Map<string, OfficeId>;
  /** S3: liczba nadwyżek w poprzednich tygodniach. */
  monthSurplus: Map<string, number>;
  /** S5: dni tygodnia (1–5) w biurze w poprzednim tygodniu. */
  prevWeekDows: Map<string, Set<number>>;
  /** Tryb naprawy: obecny grafik. */
  current?: Record<string, Record<ISODate, WorkStatus>>;
}

export interface EmployeeShort {
  employeeId: string;
  weekId: ISODate;
  required: number;
  got: number;
}
export interface OfficeShort {
  date: ISODate;
  office: OfficeId;
  min: number;
  got: number;
}
export interface PinConflict {
  employeeId?: string;
  date: ISODate;
  office?: OfficeId;
  kind: 'NOT_AVAILABLE' | 'OVER_CAPACITY';
}

export interface WeekSolution {
  assignments: Record<string, Record<ISODate, WorkStatus>>;
  employeeShort: EmployeeShort[];
  officeShort: OfficeShort[];
  pinConflicts: PinConflict[];
  surplus: Map<string, number>;
}

export function solveWeek(ctx: PlanContext, week: WeekInfo, opt: WeekSolveOptions): WeekSolution {
  const { rules } = ctx;
  const emps = ctx.active;
  const days = week.workDays;
  const pinConflicts: PinConflict[] = [];

  // --- przypięcia ---
  const pinned = new Map<string, WorkStatus>(); // `${e}|${d}`
  const pinOffice = new Map<string, number>(); // `${d}|${X}`
  const pinnedOfficeOf = new Map<string, number>();
  for (const e of emps) {
    for (const d of days) {
      const p = ctx.pins[e.id]?.[d];
      if (!p) continue;
      if (!ctx.isAvailable(e.id, d)) {
        pinConflicts.push({ employeeId: e.id, date: d, kind: 'NOT_AVAILABLE' });
        continue;
      }
      pinned.set(`${e.id}|${d}`, p);
      const o = statusOffice(p);
      if (o) {
        pinOffice.set(`${d}|${o}`, (pinOffice.get(`${d}|${o}`) ?? 0) + 1);
        pinnedOfficeOf.set(e.id, (pinnedOfficeOf.get(e.id) ?? 0) + 1);
      }
    }
  }

  // --- węzły ---
  const S = 0;
  const T = 1;
  let n = 2;
  const empNode = new Map<string, number>();
  for (const e of emps) empNode.set(e.id, n++);
  const officeNode = new Map<string, number>(); // `${d}|${X}`
  const dayNode = new Map<ISODate, number>();
  for (const d of days) {
    dayNode.set(d, n++);
    for (const o of OFFICES) officeNode.set(`${d}|${o}`, n++);
  }
  const cells: { e: string; d: ISODate; node: number }[] = [];
  for (const e of emps)
    for (const d of days)
      if (ctx.isAvailable(e.id, d) && !pinned.has(`${e.id}|${d}`)) cells.push({ e: e.id, d, node: n++ });

  const g = new MinCostFlow(n);
  const empMandatory = new Map<string, { edge: number; need: number; required: number }>();
  const surplusEdges = new Map<string, number[]>();
  const cellEdges: { e: string; d: ISODate; o: OfficeId; edge: number }[] = [];
  const officeMandatory: { d: ISODate; o: OfficeId; edge: number; need: number; pinnedCount: number }[] = [];

  const weekOfficeNow = (e: string) =>
    days.filter((d) => statusOffice(opt.current?.[e]?.[d]) !== null && ctx.isAvailable(e, d)).length;

  // źródło → pracownik
  for (const e of emps) {
    const required = ctx.required(e.id, week);
    const freeDays = cells.filter((c) => c.e === e.id).length;
    const need = Math.max(0, required - (pinnedOfficeOf.get(e.id) ?? 0));
    const u = empNode.get(e.id)!;
    empMandatory.set(e.id, { edge: g.addEdge(S, u, need, -COST.BIG), need, required });
    const extra: number[] = [];
    if (rules.allowSurplus) {
      const prev = opt.monthSurplus.get(e.id) ?? 0;
      for (let k = 0; k < freeDays - need; k++)
        extra.push(g.addEdge(S, u, 1, COST.SURPLUS + COST.FAIR * (prev + k)));
    }
    surplusEdges.set(e.id, extra);
  }

  // pracownik → komórka (e,d) → biuro w dniu d
  for (const c of cells) {
    const dow = ctx.dayMap.get(c.d)!.dow;
    let w = 0;
    if (opt.mode === 'generate') {
      w = Math.floor(opt.rng() * COST.RANDOM);
      if (opt.prevWeekDows.get(c.e)?.has(dow)) w += COST.ROTATION;
    }
    g.addEdge(empNode.get(c.e)!, c.node, 1, w);
    const curOffice = statusOffice(opt.current?.[c.e]?.[c.d]);
    for (const o of OFFICES) {
      let cost = opt.homeOffice.get(c.e) === o ? 0 : COST.HOME;
      if (opt.mode === 'repair') {
        cost += curOffice === o ? -COST.KEEP : COST.CHANGE + COST.WEEK_LOAD * weekOfficeNow(c.e);
      }
      cellEdges.push({ e: c.e, d: c.d, o, edge: g.addEdge(c.node, officeNode.get(`${c.d}|${o}`)!, 1, cost) });
    }
  }

  // biuro w dniu d → dzień d → ujście
  for (const d of days) {
    const freeAvail = cells.filter((c) => c.d === d).length;
    const pinnedDay = (pinOffice.get(`${d}|A`) ?? 0) + (pinOffice.get(`${d}|B`) ?? 0);
    for (let k = 1; k <= freeAvail; k++) g.addEdge(dayNode.get(d)!, T, 1, COST.DAY_SPREAD * (pinnedDay + k));
    for (const o of OFFICES) {
      const p = pinOffice.get(`${d}|${o}`) ?? 0;
      const v = officeNode.get(`${d}|${o}`)!;
      const need = Math.max(0, rules.minStaff[o] - p);
      const room = cap(rules.maxStaff[o]) - p - need;
      if (room < 0 && p > 0 && p > cap(rules.maxStaff[o]))
        pinConflicts.push({ date: d, office: o, kind: 'OVER_CAPACITY' });
      const dn = dayNode.get(d)!;
      officeMandatory.push({ d, o, edge: g.addEdge(v, dn, need, -COST.BIG), need, pinnedCount: p });
      const optional = Math.min(Math.max(0, room), freeAvail);
      for (let k = 1; k <= optional; k++) g.addEdge(v, dn, 1, COST.SPREAD * (p + need + k));
    }
  }

  g.run(S, T);

  // --- odczyt ---
  const assignments: Record<string, Record<ISODate, WorkStatus>> = {};
  for (const e of emps) {
    for (const d of days) {
      if (!ctx.isAvailable(e.id, d)) continue;
      (assignments[e.id] ??= {})[d] = pinned.get(`${e.id}|${d}`) ?? 'ZDALNIE';
    }
  }
  for (const ce of cellEdges) if (g.flowOn(ce.edge) > 0) assignments[ce.e][ce.d] = officeStatus(ce.o);

  const employeeShort: EmployeeShort[] = [];
  const surplus = new Map<string, number>();
  for (const e of emps) {
    const m = empMandatory.get(e.id)!;
    const got = days.filter((d) => statusOffice(assignments[e.id]?.[d]) !== null).length;
    if (got < m.required) employeeShort.push({ employeeId: e.id, weekId: week.id, required: m.required, got });
    surplus.set(e.id, Math.max(0, got - m.required));
  }
  const officeShort: OfficeShort[] = [];
  for (const om of officeMandatory) {
    const total = emps.filter((e) => assignments[e.id]?.[om.d] === officeStatus(om.o)).length;
    if (total < rules.minStaff[om.o]) officeShort.push({ date: om.d, office: om.o, min: rules.minStaff[om.o], got: total });
  }
  return { assignments, employeeShort, officeShort, pinConflicts, surplus };
}
