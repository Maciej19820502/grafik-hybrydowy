import { describe, expect, it } from 'vitest';
import { analyzeFeasibility, suggestFixes } from '../../src/domain/feasibility';
import { validateSchedule } from '../../src/domain/validator';
import { absence, ctxOf, DEMO_ABSENCES, input } from './fixtures';

describe('Analiza wykonalności – zgodność z BILANS_STYCZEN_2027.md', () => {
  it('parametry domyślne: 30/45/45/45 wymaganych, miejsca 60/75/75/75, wykonalny', () => {
    const r = analyzeFeasibility(ctxOf());
    expect(r.weeks.map((w) => w.required)).toEqual([30, 45, 45, 45]);
    expect(r.weeks.map((w) => w.places)).toEqual([60, 75, 75, 75]);
    expect(r.weeks.map((w) => w.minCoverage)).toEqual([24, 30, 30, 30]);
    expect(r.totalRequired).toBe(165);
    expect(r.aggregateOk).toBe(true);
    expect(r.feasible).toBe(true);
    expect(r.problems).toEqual([]);
  });

  it('Przypadek 3: „dokładnie 3” → 24/30 w T1 (niedobór 6) i 30/45 w pełnym tygodniu (niedobór 15)', () => {
    const r = analyzeFeasibility(ctxOf({ rules: { maxStaff: { A: 3, B: 3 } } }));
    expect(r.feasible).toBe(false);
    expect(r.weeks.map((w) => [w.required, w.places, w.deficit])).toEqual([
      [30, 24, 6],
      [45, 30, 15],
      [45, 30, 15],
      [45, 30, 15],
    ]);
    expect(r.totalDeficit).toBe(51);
    expect(r.problems[0]).toBe('Tydzień 4.01–8.01: potrzeba 30 dni w biurze, a dostępnych jest tylko 24 miejsca. Brakuje 6.');
    expect(r.problems[1]).toContain('potrzeba 45 dni w biurze, a dostępnych jest tylko 30 miejsc. Brakuje 15.');
    // „najlepszy możliwy” grafik ma naruszenia H2, ale nie przekracza pojemności
    const v = validateSchedule(ctxOf({ rules: { maxStaff: { A: 3, B: 3 } } }), r.best.assignments);
    expect(v.some((x) => x.rule === 'H2')).toBe(true);
    expect(v.some((x) => x.rule === 'H1')).toBe(false);
  });

  it('Przypadek 3: propozycje naprawy – pojemność 5 (50 miejsc na 45)', () => {
    const s = suggestFixes(input({ rules: { maxStaff: { A: 3, B: 3 } } }));
    expect(s.length).toBeGreaterThanOrEqual(2);
    expect(s[0].text).toBe('Zwiększ pojemność każdego biura do 5 os. W pełnym tygodniu będzie wtedy 50 miejsc na 45 potrzebnych.');
    expect(s[0].patch).toEqual({ maxStaff: { A: 5, B: 5 } });
    // każda propozycja naprawdę daje wykonalny grafik
    for (const sug of s) {
      const inp = input({ rules: { maxStaff: { A: 3, B: 3 }, ...sug.patch } });
      expect(analyzeFeasibility(ctxOf(inp)).feasible).toBe(true);
    }
  });

  it('Przypadek 4: sztywny P4, T1 = 45 wymaganych; P2=6 → 48 miejsc (OK), P2=5 → 40 (niedobór 5)', () => {
    const r6 = analyzeFeasibility(ctxOf({ rules: { partialWeekRule: 'RIGID', maxStaff: { A: 6, B: 6 } } }));
    expect([r6.weeks[0].required, r6.weeks[0].places]).toEqual([45, 48]);
    expect(r6.feasible).toBe(true);
    expect(validateSchedule(ctxOf({ rules: { partialWeekRule: 'RIGID', maxStaff: { A: 6, B: 6 } } }), r6.best.assignments)).toEqual([]);
    const r5 = analyzeFeasibility(ctxOf({ rules: { partialWeekRule: 'RIGID', maxStaff: { A: 5, B: 5 } } }));
    expect([r5.weeks[0].required, r5.weeks[0].places, r5.weeks[0].deficit]).toEqual([45, 40, 5]);
    expect(r5.feasible).toBe(false);
    expect(r5.problems[0]).toBe('Tydzień 4.01–8.01: potrzeba 45 dni w biurze, a dostępnych jest tylko 40 miejsc. Brakuje 5.');
  });

  it('Przypadek 7: dzień z 5 dostępnymi osobami → raport „dostępnych 5 osób, potrzeba co najmniej 6”', () => {
    const abs = 'ABCDEFGHIJ'.split('').map((c) => absence(c, '2027-01-13'));
    const r = analyzeFeasibility(ctxOf({ absences: abs }));
    expect(r.feasible).toBe(false);
    expect(r.problems).toContain('W dniu 13.01 dostępnych jest 5 osób, a potrzeba co najmniej 6 (minimalna obsada obu biur).');
  });

  it('dane demo: 30/42/43/42 wymaganych, wykonalne', () => {
    const r = analyzeFeasibility(ctxOf({ absences: DEMO_ABSENCES() }));
    expect(r.weeks.map((w) => w.required)).toEqual([30, 42, 43, 42]);
    expect(r.feasible).toBe(true);
  });

  it('porównanie P2 = 3..6 (tabela z bilansu)', () => {
    const feas = [3, 4, 5, 6].map((k) => analyzeFeasibility(ctxOf({ rules: { maxStaff: { A: k, B: k } } })).feasible);
    expect(feas).toEqual([false, false, true, true]);
  });

  it('P5 = NIE przy obsadzie wymagającej nadwyżki → niewykonalny z wyjaśnieniem', () => {
    // 6 pracowników, minimum 1 dzień: 6 wymaganych na 30 potrzebnych do obsady
    const r = analyzeFeasibility(ctxOf({ employees: input().employees.slice(0, 6), rules: { minDaysFullWeek: 1, allowSurplus: false } }));
    expect(r.feasible).toBe(false);
    expect(r.problems.some((p) => p.includes('Nadwyżka jest wyłączona'))).toBe(true);
  });
});
