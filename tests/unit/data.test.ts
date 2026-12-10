import { describe, expect, it } from 'vitest';
import { exportState, importState } from '../../src/data/importExport';
import { demoState } from '../../src/data/demo';
import { buildContext } from '../../src/domain/context';
import { generateSchedule } from '../../src/domain/generator';

describe('Przypadek 14 (część JSON): eksport + import odtwarza pełny stan', () => {
  it('round-trip', () => {
    const s = demoState();
    const ctx = buildContext({ ...s.plan, employees: s.employees, rules: s.rules, absences: s.absences, calendar: s.calendar, pins: s.pins });
    s.schedule = { ...s.plan, assignments: generateSchedule(ctx, 1).assignments, seed: 1, generatedAt: 'x', bestEffort: false };
    s.pins = { eA: { '2027-01-12': 'BIURO_B' } };
    const r = importState(exportState(s));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state).toEqual(s);
  });
  it('uszkodzony plik → komunikat po polsku', () => {
    const bad = importState('{"schemaVersion": 1, "employees": [');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toMatch(/nie jest poprawnym plikiem JSON/);
    const other = importState('{"foo": 1}');
    expect(!other.ok && other.error).toMatch(/To nie jest kopia zapasowa/);
    const badRules = importState(JSON.stringify({ ...demoState(), rules: { ...demoState().rules, maxStaff: { A: 1, B: null } } }));
    expect(!badRules.ok && badRules.error).toMatch(/rules/);
  });
});
