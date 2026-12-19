import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '../../tests',
  testMatch: ['**/approval-modes.spec.ts', '**/sanitizer.spec.ts', '**/agent-input.spec.ts', '**/generative-ui.spec.ts', '**/markdown.spec.ts'],
  webServer: { command: 'npm run dev', cwd: process.cwd(), port: 1420 },
  reporter: 'list',
  timeout: 45000,
  workers: 2,
  expect: { timeout: 12000 },
  use: { viewport: { width: 1440, height: 940 }, baseURL: 'http://127.0.0.1:1420' },
  projects: [
    { name: 'Chrome', use: { browserName: 'chromium', channel: 'chrome' } },
    { name: 'WebKit', use: { browserName: 'webkit' } },
  ],
});
