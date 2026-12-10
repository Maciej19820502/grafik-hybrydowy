import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyzeFeasibility } from '../../src/domain/feasibility';
import { generateSchedule } from '../../src/domain/generator';
import { validateSchedule } from '../../src/domain/validator';
import { statusOffice, type Assignments } from '../../src/domain/types';
import { absence, ctxOf, CODES, DEMO_ABSENCES } from './fixtures';

const officeCount = (a: Assignments, date: string, st: string) => Object.values(a).filter((m) => m[date] === st).length;

describe('Przypadek 2: parametry domyślne, bez nieobecności', () => {
  const ctx = ctxOf();
  const g = generateSchedule(ctx, 1);

  it('wykonalny, walidator 0 naruszeń', () => {
    expect(g.feasible).toBe(true);
    expect(validateSchedule(ctx, g.assignments)).toEqual([]);
  });

  it('T2–T4: każdy dokładnie 3 dni; dziennie 9 osób; T1: każdy 2 dni', () => {
    for (const w of ctx.weeks) {
      for (const e of ctx.active) {
        const n = w.workDays.filter((d) => statusOffice(g.assignments[e.id][d])).length;
        expect(n).toBe(w.isFull ? 3 : 2);
      }
      for (const d of w.workDays) {
        const total = officeCount(g.assignments, d, 'BIURO_A') + officeCount(g.assignments, d, 'BIURO_B');
        if (w.isFull) expect(total).toBe(9);
        else expect([7, 8]).toContain(total);
      }
    }
  });

  it('obsada każdego biura 3–6, różnica A–B ≤ 1 (S2)', () => {
    for (const d of ctx.workDays) {
      const a = officeCount(g.assignments, d, 'BIURO_A');
      const b = officeCount(g.assignments, d, 'BIURO_B');
      expect(a).toBeGreaterThanOrEqual(3);
      expect(b).toBeGreaterThanOrEqual(3);
      expect(a).toBeLessThanOrEqual(6);
      expect(b).toBeLessThanOrEqual(6);
      expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    }
  });

  it('S3: sprawiedliwość – każdy 11 dni w biurze w styczniu', () => {
    const totals = ctx.active.map((e) => Object.values(g.assignments[e.id]).filter((s) => statusOffice(s)).length);
    expect(new Set(totals)).toEqual(new Set([11]));
  });

  it('S4: większość dni w biurze „macierzystym” (≥ 80%)', () => {
    let home = 0, all = 0;
    const sorted = [...ctx.active].sort((x, y) => x.code.localeCompare(y.code));
    sorted.forEach((e, i) => {
      for (const s of Object.values(g.assignments[e.id])) {
        const o = statusOffice(s);
        if (!o) continue;
        all++;
        if (o === (i % 2 === 0 ? 'A' : 'B')) home++;
      }
    });
    expect(home / all).toBeGreaterThanOrEqual(0.8);
  });

  it('S5: rotacja – co najmniej 1/3 osób ma w T2–T4 różne kombinacje dni', () => {
    const varied = ctx.active.filter((e) => {
      const combos = ctx.weeks.filter((w) => w.isFull).map((w) => w.workDays.map((d) => (statusOffice(g.assignments[e.id][d]) ? 1 : 0)).join(''));
      return new Set(combos).size > 1;
    });
    expect(varied.length).toBeGreaterThanOrEqual(5);
  });
});

describe('Przypadek 12: determinizm', () => {
  it('te same dane → identyczny grafik; inne ziarno → inny, poprawny', () => {
    const ctx = ctxOf({ absences: DEMO_ABSENCES() });
    const a = generateSchedule(ctx, 1).assignments;
    const b = generateSchedule(ctxOf({ absences: DEMO_ABSENCES() }), 1).assignments;
    expect(b).toEqual(a);
    const c = generateSchedule(ctx, 2);
    expect(c.assignments).not.toEqual(a);
    expect(c.feasible).toBe(true);
    expect(validateSchedule(ctx, c.assignments)).toEqual([]);
  });
});

describe('Przypadek 13: przypięcia', () => {
  it('przypięta komórka nie zmienia się po przeliczeniu (różne ziarna)', () => {
    const pins = { eA: { '2027-01-12': 'BIURO_B' as const, '2027-01-13': 'ZDALNIE' as const }, eB: { '2027-01-04': 'BIURO_A' as const } };
    const ctx = ctxOf({ pins });
    for (const seed of [1, 2, 3, 4, 5]) {
      const g = generateSchedule(ctx, seed);
      expect(g.feasible).toBe(true);
      expect(g.assignments.eA['2027-01-12']).toBe('BIURO_B');
      expect(g.assignments.eA['2027-01-13']).toBe('ZDALNIE');
      expect(g.assignments.eB['2027-01-04']).toBe('BIURO_A');
      expect(validateSchedule(ctx, g.assignments)).toEqual([]);
    }
  });

  it('przypięcie w dniu nieobecności jest raportowane jako konflikt', () => {
    const ctx = ctxOf({ pins: { eC: { '2027-01-12': 'BIURO_A' } }, absences: [absence('C', '2027-01-12')] });
    const r = analyzeFeasibility(ctx);
    expect(r.feasible).toBe(false);
    expect(r.problems.some((p) => p.includes('Przypięta komórka C, 12.01'))).toBe(true);
  });
});

describe('Właściwość: 200 losowych zestawów nieobecności', () => {
  const workDays = ctxOf().workDays;
  const absArb = fc.array(
    fc.record({
      code: fc.constantFrom(...CODES),
      start: fc.integer({ min: 0, max: workDays.length - 1 }),
      len: fc.integer({ min: 1, max: 6 }),
    }),
    { maxLength: 25 },
  );
  const p2Arb = fc.constantFrom<number | null>(null, 4, 5, 6);
  const ruleArb = fc.constantFrom('PROPORTIONAL', 'PROPORTIONAL_DOWN', 'RIGID') as fc.Arbitrary<'PROPORTIONAL' | 'PROPORTIONAL_DOWN' | 'RIGID'>;

  it('wykonalny ⇒ walidator 0 naruszeń; niewykonalny ⇒ niedobór wykazany w analizie', () => {
    fc.assert(
      fc.property(absArb, p2Arb, ruleArb, (raw, p2, rule) => {
        const absences = raw.map((r) => absence(r.code, workDays[r.start], workDays[Math.min(workDays.length - 1, r.start + r.len - 1)]));
        const ctx = ctxOf({ absences, rules: { maxStaff: { A: p2, B: p2 }, partialWeekRule: rule } });
        const rep = analyzeFeasibility(ctx);
        const v = validateSchedule(ctx, rep.best.assignments);
        if (rep.feasible) {
          expect(v).toEqual([]);
        } else {
          expect(rep.problems.length).toBeGreaterThan(0);
          expect(v.length).toBeGreaterThan(0); // „najlepszy możliwy” rzeczywiście łamie reguły
        }
        // H3 nigdy nie jest łamane, a P2 nigdy przekraczane – także w trybie „najlepszy możliwy”
        expect(v.filter((x) => x.rule === 'H3' || x.message.includes('pojemność'))).toEqual([]);
      }),
      { numRuns: 200, seed: 20270101 },
    );
  });
});
