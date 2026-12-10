import * as XLSX from 'xlsx';
import type { AppState } from '../data/state';
import type { PlanContext } from '../domain/context';
import { longPL, shortPL } from '../domain/dates';
import { cellStatus } from '../domain/schedule';
import { computeKpis } from '../domain/stats';
import { cap } from '../domain/rules';
import { statusOffice, type Assignments, type CellStatus } from '../domain/types';
import { validateSchedule } from '../domain/validator';
import { dowShort, monthName, P4_LABEL, STATUS_SHORT } from '../texts/pl';

/** Buduje skoroszyt: Grafik (siatka + sumy), Podsumowanie (per pracownik i tydzień), Parametry, Naruszenia. */
export function buildWorkbook(ctx: PlanContext, a: Assignments, state: AppState): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const short = (s: CellStatus) => (s === 'WEEKEND' ? '' : s === 'SWIETO' ? 'Ś' : STATUS_SHORT[s]);

  const header = ['Pracownik', ...ctx.days.map((d) => `${shortPL(d.date)} ${dowShort(d.dow)}`), 'Dni w biurze', 'Wymagane'];
  const rows: (string | number)[][] = [header];
  const kpis = computeKpis(ctx, a);
  for (const e of ctx.active) {
    const k = kpis.perEmployee.find((x) => x.employeeId === e.id)!;
    rows.push([e.code, ...ctx.days.map((d) => short(cellStatus(ctx, a, e.id, d.date))), k.assigned, k.required]);
  }
  rows.push([]);
  for (const [label, st] of [['Biuro A', 'BIURO_A'], ['Biuro B', 'BIURO_B'], ['Zdalnie', 'ZDALNIE'], ['Nieobecni', 'NIEOBECNOSC']] as const)
    rows.push([label, ...ctx.days.map((d) => (d.kind === 'WORK' ? ctx.active.filter((e) => cellStatus(ctx, a, e.id, d.date) === st).length : ''))]);
  rows.push([]);
  rows.push(['Legenda: A = biuro A, B = biuro B, Z = zdalnie, U/N = nieobecność, Ś = święto, puste = weekend']);
  for (const d of ctx.days.filter((x) => x.holidayName)) rows.push([`${longPL(d.date)}: ${d.holidayName}`]);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 11 }, ...ctx.days.map(() => ({ wch: 7 })), { wch: 12 }, { wch: 10 }];
  ws['!freeze'] = { xSplit: 1, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, 'Grafik');

  const sum: (string | number)[][] = [['Pracownik', ...ctx.weeks.flatMap((w) => [`${w.label} biuro`, `${w.label} wymagane`]), 'Miesiąc biuro', 'Miesiąc wymagane', 'Dni w biurze A', 'Dni w biurze B']];
  for (const k of kpis.perEmployee) {
    const days = Object.values(a[k.employeeId] ?? {});
    sum.push([k.code, ...k.perWeek.flatMap((w) => [w.assigned, w.required]), k.assigned, k.required, days.filter((s) => statusOffice(s) === 'A').length, days.filter((s) => statusOffice(s) === 'B').length]);
  }
  sum.push([]);
  sum.push(['Dni robocze w miesiącu', kpis.workDays]);
  sum.push(['Wymagane dni w biurze łącznie', kpis.totalRequired]);
  sum.push(['Przydzielone dni w biurze łącznie', kpis.totalAssigned]);
  sum.push(['Średnio w biurach dziennie', Number(kpis.avgInOffices.toFixed(2))]);
  sum.push(['Naruszenia reguł', kpis.violations]);
  const ws2 = XLSX.utils.aoa_to_sheet(sum);
  ws2['!cols'] = [{ wch: 30 }, ...sum[0].slice(1).map(() => ({ wch: 16 }))];
  XLSX.utils.book_append_sheet(wb, ws2, 'Podsumowanie');

  const r = state.rules;
  const lim = (v: number | null) => (cap(v) === Infinity ? 'bez limitu' : v!);
  const params = [
    ['Parametr', 'Biuro A', 'Biuro B'],
    ['P1 Minimalna obsada dziennie', r.minStaff.A, r.minStaff.B],
    ['P2 Maksymalna pojemność dziennie', lim(r.maxStaff.A), lim(r.maxStaff.B)],
    ['P3 Minimum dni w biurze (pełny tydzień)', r.minDaysFullWeek],
    ['P4 Reguła tygodnia niepełnego', P4_LABEL[r.partialWeekRule]],
    ['P5 Nadwyżka, gdy konieczna', r.allowSurplus ? 'TAK' : 'NIE'],
    ['P6 Zamiana poniżej minimum', r.allowSwapBelowMin ? 'TAK' : 'NIE'],
    ['P7 Zatwierdzanie zamian przez administratora', r.swapNeedsAdminApproval ? 'TAK' : 'NIE'],
    [],
    ['Miesiąc', `${monthName(state.plan.month)} ${state.plan.year}`],
    ['Wygenerowano', state.schedule?.generatedAt ?? ''],
    ['Wariant (ziarno)', state.schedule?.seed ?? ''],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(params), 'Parametry');

  const v = validateSchedule(ctx, a);
  const vs = [['Reguła', 'Opis'], ...v.map((x) => [x.rule, x.message])];
  if (!v.length) vs.push(['', 'Brak naruszeń. Grafik spełnia wszystkie reguły.']);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(vs), 'Naruszenia');
  return wb;
}

export function exportXlsx(ctx: PlanContext, a: Assignments, state: AppState) {
  const wb = buildWorkbook(ctx, a, state);
  XLSX.writeFile(wb, `grafik-${state.plan.year}-${String(state.plan.month).padStart(2, '0')}.xlsx`);
}
