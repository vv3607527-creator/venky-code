import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const cachedFiles = [
  '/companion/', '/companion/app.webmanifest', '/companion/apple-touch-icon.png',
  '/companion/companion.css', '/companion/companion.js', '/companion/icon-192.png',
  '/companion/icon-512.png', '/companion/icon-maskable-512.png',
];
const testFiles = new Set([...cachedFiles, '/companion/sw.js', '/companion/availability.json']);
const fixtureDist = process.env.VENKYCODE_COMPANION_OUTPUT
  ? pathToFileURL(resolve(process.env.VENKYCODE_COMPANION_OUTPUT) + sep)
  : new URL('../dist/', import.meta.url);
const contentTypes: Record<string, string> = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

const companionTest = test.extend<{ companionOrigin: { origin: string; setReachable: (value: boolean) => void } }>({
  companionOrigin: async ({}, use) => {
    let reachable = true;
    const server = createServer(async (request, response) => {
      if (!reachable) {
        request.socket.destroy();
        return;
      }
      const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
      if (!testFiles.has(pathname)) {
        response.writeHead(404).end();
        return;
      }
      const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
      try {
        const body = await readFile(new URL(path.slice(1), fixtureDist));
        response.writeHead(200, { 'Content-Type': contentTypes[extname(path)], 'Cache-Control': 'no-store' }).end(body);
      } catch {
        response.writeHead(404).end();
      }
    });
    await new Promise<void>((resolveListen, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolveListen);
    });
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Companion test server did not listen on TCP.');
      await use({ origin: `http://127.0.0.1:${address.port}`, setReachable: value => { reachable = value; } });
    } finally {
      await new Promise<void>(resolveClose => {
        server.close(() => resolveClose());
        server.closeAllConnections();
      });
    }
  },
});

companionTest('serves an installable Home Screen app and keeps only the public guide offline', async ({ page, request, companionOrigin }) => {
  const { origin, setReachable } = companionOrigin;
  const manifestResponse = await request.get(`${origin}/companion/app.webmanifest`);
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ scope: '/companion/', start_url: '/companion/', display: 'standalone' });
  for (const icon of manifest.icons) {
    const response = await request.get(`${origin}/companion/${icon.src}`);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/png');
  }

  await page.goto(`${origin}/companion/`);
  await expect(page.getByRole('heading', { name: 'Web companion' })).toBeVisible();
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/companion/apple-touch-icon.png');
  await expect(page.locator('#cache-status')).toHaveText('Guide saved on this device.');
  await expect(page.locator('#connection-status')).toHaveText('Website reachable.');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const cachedPaths = await page.evaluate(async () => {
    const names = (await caches.keys()).filter(name => name.startsWith('venky-companion-'));
    const entries = await Promise.all(names.map(async name => (await caches.open(name)).keys()));
    return entries.flat().map(request => new URL(request.url).pathname).sort();
  });
  expect(cachedPaths).toEqual(cachedFiles);

  // Some WebKit test hosts disable service workers in simulated offline mode.
  // Drop traffic at the origin to verify the real worker handles navigation.
  setReachable(false);
  await page.goto(`${origin}/companion/`);
  await expect(page.getByRole('heading', { name: 'Add to Home Screen' })).toBeVisible();
  await expect(page.locator('#connection-status')).toContainText('Website unreachable.');
  await expect(page.getByText('Desktop pairing, GitHub sign-in and live tasks', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'PandaCode', exact: true })).toHaveAttribute('href', 'https://github.com/aicodeking/pandacode');
  await page.getByText('PandaCode license', { exact: true }).click();
  const notice = page.locator('[data-notice="pandacode"]');
  await expect(notice).toBeVisible();
  const pandaLicense = await readFile(new URL('../../LICENSE-PANDACODE', import.meta.url), 'utf8');
  expect((await notice.textContent())?.replace(/\r\n/g, '\n')).toBe(pandaLicense.replace(/\r\n/g, '\n'));

  setReachable(true);
  await page.getByRole('button', { name: 'Check connection' }).click();
  await expect(page.locator('#connection-status')).toHaveText('Website reachable.');
});

test('shows platform availability without speculative download links', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Downloads' }).click();
  await expect(page).toHaveURL(/\/downloads\/$/);
  for (const platform of ['Windows', 'macOS', 'Linux', 'Android']) {
    await expect(page.getByRole('region', { name: platform })).toContainText('No public installer');
  }
  await expect(page.getByRole('link', { name: 'Release notes' })).toHaveAttribute('href', '/changelog/');
  await expect(page.locator('a[href*="/releases/latest/download"], a[href$=".apk"], a[href$=".exe"], a[href$=".dmg"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open the web companion' }).click();
  await expect(page.getByRole('heading', { name: 'Add to Home Screen' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the browser pairing preview' })).toHaveCount(0);
  const response = await page.request.get('/companion/connect/');
  expect(response.status()).toBe(404);
});
