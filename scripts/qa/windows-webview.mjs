// Hosted ARM64 only: drive the installed application's real WebView2 without global keyboard focus.
import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, join } from 'node:path';

assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted');
assert.equal(process.env.RUNNER_OS, 'Windows');
assert.equal(process.env.EXPECTED_ARCH, 'arm64');
assert.equal(process.env.QA_WINDOWS_WORKSPACE, 'true');
const fixture = process.argv[2];
const port = Number(process.env.QA_WEBVIEW_PORT);
assert(port > 1024 && port < 65536);
const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port, { timeout: 30_000 });
const waitFor = { timeout: 30_000 };
try {
  const pages = browser.contexts().flatMap(context => context.pages());
  const candidates = [];
  for (const page of pages) {
    if (await page.evaluate(() => Boolean(window.__TAURI_INTERNALS__)).catch(() => false)) candidates.push(page);
  }
  assert.equal(candidates.length, 1, 'Expected one real Tauri application webview');
  const page = candidates[0];
  await expect(page.locator('#project-filter')).toBeVisible(waitFor);
  await expect(page.locator('.preview-status')).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings', exact: true }).click(waitFor);
  const settings = page.getByRole('region', { name: 'Settings', exact: true });
  await expect(settings.getByRole('tab', { name: 'General', exact: true })).toBeVisible(waitFor);
  await settings.getByRole('button', { name: 'Back to the workspace', exact: true }).click(waitFor);

  await page.getByRole('button', { name: 'Open project', exact: true }).click(waitFor);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Project folder', exact: true }).fill(fixture);
  await dialog.getByRole('button', { name: 'Open project', exact: true }).click(waitFor);
  await expect(dialog).toBeHidden(waitFor);
  await expect(page.locator('#breadcrumb')).toContainText(basename(fixture), waitFor);
  console.log('Native project opened in the installed WebView2 application');

  await page.locator('#terminal-toggle').click(waitFor);
  await expect(page.locator('#terminal-drawer .xterm-screen')).toBeVisible(waitFor);
  const input = page.locator('#terminal-drawer .xterm-helper-textarea').filter({ visible: true });
  await input.focus();
  const send = async (command) => {
    await input.focus();
    await page.keyboard.type(command, { delay: 20 });
    await page.keyboard.press('Enter');
  };
  const marker = join(fixture, '.git', 'qa-cwd');
  const result = join(fixture, '.git', 'qa-result');
  await send('Set-Content -LiteralPath "' + marker + '" (Get-Location).ProviderPath');
  await expect.poll(() => existsSync(marker), waitFor).toBe(true);
  const observed = readFileSync(marker, 'utf8').trim();
  assert.equal(realpathSync.native(observed).toLowerCase(), realpathSync.native(fixture).toLowerCase(), 'Native shell cwd differs');
  await send('Add-Content fixture.txt native');
  await send('git status --porcelain > .git/qa-result');
  await expect.poll(() => existsSync(result) ? readFileSync(result, 'utf8').trimEnd() : '', waitFor).toBe(' M fixture.txt');
  assert(readFileSync(join(fixture, 'fixture.txt'), 'utf8').split(/\r?\n/).includes('native'));
  console.log('Native PowerShell cwd, tracked edit and Git porcelain verified');
} finally {
  await browser.close();
}
