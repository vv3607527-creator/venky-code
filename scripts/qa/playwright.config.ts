import { defineConfig } from '@playwright/test';
const baseline = !!process.env.BASELINE;
export default defineConfig({
  testMatch: 'surfaces.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 45_000,
  reporter: 'list',
  use: { browserName: 'webkit', reducedMotion: 'reduce', timezoneId: 'UTC' },
  webServer: [
    { command: baseline ? 'npm --prefix reference run dev' : 'npm run dev', cwd: process.cwd(), port: 1420, timeout: 60000 },
    { command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory website/dist', cwd: process.cwd(), port: 4173 },
  ],
});
