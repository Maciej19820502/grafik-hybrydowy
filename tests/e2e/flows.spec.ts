import { readFileSync } from 'node:fs';
import * as XLSX from 'xlsx';
import { expect, test } from '@playwright/test';
import { APP_URL, goto, loadDemo, openFresh } from './helpers';

test.describe('Przypadek 15: plik HTML z dysku, bez internetu', () => {
  test('ładuje się z file:// w trybie offline i nie wykonuje żadnych żądań sieciowych', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      if (!/^(file|data|blob):/.test(r.url())) external.push(r.url());
    });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openFresh(page);
    expect(APP_URL.startsWith('file:')).toBe(true);
    await expect(page.getByText('Grafik pracy hybrydowej').first()).toBeVisible();
    await expect(page.getByText(/TRYB DEMONSTRACYJNY/)).toBeVisible();
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe('Generowanie i wykonalność', () => {
  test('dane demo → wygeneruj → 0 naruszeń, wskaźniki 157', async ({ page }) => {
    await openFresh(page);
    await loadDemo(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
    await expect(page.locator('.kpi-grid')).toContainText('157');
    // stan przetrwał przeładowanie (localStorage)
    await page.reload();
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
  });

  test('Przypadek 3 w UI: scenariusz „dokładnie 3” → raport 24/30 i 30/45, przywrócenie parametrów', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Wykonalność');
    await page.getByRole('button', { name: 'Scenariusz: dokładnie 3 osoby w biurze' }).click();
    await expect(page.getByText('Tydzień 4.01–8.01: potrzeba 30 dni w biurze, a dostępnych jest tylko 24 miejsca. Brakuje 6.')).toBeVisible();
    await expect(page.getByText('Tydzień 11.01–15.01: potrzeba 45 dni w biurze, a dostępnych jest tylko 30 miejsc. Brakuje 15.')).toBeVisible();
    // próba generowania nie tworzy grafiku po cichu
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await expect(page.getByText('Przy obecnych regułach grafiku nie da się ułożyć').first()).toBeVisible();
    await page.getByRole('button', { name: 'Przywróć poprzednie parametry' }).click();
    await expect(page.getByText('WYKONALNY: przy obecnych regułach grafik da się ułożyć.')).toBeVisible();
  });

  test('propozycja naprawy „Zastosuj i przelicz” daje grafik; „najlepszy możliwy” pokazuje naruszenia', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Wykonalność');
    await page.getByRole('button', { name: 'Scenariusz: dokładnie 3 osoby w biurze' }).click();
    await page.getByRole('button', { name: 'Ułóż najlepszy możliwy (z naruszeniami)' }).click();
    await expect(page.getByText(/To grafik ROBOCZY/)).toBeVisible();
    await expect(page.locator('td.bad').first()).toBeVisible();
    await goto(page, 'Wykonalność');
    await page.getByRole('listitem').filter({ hasText: 'Zwiększ pojemność każdego biura do 5 os.' }).getByRole('button', { name: 'Zastosuj i przelicz' }).click();
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
  });

  test('Przypadek 13 w UI: przypięcie komórki przetrwa przeliczenie i inny wariant', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await page.getByRole('button', { name: /^A, 12\.01\.2027/ }).click();
    await page.getByRole('radio', { name: 'Biuro B' }).check();
    await page.getByRole('button', { name: 'Zapisz' }).click();
    await page.getByRole('button', { name: 'Wygeneruj inny wariant' }).click();
    await page.getByRole('button', { name: 'Wygeneruj inny wariant' }).click();
    await expect(page.getByRole('button', { name: /^A, 12\.01\.2027: Biuro B – przypięte/ })).toBeVisible();
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
  });
});

test.describe('Nieobecności i zamiany', () => {
  test('dodanie nieobecności po wygenerowaniu → lista zmian do akceptacji → U/N w siatce', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await goto(page, 'Nieobecności');
    await page.locator('select[name=employee]').selectOption({ label: 'D' });
    await page.locator('input[name=from]').fill('2027-01-12');
    await page.locator('input[name=to]').fill('2027-01-13');
    await page.getByRole('button', { name: 'Dodaj nieobecność' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toContainText('Proponowane zmiany w grafiku');
    await expect(dlg).toContainText('D: 12.01');
    await dlg.getByRole('button', { name: 'Zatwierdź nieobecność i zmiany' }).click();
    await expect(page.getByText('Zapisano nieobecność.')).toBeVisible();
    await goto(page, 'Grafik miesiąca');
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
    await expect(page.locator('span[title^="D, 12.01.2027: Nieobecność"]')).toBeVisible();
  });

  test('błędne daty nieobecności → komunikat po polsku', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Nieobecności');
    await page.locator('select[name=employee]').selectOption({ label: 'A' });
    await page.locator('input[name=from]').fill('2027-03-02');
    await page.locator('input[name=to]').fill('2027-03-03');
    await page.getByRole('button', { name: 'Dodaj nieobecność' }).click();
    await expect(page.getByText(/poza planowanym miesiącem/)).toBeVisible();
  });

  test('Przypadek 9 i 8 w UI: zamiana zablokowana przy minimum; po P6 = TAK zamiana działa end-to-end', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await page.getByTestId('role').selectOption({ label: 'Pracownik A' });
    const week2 = page.getByRole('region', { name: 'Tydzień 11.01–15.01' });
    await week2.getByRole('button', { name: 'Zaproponuj zamianę' }).first().click();
    await expect(page.getByRole('dialog')).toContainText('Po zamianie miałbyś 2 dni w biurze w tygodniu 11.01–15.01, a wymagane są 3.');
    await expect(page.getByRole('button', { name: 'Wyślij propozycję' })).toBeDisabled();
    await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
    // administrator zezwala (P6 = TAK)
    await page.getByTestId('role').selectOption({ label: 'Administrator' });
    await goto(page, 'Ustawienia reguł');
    await page.getByLabel(/P6\./).check();
    await page.getByRole('button', { name: 'Zapisz' }).click();
    await page.getByTestId('role').selectOption({ label: 'Pracownik A' });
    await page.getByRole('region', { name: 'Tydzień 11.01–15.01' }).getByRole('button', { name: 'Zaproponuj zamianę' }).first().click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByText('ma tego dnia już biuro').first()).toBeVisible();
    const radio = dlg.getByRole('radio').first();
    const toId = await radio.getAttribute('value');
    await radio.check();
    await dlg.getByRole('button', { name: 'Wyślij propozycję' }).click();
    await expect(page.getByText(/Wysłano propozycję/)).toBeVisible();
    await page.getByTestId('role').selectOption({ value: toId! });
    await page.getByRole('navigation', { name: 'Sekcje' }).getByRole('button', { name: /Propozycje/ }).click();
    await page.getByRole('button', { name: 'Akceptuję' }).click();
    await expect(page.getByText('Zamiana zaakceptowana.')).toBeVisible();
    await page.getByTestId('role').selectOption({ label: 'Administrator' });
    await goto(page, 'Zamiany');
    await expect(page.locator('table')).toContainText('zrealizowana');
    await goto(page, 'Grafik miesiąca');
    await expect(page.getByText(/Grafik nie spełnia obecnych reguł w 1 miejscu/)).toBeVisible(); // A ma 2/3 – świadoma zgoda P6
  });
});

test.describe('Przypadek 14: eksporty', () => {
  test('xlsx pobiera się i zawiera siatkę; JSON eksport → wyczyść → import odtwarza stan', async ({ page }) => {
    await openFresh(page);
    await loadDemo(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    const [x] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Eksport do Excela' }).click()]);
    expect(x.suggestedFilename()).toBe('grafik-2027-01.xlsx');
    const wb = XLSX.read(readFileSync(await x.path()), { type: 'buffer' });
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets.Grafik, { header: 1 });
    expect(rows[0][0]).toBe('Pracownik');
    expect(rows[3][11]).toBe('U/N');

    await goto(page, 'Dane i eksport');
    const [j] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Pobierz kopię zapasową (JSON)' }).click()]);
    const jsonPath = await j.path();
    const before = JSON.parse(readFileSync(jsonPath, 'utf8'));
    await page.getByRole('button', { name: 'Wyczyść wszystko' }).click();
    await page.getByRole('button', { name: 'Tak, wyczyść wszystko' }).click();
    await goto(page, 'Grafik miesiąca');
    await expect(page.getByText('Grafik jeszcze nie został ułożony.')).toBeVisible();
    await goto(page, 'Dane i eksport');
    await page.getByTestId('import-file').setInputFiles(jsonPath);
    await expect(page.getByText(/Wczytano kopię zapasową/)).toBeVisible();
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('grafik-hybrydowy:v1')!));
    delete before.app;
    delete before.exportedAt;
    expect(after).toEqual(before);
    await goto(page, 'Grafik miesiąca');
    await expect(page.getByText('Grafik spełnia wszystkie reguły (0 naruszeń).')).toBeVisible();
  });

  test('uszkodzony plik JSON → czytelny komunikat', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Dane i eksport');
    await page.getByTestId('import-file').setInputFiles({ name: 'zly.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":1,"emp') });
    await expect(page.getByText(/nie jest poprawnym plikiem JSON/)).toBeVisible();
  });

  test('druk: arkusz w orientacji poziomej A4 (CSS print)', async ({ page }) => {
    await openFresh(page);
    await goto(page, 'Grafik miesiąca');
    await page.getByRole('button', { name: 'Wygeneruj grafik' }).click();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.tabs')).toBeHidden();
    await expect(page.locator('.month-grid')).toBeVisible();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.length).toBeGreaterThan(10_000);
  });
});
