import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const siteUrl = process.env.VENKYCODE_SITE_URL;
const executablePath = process.env.VENKYCODE_TEST_CHROME;
const launchOptions = executablePath ? { executablePath } : undefined;

export default defineConfig({
  testDir: './tests',
  testMatch: 'companion.spec.ts',
  outputDir: './test-results/companion',
  reporter: 'list',
  use: { baseURL: siteUrl ?? 'http://127.0.0.1:4173', screenshot: 'only-on-failure' },
  projects: [
    { name: 'phone-chromium', use: { ...devices['iPhone 13'], browserName: 'chromium', launchOptions } },
    { name: 'tablet-chromium', use: { ...devices['iPad Mini'], browserName: 'chromium', launchOptions } },
    { name: 'phone-webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
    { name: 'tablet-webkit', use: { ...devices['iPad Mini'], browserName: 'webkit' } },
  ],
  webServer: siteUrl ? undefined : {
    command: 'npm run preview -- --ignore-lock',
    cwd: fileURLToPath(new URL('./', import.meta.url)),
    url: 'http://127.0.0.1:4173/companion/sw.js',
    reuseExistingServer: false,
  },
});
