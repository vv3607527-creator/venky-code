import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'browser-connect.spec.ts',
  outputDir: '../.work/browser-connect-results',
  reporter: 'list',
  projects: [
    {
      name: 'phone-chromium',
      use: {
        ...devices['iPhone 13'], browserName: 'chromium',
        launchOptions: { executablePath: process.env.VENKYCODE_TEST_CHROME },
      },
    },
    { name: 'tablet-webkit', use: { ...devices['iPad Mini'], browserName: 'webkit' } },
  ],
});
