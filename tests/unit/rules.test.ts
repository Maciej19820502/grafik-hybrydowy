import { describe, expect, it } from 'vitest';
import { checkRules, DEFAULT_RULES, requiredOfficeDays } from '../../src/domain/rules';

describe('P4: wymagane dni dla D = 0..5 (P3 = 3)', () => {
  const table = {
    PROPORTIONAL: [0, 1, 1, 2, 2, 3],
    PROPORTIONAL_DOWN: [0, 0, 1, 1, 2, 3],
    RIGID: [0, 1, 2, 3, 3, 3],
  } as const;
  for (const [rule, exp] of Object.entries(table))
    for (let D = 0; D <= 5; D++)
      it(`${rule}: D=${D} → ${exp[D]}`, () => expect(requiredOfficeDays(3, D, rule as keyof typeof table)).toBe(exp[D]));

  it('P3 = 5 i P3 = 1 (inne wartości)', () => {
    expect([0, 1, 2, 3, 4, 5].map((D) => requiredOfficeDays(5, D, 'PROPORTIONAL'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect([0, 1, 2, 3, 4, 5].map((D) => requiredOfficeDays(1, D, 'PROPORTIONAL'))).toEqual([0, 0, 0, 1, 1, 1]);
    expect([0, 1, 2, 3, 4, 5].map((D) => requiredOfficeDays(2, D, 'PROPORTIONAL'))).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('kontrola spójności parametrów', () => {
    expect(checkRules(DEFAULT_RULES)).toEqual([]);
    expect(checkRules({ ...DEFAULT_RULES, maxStaff: { A: 2, B: null } })[0]).toMatch(/mniejsza niż minimalna/);
  });
});
