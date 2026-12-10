// Generator tabeli do docs/RAPORT_DECYZYJNY.md – uruchom: npm run decision-report
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { buildContext } from '../src/domain/context';
import { analyzeFeasibility } from '../src/domain/feasibility';
import { DEFAULT_RULES } from '../src/domain/rules';
import { computeKpis } from '../src/domain/stats';
import type { PartialWeekRule } from '../src/domain/types';
import { DEMO_ABSENCES, demoState } from '../src/data/demo';
import { P4_LABEL } from '../src/texts/pl';

it('raport decyzyjny', () => {
  const emps = demoState().employees;
  const out: string[] = [];
  for (const [title, absences] of [['bez nieobecności', []], ['z nieobecnościami demo (C, H, M, K)', DEMO_ABSENCES]] as const) {
    out.push(`\n### Styczeń 2027, 15 osób, ${title}\n`);
    out.push('| P2 (pojemność każdego biura) | P4 (tydzień niepełny) | Wykonalny? | Niedobór (dni) | Łącznie dni w biurze | Średnio w biurach dziennie | Średnio na biuro | Dni w biurze na osobę |');
    out.push('|---|---|---|---|---|---|---|---|');
    for (const p2 of [3, 4, 5, 6, null]) {
      for (const p4 of ['PROPORTIONAL', 'PROPORTIONAL_DOWN', 'RIGID'] as PartialWeekRule[]) {
        const ctx = buildContext({ year: 2027, month: 1, employees: emps, rules: { ...DEFAULT_RULES, maxStaff: { A: p2, B: p2 }, partialWeekRule: p4 }, absences: [...absences], calendar: { extraDaysOff: [] } });
        const r = analyzeFeasibility(ctx);
        const k = computeKpis(ctx, r.best.assignments);
        const per = [...new Set(k.perEmployee.map((x) => x.assigned))].sort((a, b) => a - b).join('–');
        const fmt = (n: number) => n.toFixed(1).replace('.', ',');
        const deficit = r.feasible ? 0 : Math.max(r.totalDeficit, k.totalRequired - k.totalAssigned);
        out.push(`| ${p2 ?? 'bez limitu'} | ${P4_LABEL[p4]} | ${r.feasible ? '**TAK**' : 'NIE'} | ${deficit} | ${r.feasible ? k.totalAssigned : `${k.totalAssigned} z ${k.totalRequired} wymaganych`} | ${fmt(k.avgInOffices)} | ${fmt(k.avgInOffices / 2)} | ${per} |`);
      }
    }
  }
  writeFileSync('docs/TABELA_WARIANTOW.md', out.join('\n') + '\n');
});
