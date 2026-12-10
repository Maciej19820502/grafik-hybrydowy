import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { goto, loadDemo, openFresh } from './helpers';

// Automatyczny audyt dostępności (WCAG 2.1 A/AA, w tym kontrast) głównych widoków.
test('audyt axe: brak naruszeń WCAG A/AA', async ({ page }) => {
  await openFresh(page);
  await loadDemo(page);
  await goto(page, 'Grafik miesiąca');
  await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
  const results: Record<string, string[]> = {};
  for (const tab of ['Grafik miesiąca', 'Wykonalność', 'Ustawienia reguł', 'Nieobecności', 'Zamiany', 'Widok dnia', 'Pracownicy i kalendarz', 'Dane i eksport']) {
    await goto(page, tab);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    results[tab] = r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target}`);
  }
  await page.getByTestId('role').selectOption({ label: 'Pracownik A' });
  for (const tab of ['Mój grafik', 'Propozycje']) {
    await goto(page, tab);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    results[tab] = r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target}`);
  }
  expect(Object.fromEntries(Object.entries(results).filter(([, v]) => v.length))).toEqual({});
});
