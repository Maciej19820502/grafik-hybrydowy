import { test } from '@playwright/test';
import { goto, loadDemo, openFresh } from './helpers';

// Zrzuty ekranu wszystkich widoków do przeglądu wizualnego (docs/zrzuty).
test('zrzuty ekranu', async ({ page }) => {
  const shot = (name: string) => page.screenshot({ path: `docs/zrzuty/${name}.png`, fullPage: true });
  await openFresh(page);
  await shot('01-start');
  await loadDemo(page);
  await goto(page, 'Grafik miesiąca');
  await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
  await shot('02-grafik');
  await goto(page, 'Wykonalność');
  await shot('03-wykonalnosc');
  await page.getByRole('button', { name: 'Scenariusz: dokładnie 3 osoby w biurze' }).click();
  await shot('04-scenariusz-3');
  await page.getByRole('button', { name: 'Przywróć poprzednie parametry' }).click();
  await goto(page, 'Ustawienia reguł');
  await shot('05-ustawienia');
  await goto(page, 'Nieobecności');
  await shot('06-nieobecnosci');
  await goto(page, 'Widok dnia');
  await shot('07-dzien');
  await goto(page, 'Pracownicy i kalendarz');
  await shot('08-pracownicy');
  await goto(page, 'Dane i eksport');
  await shot('09-dane');
  await page.getByTestId('role').selectOption({ label: 'Pracownik A' });
  await shot('10-pracownik');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('11-pracownik-telefon');
});
