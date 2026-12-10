import { defineConfig } from '@playwright/test';

/** Testy E2E na zbudowanym pliku dist/grafik-hybrydowy.html otwieranym z dysku (file://), w Microsoft Edge. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  projects: [
    { name: 'edge', use: { channel: 'msedge' } },
    { name: 'chrome', use: { channel: 'chrome' }, testIgnore: /screens/ },
  ],
  use: {
    viewport: { width: 1440, height: 900 },
    locale: 'pl-PL',
    acceptDownloads: true,
    offline: true,
  },
});
