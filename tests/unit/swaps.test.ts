import { describe, expect, it } from 'vitest';
import { generateSchedule } from '../../src/domain/generator';
import { cloneAssignments } from '../../src/domain/schedule';
import { adminDecideSwap, cancelSwapsForAbsences, expireSwaps, proposeSwap, respondSwap, swapCandidates, withdrawSwap, type SwapEnv } from '../../src/domain/swaps';
import { validateSchedule } from '../../src/domain/validator';
import { statusOffice, type Assignments } from '../../src/domain/types';
import { absence, ctxOf } from './fixtures';

const NOW = '2026-12-10T10:00:00.000Z';
const TODAY = '2026-12-10';
const week2 = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
const officeDays = (a: Assignments, e: string) => week2.filter((d) => statusOffice(a[e][d])).length;
const staffing = (a: Assignments, d: string) => ['BIURO_A', 'BIURO_B'].map((st) => Object.values(a).filter((m) => m[d] === st).length);

function setup(rules = {}) {
  const ctx = ctxOf({ rules });
  const a = cloneAssignments(generateSchedule(ctx, 1).assignments);
  // X = A dostaje dodatkowy (4.) dzień w biurze w T2
  const extra = week2.find((d) => a.eA[d] === 'ZDALNIE')!;
  a.eA[extra] = 'BIURO_A';
  const env: SwapEnv = { ctx, assignments: a, today: TODAY, swaps: [] };
  return { ctx, a, env, extra };
}

describe('Przypadek 8: zamiana dozwolona', () => {
  it('X (4 dni) oddaje dzień Y → X 3, Y +1, obsada bez zmian', () => {
    const { a, env, extra } = setup();
    expect(officeDays(a, 'eA')).toBe(4);
    const y = swapCandidates(env, 'eA', extra).find((c) => c.allowed)!;
    const yBefore = officeDays(a, y.employeeId);
    const before = staffing(a, extra);
    const p = proposeSwap(env, [], 'eA', y.employeeId, extra, NOW);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.state.notices[0].employeeId).toBe(y.employeeId);
    const r = respondSwap({ ...env, swaps: p.state.swaps }, p.state.notices, p.proposal.id, true, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.proposal.status).toBe('ZREALIZOWANA');
    expect(officeDays(r.state.assignments, 'eA')).toBe(3);
    expect(officeDays(r.state.assignments, y.employeeId)).toBe(yBefore + 1);
    expect(staffing(r.state.assignments, extra)).toEqual(before);
    expect(r.state.assignments[y.employeeId][extra]).toBe('BIURO_A');
  });

  it('P7 = TAK: po akceptacji Y czeka na administratora, potem zmiana w grafiku', () => {
    const { env, extra } = setup({ swapNeedsAdminApproval: true });
    const y = swapCandidates(env, 'eA', extra).find((c) => c.allowed)!;
    const p = proposeSwap(env, [], 'eA', y.employeeId, extra, NOW);
    if (!p.ok) throw new Error();
    const r = respondSwap({ ...env, swaps: p.state.swaps }, [], p.proposal.id, true, NOW);
    if (!r.ok) throw new Error();
    expect(r.proposal.status).toBe('CZEKA_NA_ADMINA');
    expect(r.state.assignments.eA[extra]).toBe('BIURO_A');
    const ad = adminDecideSwap({ ...env, swaps: r.state.swaps }, [], p.proposal.id, true, NOW);
    if (!ad.ok) throw new Error();
    expect(ad.proposal.status).toBe('ZREALIZOWANA');
    expect(ad.state.assignments.eA[extra]).toBe('ZDALNIE');
    expect(ad.proposal.history.map((h) => h.status)).toEqual(['OCZEKUJE', 'CZEKA_NA_ADMINA', 'ZREALIZOWANA']);
  });
});

describe('Przypadek 9: zamiana zablokowana (X ma dokładnie minimum, P6 = NIE)', () => {
  it('komunikat z liczbami', () => {
    const { a, env } = setup();
    const day = week2.find((d) => statusOffice(a.eB[d]))!;
    expect(officeDays(a, 'eB')).toBe(3);
    const y = swapCandidates(env, 'eB', day).find((c) => c.allowed)!;
    const p = proposeSwap(env, [], 'eB', y.employeeId, day, NOW);
    expect(p.ok).toBe(false);
    if (p.ok) return;
    expect(p.errors).toContain('Po zamianie miałbyś 2 dni w biurze w tygodniu 11.01–15.01, a wymagane są 3.');
  });

  it('P6 = TAK: ta sama zamiana jest dozwolona', () => {
    const { a, env } = setup({ allowSwapBelowMin: true });
    const day = week2.find((d) => statusOffice(a.eB[d]))!;
    const y = swapCandidates(env, 'eB', day).find((c) => c.allowed)!;
    expect(proposeSwap(env, [], 'eB', y.employeeId, day, NOW).ok).toBe(true);
  });
});

describe('Przypadek 10: zamiana z osobą nieobecną lub już w biurze', () => {
  it('niedozwolona, z powodem', () => {
    const ctx = ctxOf({ absences: [absence('O', '2027-01-12')] });
    const a = cloneAssignments(generateSchedule(ctx, 1).assignments);
    if (!statusOffice(a.eA['2027-01-12'])) {
      const other = week2.find((d) => d !== '2027-01-12' && statusOffice(a.eA[d]))!;
      a.eA['2027-01-12'] = 'BIURO_A';
      a.eA[other] = 'ZDALNIE';
    }
    const env: SwapEnv = { ctx, assignments: a, today: TODAY, swaps: [] };
    const c = swapCandidates(env, 'eA', '2027-01-12');
    expect(c.find((x) => x.employeeId === 'eO')).toMatchObject({ allowed: false, reason: 'jest nieobecny w tym dniu' });
    const inOffice = c.find((x) => statusOffice(a[x.employeeId]?.['2027-01-12']))!;
    expect(inOffice).toMatchObject({ allowed: false, reason: 'ma tego dnia już biuro' });
    const p = proposeSwap(env, [], 'eA', 'eO', '2027-01-12', NOW);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.errors.join(' ')).toContain('O jest nieobecny w tym dniu.');
  });
});

describe('Przypadek 11: nieobecność w dniu oczekującej zamiany', () => {
  it('propozycja anulowana, informacja dla obu stron', () => {
    const { env, extra } = setup();
    const y = swapCandidates(env, 'eA', extra).find((c) => c.allowed)!;
    const p = proposeSwap(env, [], 'eA', y.employeeId, extra, NOW);
    if (!p.ok) throw new Error();
    const yCode = env.ctx.employees.find((e) => e.id === y.employeeId)!.code;
    const ctx2 = ctxOf({ absences: [absence(yCode, extra)] });
    const r = cancelSwapsForAbsences(ctx2, p.state.swaps, [], NOW);
    expect(r.cancelled).toHaveLength(1);
    expect(r.swaps[0].status).toBe('ANULOWANA');
    expect(r.notices.map((n) => n.employeeId).sort()).toEqual(['eA', y.employeeId].sort());
    expect(r.notices[0].text).toContain('anulowana');
  });
});

describe('Pozostałe reguły przepływu', () => {
  it('wycofanie, wygasanie, konflikt przy zmianie grafiku, dni minione', () => {
    const { env, extra, a } = setup();
    const y = swapCandidates(env, 'eA', extra).find((c) => c.allowed)!;
    const p = proposeSwap(env, [], 'eA', y.employeeId, extra, NOW);
    if (!p.ok) throw new Error();
    // duplikat
    const dup = proposeSwap({ ...env, swaps: p.state.swaps }, [], 'eA', y.employeeId, extra, NOW);
    expect(dup.ok).toBe(false);
    // wycofanie
    const w = withdrawSwap({ ...env, swaps: p.state.swaps }, [], p.proposal.id, NOW);
    expect(w.ok && w.proposal.status).toBe('WYCOFANA');
    // wygasanie
    expect(expireSwaps(p.state.swaps, '2027-02-01', NOW)[0].status).toBe('WYGASLA');
    // konflikt: Y dostał biuro tego dnia w międzyczasie
    const changed = cloneAssignments(a);
    changed[y.employeeId][extra] = 'BIURO_B';
    const r = respondSwap({ ...env, assignments: changed, swaps: p.state.swaps }, [], p.proposal.id, true, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.state?.swaps[0].status).toBe('KONFLIKT');
      expect(r.errors[0]).toContain('Grafik zmienił się');
    }
    // dzień miniony
    const past = proposeSwap({ ...env, today: '2027-01-20' }, [], 'eA', y.employeeId, extra, NOW);
    expect(past.ok).toBe(false);
    // walidator po zamianie
    const r2 = respondSwap({ ...env, swaps: p.state.swaps }, [], p.proposal.id, true, NOW);
    if (r2.ok) expect(validateSchedule(env.ctx, r2.state.assignments)).toEqual([]);
  });
});
