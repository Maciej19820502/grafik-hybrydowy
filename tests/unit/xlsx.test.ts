import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { demoState } from '../../src/data/demo';
import { buildContext } from '../../src/domain/context';
import { generateSchedule } from '../../src/domain/generator';
import { buildWorkbook } from '../../src/ui/exportXlsx';

describe('Przypadek 14 (część xlsx): skoroszyt z siatką i podsumowaniem', () => {
  it('zapis i odczyt .xlsx: arkusze, nagłówki, siatka, sumy', () => {
    const s = demoState();
    const ctx = buildContext({ ...s.plan, employees: s.employees, rules: s.rules, absences: s.absences, calendar: s.calendar, pins: s.pins });
    const a = generateSchedule(ctx, 1).assignments;
    s.schedule = { ...s.plan, assignments: a, seed: 1, generatedAt: '2026-12-10', bestEffort: false };
    const buf = XLSX.write(buildWorkbook(ctx, a, s), { type: 'buffer', bookType: 'xlsx' });
    const wb = XLSX.read(buf, { type: 'buffer' });
    expect(wb.SheetNames).toEqual(['Grafik', 'Podsumowanie', 'Parametry', 'Naruszenia']);
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets.Grafik, { header: 1 });
    expect(rows[0][0]).toBe('Pracownik');
    expect(rows[0][1]).toBe('1.01 pt');
    expect(rows[0].length).toBe(1 + 31 + 2);
    expect(rows.slice(1, 16).map((r) => r[0])).toEqual('ABCDEFGHIJKLMNO'.split(''));
    const rowC = rows[3];
    expect(rowC[1]).toBe('Ś'); // 1.01 święto
    expect(rowC[11]).toBe('U/N'); // 11.01 urlop C
    expect(rowC[32]).toBe(8); // dni w biurze C w miesiącu
    const sumA = rows.find((r) => r[0] === 'Biuro A')!;
    expect(Number(sumA[4])).toBeGreaterThanOrEqual(3); // 4.01
    const summary = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets.Podsumowanie, { header: 1 });
    expect(summary.find((r) => r[0] === 'Naruszenia reguł')?.[1]).toBe(0);
    expect(summary.find((r) => r[0] === 'Wymagane dni w biurze łącznie')?.[1]).toBe(157);
  });
});
