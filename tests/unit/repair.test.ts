import { describe, expect, it } from 'vitest';
import { checkAbsence } from '../../src/domain/absences';
import { generateSchedule } from '../../src/domain/generator';
import { proposeRepair } from '../../src/domain/repair';
import { validateSchedule } from '../../src/domain/validator';
import { statusOffice, type Assignments } from '../../src/domain/types';
import { absence, ctxOf, employees } from './fixtures';

const officeCount = (a: Assignments, d: string, st: string) => Object.values(a).filter((m) => m[d] === st).length;

describe('Przypadek 5: urlop C 11–15.01', () => {
  it('C ma w T2 wymagane 0; obsada ≥ 3 w każdym biurze; 0 naruszeń', () => {
    const base = ctxOf();
    const g = generateSchedule(base, 1);
    const withAbs = ctxOf({ absences: [absence('C', '2027-01-11', '2027-01-15')] });
    expect(withAbs.required('eC', withAbs.weeks[1])).toBe(0);
    const p = proposeRepair(base, withAbs, g.assignments);
    expect(p.feasible).toBe(true);
    expect(p.affectedWeeks).toEqual(['2027-01-11']);
    expect(validateSchedule(withAbs, p.assignments)).toEqual([]);
    for (const d of withAbs.weeks[1].workDays) {
      expect(officeCount(p.assignments, d, 'BIURO_A')).toBeGreaterThanOrEqual(3);
      expect(officeCount(p.assignments, d, 'BIURO_B')).toBeGreaterThanOrEqual(3);
    }
    expect(p.changes.filter((c) => c.kind === 'NIEOBECNOSC')).toHaveLength(5);
    // inne tygodnie bez zmian
    expect(p.changes.every((c) => c.date >= '2027-01-11' && c.date <= '2027-01-15')).toBe(true);
  });
});

describe('Przypadek 6: jednodniowa nieobecność, obsada spadłaby do 2', () => {
  it('naprawa proponuje dokładnie jedną osobę z pracy zdalnej; inne tygodnie bez zmian', () => {
    // 10 osób × 3 dni = 30 = 5 dni × (3 + 3): w pełnym tygodniu każde biuro ma dokładnie 3 osoby
    const emps = employees(10);
    const base = ctxOf({ employees: emps });
    const g = generateSchedule(base, 1);
    expect(g.feasible).toBe(true);
    const day = '2027-01-12';
    expect(officeCount(g.assignments, day, 'BIURO_A')).toBe(3);
    const victim = emps.find((e) => g.assignments[e.id][day] === 'BIURO_A')!;
    const after = ctxOf({ employees: emps, absences: [absence(victim.code, day)] });
    const p = proposeRepair(base, after, g.assignments);
    expect(p.feasible).toBe(true);
    const repairs = p.changes.filter((c) => c.kind === 'NAPRAWA');
    expect(repairs).toHaveLength(1);
    expect(repairs[0]).toMatchObject({ date: day, from: 'ZDALNIE', to: 'BIURO_A' });
    expect(p.changes.every((c) => c.date === day)).toBe(true);
    expect(validateSchedule(after, p.assignments)).toEqual([]);
  });

  it('ryzyko (3): jednodniowa nieobecność w grafiku domyślnym zmienia ≤ 3 komórki, tylko w tym tygodniu', () => {
    const base = ctxOf();
    const g = generateSchedule(base, 1);
    for (const day of ['2027-01-05', '2027-01-13', '2027-01-21', '2027-01-29']) {
      for (const e of base.active.filter((x) => statusOffice(g.assignments[x.id][day])).slice(0, 4)) {
        const after = ctxOf({ absences: [absence(e.code, day)] });
        const p = proposeRepair(base, after, g.assignments);
        const repairs = p.changes.filter((c) => c.kind === 'NAPRAWA');
        expect(repairs.length).toBeLessThanOrEqual(3);
        const w = base.weekOf.get(day)!;
        expect(p.changes.every((c) => w.workDays.includes(c.date))).toBe(true);
        expect(validateSchedule(after, p.assignments)).toEqual([]);
      }
    }
  });

  it('usunięcie nieobecności: pracownik wraca, brakujące dni w biurze są uzupełniane', () => {
    const withAbs = ctxOf({ absences: [absence('C', '2027-01-11', '2027-01-15')] });
    const g = generateSchedule(withAbs, 1);
    const without = ctxOf();
    const p = proposeRepair(withAbs, without, g.assignments);
    expect(p.feasible).toBe(true);
    expect(p.changes.filter((c) => c.kind === 'POWROT')).toHaveLength(5);
    expect(validateSchedule(without, p.assignments)).toEqual([]);
  });

  it('naprawa niemożliwa → feasible=false i raport z modułu D', () => {
    const base = ctxOf();
    const g = generateSchedule(base, 1);
    const after = ctxOf({ absences: 'ABCDEFGHIJ'.split('').map((c) => absence(c, '2027-01-13')) });
    const p = proposeRepair(base, after, g.assignments);
    expect(p.feasible).toBe(false);
    expect(p.problems).toContain('W dniu 13.01 dostępnych jest 5 osób, a potrzeba co najmniej 6 (minimalna obsada obu biur).');
  });
});

describe('Formularz nieobecności – walidacja', () => {
  const ctx = ctxOf();
  it('zakres odwrócony, poza miesiącem, nakładanie, brak dni roboczych', () => {
    expect(checkAbsence(ctx, { employeeId: 'eA', from: '2027-01-15', to: '2027-01-11' }, []).errors[0]).toMatch(/wcześniejsza/);
    expect(checkAbsence(ctx, { employeeId: 'eA', from: '2027-02-02', to: '2027-02-03' }, []).errors[0]).toMatch(/poza planowanym miesiącem/);
    expect(checkAbsence(ctx, { employeeId: 'eA', from: '2027-01-12', to: '2027-01-13' }, [absence('A', '2027-01-13', '2027-01-20')]).errors[0]).toMatch(/nakłada się/);
    const we = checkAbsence(ctx, { employeeId: 'eA', from: '2027-01-09', to: '2027-01-10' }, []);
    expect(we.errors).toEqual([]);
    expect(we.warnings[0]).toMatch(/nie ma dni roboczych/);
    expect(checkAbsence(ctx, { employeeId: 'eA', from: '2027-01-05', to: '2027-01-11' }, []).workDays).toEqual(['2027-01-05', '2027-01-07', '2027-01-08', '2027-01-11']);
    expect(checkAbsence(ctx, { employeeId: 'eA', from: '2027-1-5', to: '2027-01-11' }, []).errors[0]).toMatch(/poprawne daty/);
  });
});
