import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const output = 'qa-images';
test.beforeEach(async ({ page }) => {
  mkdirSync(output, { recursive: true });
  await page.route('https://**', r => r.abort());
});

for (const theme of ['dark', 'light']) {
  test('desktop preview ' + theme, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 940 });
    await page.clock.setFixedTime(new Date('2026-11-02T17:00:00Z'));
    await page.addInitScript(value => {
      localStorage.setItem('venky.theme', value);
      localStorage.setItem('venky.wallpaperPreferences', JSON.stringify({ enabled: true, visibility: 20, blur: 0, set: 'automatic', pinned: 'wed-night' }));
    }, theme);
    const start = Date.now();
    await page.goto('http://127.0.0.1:1420/');
    const composer = page.getByRole('textbox', { name: 'Message your coding agent' });
    await expect(composer).toBeVisible({ timeout: 20000 });
    console.log(theme, 'preview ready ms', Date.now() - start);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('.task-item.selected .task-title')).toHaveText('Make search feel instant');
    await expect(page.locator('.markdown pre code')).toContainText('createSearchIndex');
    await expect(page.locator('.workspace')).toHaveAttribute('data-wallpaper', 'wed-night');
    await expect(composer).toBeInViewport({ ratio: 0.98 });
    for (const view of ['workspace', 'settings']) {
      if (view === 'settings') {
        await page.getByRole('button', { name: 'Settings', exact: true }).click();
        const settings = page.getByRole('region', { name: 'Settings', exact: true });
        await expect(settings.getByRole('tab', { name: 'General', exact: true })).toBeVisible({ timeout: 20000 });
        await expect(settings.getByRole('tabpanel', { name: 'General', exact: true })).toBeInViewport();
        await expect(settings.getByRole('button', { name: 'Back to the workspace', exact: true })).toBeInViewport();
      }
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const name = theme + '-' + view;
      await page.screenshot({ path: output + '/' + name + '.jpg', quality: 78, animations: 'disabled' });
      await expect.soft(page).toHaveScreenshot(name + '.png', { maxDiffPixelRatio: 0.002, animations: 'disabled' });
    }
  });
}

if (!process.env.BASELINE) {
  for (const [width, height] of [[375,667],[430,932],[768,1024],[1024,1366]]) {
    test('website only, touch WebKit ' + width + 'x' + height, async ({ browser }) => {
      const context = await browser.newContext({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        await page.route('https://**', r => r.abort());
        for (const [w,h] of [[width,height],[height,width]]) {
          await page.setViewportSize({ width: w, height: h });
          await page.goto('http://127.0.0.1:4173/');
          await expect(page.locator('h1')).toBeVisible();
          await page.evaluate(() => document.fonts.ready.then(() => true));
          expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
          const link = page.locator('nav a[href="#download"]');
          await expect(link).toBeInViewport();
          await page.screenshot({ path: output + '/site-' + w + 'x' + h + '.jpg', quality: 74 });
          await link.tap();
          await expect(page).toHaveURL(/#download$/);
          // Changing the whole WebKit network session while lazy images load
          // can crash libsoup. Interrupt this origin and prove the request fails.
          const origin = 'http://127.0.0.1:4173/**';
          const probe = () => page.evaluate(() => fetch('/?network-probe', { cache: 'no-store' })
            .then(response => response.ok ? 'ok' : 'http-error', () => 'disconnected'));
          await page.route(origin, route => route.abort('internetdisconnected'));
          try {
            expect(await probe()).toBe('disconnected');
            await expect(page.locator('h1')).toBeAttached();
          } finally { await page.unroute(origin); }
          expect(await probe()).toBe('ok');
          await page.reload();
          await expect(page.locator('#download')).toBeVisible();
        }
      } finally { await context.close(); }
    });
  }
}
