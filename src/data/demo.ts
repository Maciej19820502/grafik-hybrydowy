import type { Absence } from '../domain/types';
import { initialState, type AppState } from './state';

export const DEMO_ABSENCES: Absence[] = [
  { id: 'demo-1', employeeId: 'eC', from: '2027-01-11', to: '2027-01-15', kind: 'URLOP_WYPOCZYNKOWY', comment: 'Dane demonstracyjne' },
  { id: 'demo-2', employeeId: 'eH', from: '2027-01-20', to: '2027-01-22', kind: 'URLOP_WYPOCZYNKOWY', comment: 'Dane demonstracyjne' },
  { id: 'demo-3', employeeId: 'eM', from: '2027-01-07', to: '2027-01-07', kind: 'DELEGACJA', comment: 'Dane demonstracyjne' },
  { id: 'demo-4', employeeId: 'eK', from: '2027-01-25', to: '2027-01-29', kind: 'URLOP_WYPOCZYNKOWY', comment: 'Dane demonstracyjne' },
];

/** Dane demo: 15 pracowników A–O, styczeń 2027, cztery nieobecności, bez grafiku (generuje użytkownik). */
export function demoState(keepRules?: AppState['rules']): AppState {
  const s = initialState();
  s.absences = structuredClone(DEMO_ABSENCES);
  if (keepRules) s.rules = keepRules;
  return s;
}
