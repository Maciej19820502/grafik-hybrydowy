import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

export const APP_URL = pathToFileURL(resolve('dist/grafik-hybrydowy.html')).href;

export async function openFresh(page: Page) {
  await page.goto(APP_URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

export async function loadDemo(page: Page) {
  await page.getByRole('button', { name: 'Dane i eksport' }).click();
  await page.getByRole('button', { name: 'Wczytaj dane demo' }).click();
  await page.getByRole('button', { name: 'Tak, wczytaj dane demo' }).click();
}

export async function goto(page: Page, tab: string) {
  await page.getByRole('navigation', { name: 'Sekcje' }).getByRole('button', { name: tab }).click();
}
