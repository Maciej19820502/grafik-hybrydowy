import type { PlanContext } from './context';
import { longPL, shortPL } from './dates';
import { cloneAssignments } from './schedule';
import { MSG } from '../texts/pl';
import { officeStatus, statusOffice, type Assignments, type ISODate, type OfficeId } from './types';

export type SwapStatus =
  | 'OCZEKUJE' // czeka na odpowiedź Y
  | 'CZEKA_NA_ADMINA' // Y zaakceptował, P7 = TAK
  | 'ZREALIZOWANA'
  | 'ODRZUCONA'
  | 'ODRZUCONA_PRZEZ_ADMINA'
  | 'WYCOFANA'
  | 'ANULOWANA'
  | 'WYGASLA'
  | 'KONFLIKT';

export const PENDING: SwapStatus[] = ['OCZEKUJE', 'CZEKA_NA_ADMINA'];
export const isPending = (s: SwapProposal) => PENDING.includes(s.status);

export interface SwapEvent {
  at: string;
  status: SwapStatus;
  by: string; // 'ADMIN' | 'SYSTEM' | id pracownika
  note?: string;
}

export interface SwapProposal {
  id: string;
  date: ISODate;
  fromId: string; // X – oddaje dzień w biurze
  toId: string; // Y – przejmuje biuro
  office: OfficeId;
  status: SwapStatus;
  createdAt: string;
  history: SwapEvent[];
}

export interface Notice {
  id: string;
  employeeId: string;
  at: string;
  text: string;
  read: boolean;
}

export interface SwapEnv {
  ctx: PlanContext;
  assignments: Assignments;
  today: ISODate;
  swaps: SwapProposal[];
}

export interface SwapState {
  swaps: SwapProposal[];
  notices: Notice[];
  assignments: Assignments;
}

export interface Candidate {
  employeeId: string;
  code: string;
  allowed: boolean;
  reason?: string;
}

const officeDaysInWeek = (env: SwapEnv, emp: string, date: ISODate) => {
  const w = env.ctx.weekOf.get(date)!;
  return w.workDays.filter((d) => env.ctx.isAvailable(emp, d) && statusOffice(env.assignments[emp]?.[d])).length;
};

/** Błędy po stronie proponującego X (niezależne od Y). */
export function checkGiver(env: SwapEnv, fromId: string, date: ISODate, ignoreSwapId?: string): string[] {
  const { ctx } = env;
  const errs: string[] = [];
  if (ctx.dayMap.get(date)?.kind !== 'WORK') return [MSG.swapNotWorkday];
  if (date < env.today) return [MSG.swapPast];
  if (!ctx.isAvailable(fromId, date) || !statusOffice(env.assignments[fromId]?.[date])) errs.push(MSG.swapNotOffice);
  if (ctx.pins[fromId]?.[date]) errs.push(MSG.swapMyPinned);
  if (!ctx.rules.allowSwapBelowMin && errs.length === 0) {
    const w = ctx.weekOf.get(date)!;
    const have = officeDaysInWeek(env, fromId, date);
    const req = ctx.required(fromId, w);
    if (have - 1 < req) errs.push(MSG.swapBelowMin(have - 1, w.label, req));
  }
  if (env.swaps.some((s) => s.id !== ignoreSwapId && isPending(s) && s.fromId === fromId && s.date === date)) errs.push(MSG.swapDuplicate);
  return errs;
}

/** Powód, dla którego Y nie może przejąć dnia (null = może). */
export function receiverProblem(env: SwapEnv, fromId: string, toId: string, date: ISODate): string | null {
  const { ctx } = env;
  if (toId === fromId) return MSG.swapSelf;
  if (!ctx.active.some((e) => e.id === toId)) return MSG.swapInactive;
  if (ctx.isAbsent(toId, date)) return MSG.swapAbsent;
  if (statusOffice(env.assignments[toId]?.[date])) return MSG.swapNotRemote;
  if (ctx.pins[toId]?.[date]) return MSG.swapPinned;
  return null;
}

/** Lista osób dla X: dozwolone i niedozwolone (z powodem). */
export function swapCandidates(env: SwapEnv, fromId: string, date: ISODate): Candidate[] {
  return env.ctx.employees
    .filter((e) => e.id !== fromId)
    .map((e) => {
      const reason = receiverProblem(env, fromId, e.id, date);
      return { employeeId: e.id, code: e.code, allowed: reason === null, reason: reason ?? undefined };
    });
}

export function checkSwap(env: SwapEnv, fromId: string, toId: string, date: ISODate, ignoreSwapId?: string): string[] {
  const errs = checkGiver(env, fromId, date, ignoreSwapId);
  const r = receiverProblem(env, fromId, toId, date);
  const code = env.ctx.employees.find((e) => e.id === toId)?.code ?? '?';
  if (r) errs.push(`${code} ${r}.`);
  return errs;
}

let counter = 0;
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${(++counter).toString(36)}`;
const notice = (employeeId: string, text: string, at: string): Notice => ({ id: newId('n'), employeeId, at, text, read: false });
const codeOf = (ctx: PlanContext, id: string) => ctx.employees.find((e) => e.id === id)?.code ?? '?';

/** Przy niepowodzeniu `state` jest obecne, gdy propozycja zmieniła status (np. KONFLIKT). */
export type SwapResult = { ok: true; state: SwapState; proposal: SwapProposal } | { ok: false; errors: string[]; state?: SwapState };

export function proposeSwap(env: SwapEnv, notices: Notice[], fromId: string, toId: string, date: ISODate, now: string): SwapResult {
  const errors = checkSwap(env, fromId, toId, date);
  if (errors.length) return { ok: false, errors };
  const office = statusOffice(env.assignments[fromId][date])!;
  const proposal: SwapProposal = {
    id: newId('s'),
    date,
    fromId,
    toId,
    office,
    status: 'OCZEKUJE',
    createdAt: now,
    history: [{ at: now, status: 'OCZEKUJE', by: fromId }],
  };
  return {
    ok: true,
    proposal,
    state: {
      swaps: [...env.swaps, proposal],
      notices: [...notices, notice(toId, `${codeOf(env.ctx, fromId)} proponuje Ci zamianę: ${longPL(date)} przejmujesz jego dzień w biurze ${office}, a on pracuje zdalnie.`, now)],
      assignments: env.assignments,
    },
  };
}

function update(swaps: SwapProposal[], id: string, status: SwapStatus, by: string, at: string, note?: string) {
  return swaps.map((s) => (s.id === id ? { ...s, status, history: [...s.history, { at, status, by, note }] } : s));
}

function apply(a: Assignments, s: SwapProposal): Assignments {
  const out = cloneAssignments(a);
  out[s.fromId][s.date] = 'ZDALNIE';
  (out[s.toId] ??= {})[s.date] = officeStatus(s.office);
  return out;
}

/** Ponowna walidacja przed akceptacją: stan grafiku mógł się zmienić. */
function recheck(env: SwapEnv, s: SwapProposal): string[] {
  const errs = checkSwap(env, s.fromId, s.toId, s.date, s.id);
  if (!errs.length && statusOffice(env.assignments[s.fromId]?.[s.date]) !== s.office)
    errs.push(`${codeOf(env.ctx, s.fromId)} ma teraz w tym dniu inne biuro niż w propozycji.`);
  return errs;
}

/** Odpowiedź Y. */
export function respondSwap(env: SwapEnv, notices: Notice[], id: string, accept: boolean, now: string): SwapResult {
  const s = env.swaps.find((x) => x.id === id);
  if (!s || s.status !== 'OCZEKUJE') return { ok: false, errors: ['Ta propozycja nie czeka już na odpowiedź.'] };
  const Y = codeOf(env.ctx, s.toId);
  if (!accept) {
    const swaps = update(env.swaps, id, 'ODRZUCONA', s.toId, now);
    return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: env.assignments, notices: [...notices, notice(s.fromId, `${Y} odrzucił propozycję zamiany na ${longPL(s.date)}.`, now)] } };
  }
  const errs = recheck(env, s);
  if (errs.length) {
    const note = `${MSG.swapChanged} ${errs.join(' ')}`;
    const swaps = update(env.swaps, id, 'KONFLIKT', 'SYSTEM', now, note);
    return { ok: false, errors: [note], state: { swaps, notices: [...notices, notice(s.fromId, note, now)], assignments: env.assignments } };
  }
  if (env.ctx.rules.swapNeedsAdminApproval) {
    const swaps = update(env.swaps, id, 'CZEKA_NA_ADMINA', s.toId, now);
    return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: env.assignments, notices: [...notices, notice(s.fromId, `${Y} zaakceptował zamianę na ${longPL(s.date)}. Czeka na zatwierdzenie administratora.`, now)] } };
  }
  const swaps = update(env.swaps, id, 'ZREALIZOWANA', s.toId, now);
  return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: apply(env.assignments, s), notices: [...notices, notice(s.fromId, `${Y} zaakceptował zamianę: ${longPL(s.date)} pracujesz zdalnie, ${Y} w biurze ${s.office}.`, now)] } };
}

/** Decyzja administratora (P7 = TAK). */
export function adminDecideSwap(env: SwapEnv, notices: Notice[], id: string, approve: boolean, now: string): SwapResult {
  const s = env.swaps.find((x) => x.id === id);
  if (!s || s.status !== 'CZEKA_NA_ADMINA') return { ok: false, errors: ['Ta propozycja nie czeka na zatwierdzenie.'] };
  const both = (t: string) => [notice(s.fromId, t, now), notice(s.toId, t, now)];
  if (!approve) {
    const swaps = update(env.swaps, id, 'ODRZUCONA_PRZEZ_ADMINA', 'ADMIN', now);
    return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: env.assignments, notices: [...notices, ...both(`Administrator nie zatwierdził zamiany na ${longPL(s.date)}.`)] } };
  }
  const errs = recheck(env, s);
  if (errs.length) {
    const note = `${MSG.swapChanged} ${errs.join(' ')}`;
    const swaps = update(env.swaps, id, 'KONFLIKT', 'SYSTEM', now, note);
    return { ok: false, errors: [note], state: { swaps, notices: [...notices, ...both(note)], assignments: env.assignments } };
  }
  const swaps = update(env.swaps, id, 'ZREALIZOWANA', 'ADMIN', now);
  return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: apply(env.assignments, s), notices: [...notices, ...both(`Administrator zatwierdził zamianę na ${longPL(s.date)}.`)] } };
}

/** X wycofuje propozycję przed akceptacją. */
export function withdrawSwap(env: SwapEnv, notices: Notice[], id: string, now: string): SwapResult {
  const s = env.swaps.find((x) => x.id === id);
  if (!s || !isPending(s)) return { ok: false, errors: ['Tej propozycji nie można już wycofać.'] };
  const swaps = update(env.swaps, id, 'WYCOFANA', s.fromId, now);
  return { ok: true, proposal: swaps.find((x) => x.id === id)!, state: { swaps, assignments: env.assignments, notices: [...notices, notice(s.toId, `${codeOf(env.ctx, s.fromId)} wycofał propozycję zamiany na ${longPL(s.date)}.`, now)] } };
}

/** Propozycje dotyczące dni minionych wygasają. */
export function expireSwaps(swaps: SwapProposal[], today: ISODate, now: string): SwapProposal[] {
  return swaps.map((s) => (isPending(s) && s.date < today ? { ...s, status: 'WYGASLA' as const, history: [...s.history, { at: now, status: 'WYGASLA' as const, by: 'SYSTEM' }] } : s));
}

/** Nieobecność w dniu oczekującej zamiany → anulowanie z informacją dla obu stron. */
export function cancelSwapsForAbsences(ctx: PlanContext, swaps: SwapProposal[], notices: Notice[], now: string): { swaps: SwapProposal[]; notices: Notice[]; cancelled: SwapProposal[] } {
  const cancelled: SwapProposal[] = [];
  const newNotices = [...notices];
  const out = swaps.map((s) => {
    if (!isPending(s)) return s;
    const who = [s.fromId, s.toId].find((e) => ctx.isAbsent(e, s.date));
    if (!who) return s;
    const text = MSG.swapCancelledAbsence(codeOf(ctx, who), shortPL(s.date));
    newNotices.push(notice(s.fromId, text, now), notice(s.toId, text, now));
    const c = { ...s, status: 'ANULOWANA' as const, history: [...s.history, { at: now, status: 'ANULOWANA' as const, by: 'SYSTEM', note: text }] };
    cancelled.push(c);
    return c;
  });
  return { swaps: out, notices: newNotices, cancelled };
}
