import type { PartialWeekRule, Rules } from './types';

export const FULL_WEEK_DAYS = 5;

export const DEFAULT_RULES: Rules = {
  minStaff: { A: 3, B: 3 },
  maxStaff: { A: null, B: null }, // decyzja właściciela: bez limitu (DECYZJE.md D-01)
  minDaysFullWeek: 3,
  partialWeekRule: 'PROPORTIONAL',
  allowSurplus: true,
  allowSwapBelowMin: false,
  swapNeedsAdminApproval: false,
};

/**
 * P4: wymagana liczba dni w biurze w tygodniu, w którym pracownik ma D dni roboczych
 * (po odjęciu weekendów, świąt i jego nieobecności).
 * Arytmetyka całkowitoliczbowa – bez błędów zaokrągleń zmiennoprzecinkowych.
 */
export function requiredOfficeDays(P3: number, D: number, rule: PartialWeekRule): number {
  if (D <= 0 || P3 <= 0) return 0;
  const num = P3 * D; // wymagane = num / 5
  switch (rule) {
    case 'PROPORTIONAL': // min(P3, round(P3·D/5)), zaokrąglenie „połówki w górę”
      return Math.min(P3, Math.floor((2 * num + FULL_WEEK_DAYS) / (2 * FULL_WEEK_DAYS)));
    case 'PROPORTIONAL_DOWN':
      return Math.min(P3, Math.floor(num / FULL_WEEK_DAYS));
    case 'RIGID':
      return Math.min(P3, D);
  }
}

export const requiredFor = (rules: Rules, D: number) =>
  requiredOfficeDays(rules.minDaysFullWeek, D, rules.partialWeekRule);

/** Suma P2 obu biur (Infinity, gdy którekolwiek bez limitu). */
export const maxTotal = (r: Rules) =>
  r.maxStaff.A === null || r.maxStaff.B === null ? Infinity : r.maxStaff.A + r.maxStaff.B;
export const minTotal = (r: Rules) => r.minStaff.A + r.minStaff.B;
export const cap = (v: number | null) => (v === null ? Infinity : v);

/** Kontrola spójności parametrów; zwraca listę komunikatów (pusta = OK). */
export function checkRules(r: Rules): string[] {
  const errs: string[] = [];
  const isInt = (n: number) => Number.isInteger(n) && n >= 0;
  for (const o of ['A', 'B'] as const) {
    if (!isInt(r.minStaff[o])) errs.push(`Minimalna obsada biura ${o} musi być liczbą całkowitą ≥ 0.`);
    const mx = r.maxStaff[o];
    if (mx !== null && !isInt(mx)) errs.push(`Pojemność biura ${o} musi być liczbą całkowitą ≥ 0 albo „bez limitu”.`);
    if (mx !== null && isInt(mx) && mx < r.minStaff[o])
      errs.push(`Pojemność biura ${o} (${mx}) jest mniejsza niż minimalna obsada (${r.minStaff[o]}). Zwiększ pojemność albo zmniejsz minimum.`);
  }
  if (!isInt(r.minDaysFullWeek) || r.minDaysFullWeek > 5)
    errs.push('Minimum dni w biurze w pełnym tygodniu musi być liczbą od 0 do 5.');
  return errs;
}
