import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const siteUrl = process.env.VENKYCODE_SITE_URL;
const chrome = process.env.VENKYCODE_TEST_CHROME;
const launchOptions = chrome ? { executablePath: chrome } : undefined;

export default defineConfig({
  testDir: './tests',
  testMatch: ['landing.spec.ts', 'pages.spec.ts'],
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 6_000 },
  reporter: 'list',
  outputDir: './test-results/site',
  use: {
    baseURL: siteUrl ?? 'http://127.0.0.1:4173',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chrome-desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 1000 }, launchOptions } },
    { name: 'chrome-mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, launchOptions } },
    { name: 'webkit-desktop', use: { browserName: 'webkit', viewport: { width: 1440, height: 1000 } } },
    { name: 'webkit-mobile', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'chrome-reduced-motion', use: { browserName: 'chromium', viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', launchOptions } },
    { name: 'webkit-mobile-reduced-motion', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' } },
  ],
  // With VENKYCODE_SITE_URL set, test that server instead of starting one on 4173.
  webServer: siteUrl ? undefined : {
    command: 'npm run dev -- --ignore-lock',
    cwd: fileURLToPath(new URL('./', import.meta.url)),
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
