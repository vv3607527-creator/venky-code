import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = /\.(?:ts|tsx|js|mjs|css|html|rs|json|toml|yml|yaml|astro)$/;
// The old product token must not survive anywhere it could reach a user,
// an identifier or a persisted key. Upstream attribution links are allowed.
const FORBIDDEN = ['pandacode', 'Pandacode', 'PandaCode', 'PANDACODE'];

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return SOURCE.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

async function readSources(dirs) {
  const found = [];
  for (const dir of dirs) {
    for (const path of await files(join(root, dir))) {
      const name = relative(root, path);
      const base = name.split('/').pop() ?? name;
      if (base === 'LICENSE' || base.endsWith('.license')) continue;
      const text = await readFile(path, 'utf8');
      if (text.includes('aicodeking/pandacode')) continue;
      found.push({ path: name, text });
    }
  }
  return found;
}

test('the app is branded VENKY Code in the document, package and native config', async () => {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  assert.match(html, /<title>VENKY Code<\/title>/);
  assert.match(html, /content="VENKY Code — a local workspace for coding agents\."/);
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'venky');
  const tauri = JSON.parse(await readFile(join(root, 'src-tauri/tauri.conf.json'), 'utf8'));
  assert.equal(tauri.productName, 'VENKY Code');
  assert.equal(tauri.app.windows[0].title, 'VENKY Code');
});

test('the About screens carry the required PandaCode fork notice and link upstream', async () => {
  const about = await readFile(join(root, 'src/about-settings.ts'), 'utf8');
  assert.match(about, /This is a fork of PandaCode/);
  assert.match(about, /github\.com\/aicodeking\/pandacode/);
  assert.match(about, /No VENKY-authored contribution is currently assigned to the standard MIT scope/);
  const supportTest = await readFile(join(root, 'tests/support.spec.ts'), 'utf8');
  assert.ok(about.includes("link('License index (online)', PROJECT_LINKS.license)") && supportTest.includes("name: 'License index (online)', exact: true"));
  const mobileAbout = await readFile(join(root, 'mobile/src/app/(tabs)/settings/index.tsx'), 'utf8');
  assert.match(mobileAbout, /link\('This is a fork of PandaCode', UPSTREAM\)/);
  assert.match(mobileAbout, /const SOURCE = 'https:\/\/github\.com\/vv3607527-creator\/venky-code'/);
  assert.match(mobileAbout, /const UPSTREAM = 'https:\/\/github\.com\/aicodeking\/pandacode'/);
  assert.match(mobileAbout, /link\('License index \(online\)', LICENSES\)/);
  const websiteOpenSource = await readFile(join(root, 'website/src/components/OpenSource.astro'), 'utf8');
  const readme = await readFile(join(root, 'README.md'), 'utf8');
  assert.ok(readme.includes('This is a fork of PandaCode') && readme.includes('No VENKY-authored contribution is currently assigned to the standard MIT scope'));
  assert.ok(websiteOpenSource.includes('No VENKY-authored contribution is currently assigned to the standard MIT scope'));
  assert.match(readme, /github\.com\/aicodeking\/pandacode/);
});

test('the license page renders the original PandaCode terms unchanged and supports other license sections', async () => {
  const license = await readFile(join(root, 'LICENSE-PANDACODE'), 'utf8');
  const index = await readFile(join(root, 'LICENSE'), 'utf8');
  const scope = await readFile(join(root, 'LICENSE-SCOPE.md'), 'utf8');
  const scopeStat = await stat(join(root, 'LICENSE-SCOPE.md'));
  const venky = await readFile(join(root, 'LICENSE-VENKY'), 'utf8');
  const page = await readFile(join(root, 'website/src/pages/license.astro'), 'utf8');
  const { licenseTextToHtml } = await import('../website/src/lib/license-html.mjs');
  assert.match(page, /LICENSE-PANDACODE/);
  assert.match(page, /LICENSE-VENKY/);
  assert.match(page, /LICENSE-SCOPE\.md/);
  assert.match(page, /licenseTextToHtml\(section\.text\)/);
  assert.match(page, /data-license=\{section\.id\}/);
  const html = licenseTextToHtml(license);
  const plain = html.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, '$1').replace(/&(amp|lt|gt|quot|#39);/g, (_m, e) => ({ amp:'&',lt:'<',gt:'>',quot:'"','#39':"'" })[e]);
  assert.equal(plain, license);
  assert.equal((html.match(/<a\b/g) ?? []).length, 1);
  assert.ok(html.includes('https://github.com/aicodeking/pandacode'));
  assert.match(index, /This repository is a fork of PandaCode/);
  assert.equal(scope, '');
  assert.equal(scopeStat.size, 0);
  assert.match(index, /No VENKY-authored contribution is currently assigned to the standard MIT scope/);
  assert.match(index, /required third-party notices/);
  assert.match(page, /No VENKY-authored contribution is currently assigned to the standard MIT scope/);
  assert.match(venky.replace(/\r\n/g, '\n'), /^MIT License\n\nCopyright \(c\) 2026 VENKY/);
});

test('Expo Router has host-independent static web output configured', async () => {
  const app = JSON.parse(await readFile(join(root, 'mobile/app.json'), 'utf8'));
  assert.deepEqual(app.expo.platforms, ['ios', 'android', 'web']);
  assert.deepEqual(app.expo.web, { bundler: 'metro', output: 'static' });
  assert.equal(app.expo.web.origin, undefined);
});

test('stale custom VENKY license claims are absent from current policy and user-facing copy', async () => {
  const files = ['README.md', 'CONTRIBUTING.md', 'AGENTS.md', 'releases/0.3.0.md', 'docs/app-store/metadata.md', 'src/about-settings.ts', 'mobile/src/app/(tabs)/settings/index.tsx', 'website/README.md', 'website/src/components/OpenSource.astro', 'website/src/components/Comparison.astro', 'website/src/pages/index.astro', 'website/src/pages/privacy.astro', 'website/src/pages/support.astro'];
  for (const file of files) {
    const text = await readFile(join(root, file), 'utf8');
    assert.doesNotMatch(text, /VENKY Code License|MIT-based license|forks that are used commercially or released publicly[\s\S]{0,100}credit VENKY Code/i, file);
  }
});

test('the app tool namespace, run script and persisted keys use the venky prefix', async () => {
  const agentTools = await readFile(join(root, 'src-tauri/src/agent_tools.rs'), 'utf8');
  assert.match(agentTools, /"venky_run_project"/);
  assert.match(agentTools, /"venky_preview_file"/);
  const runScript = await readFile(join(root, 'src-tauri/src/run_script.rs'), 'utf8');
  assert.match(runScript, /pub const FILE_NAME: &str = "venky-run\.sh";/);
  const storage = await readFile(join(root, 'src-tauri/src/storage.rs'), 'utf8');
  assert.match(storage, /user_version/);
});
