import { isValidISO } from '../domain/dates';
import { checkRules } from '../domain/rules';
import { initialState, SCHEMA_VERSION, type AppState } from './state';

export const IMPORT_ERR = {
  notJson: 'Plik nie jest poprawnym plikiem JSON (mógł zostać uszkodzony lub to inny plik). Wybierz plik kopii zapasowej zapisany przez tę aplikację.',
  notOurs: 'To nie jest kopia zapasowa „Grafiku pracy hybrydowej” (brak wymaganych pól). Wybierz właściwy plik.',
  newer: 'Plik pochodzi z nowszej wersji aplikacji. Użyj nowszej wersji aplikacji.',
  badField: (f: string) => `Kopia zapasowa ma błędne dane w polu „${f}”. Plik mógł zostać zmieniony ręcznie. Wybierz inną kopię.`,
};

export function exportState(s: AppState): string {
  return JSON.stringify({ app: 'grafik-hybrydowy', exportedAt: new Date().toISOString(), ...s }, null, 2);
}

export type ImportResult = { ok: true; state: AppState } | { ok: false; error: string };

/** Bezpieczny import: sprawdza strukturę, nie wpuszcza uszkodzonych danych. */
export function importState(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: IMPORT_ERR.notJson };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, error: IMPORT_ERR.notOurs };
  const r = raw as Record<string, unknown>;
  if (typeof r.schemaVersion !== 'number' || !Array.isArray(r.employees) || !r.rules || !r.plan) return { ok: false, error: IMPORT_ERR.notOurs };
  if (r.schemaVersion > SCHEMA_VERSION) return { ok: false, error: IMPORT_ERR.newer };
  const base = initialState();
  const s: AppState = { ...base, ...(r as Partial<AppState>) };
  delete (s as unknown as Record<string, unknown>).app;
  delete (s as unknown as Record<string, unknown>).exportedAt;
  const plan = s.plan as AppState['plan'];
  if (!Number.isInteger(plan?.year) || !Number.isInteger(plan?.month) || plan.month < 1 || plan.month > 12) return { ok: false, error: IMPORT_ERR.badField('plan') };
  if (!s.employees.every((e) => e && typeof e.id === 'string' && typeof e.code === 'string')) return { ok: false, error: IMPORT_ERR.badField('employees') };
  if (checkRules(s.rules).length) return { ok: false, error: IMPORT_ERR.badField('rules') };
  if (!Array.isArray(s.absences) || !s.absences.every((a) => isValidISO(a.from) && isValidISO(a.to) && typeof a.employeeId === 'string'))
    return { ok: false, error: IMPORT_ERR.badField('absences') };
  if (!Array.isArray(s.swaps) || !Array.isArray(s.notices)) return { ok: false, error: IMPORT_ERR.badField('swaps') };
  if (s.schedule !== null && (typeof s.schedule !== 'object' || typeof s.schedule.assignments !== 'object')) return { ok: false, error: IMPORT_ERR.badField('schedule') };
  s.schemaVersion = SCHEMA_VERSION;
  return { ok: true, state: s };
}
