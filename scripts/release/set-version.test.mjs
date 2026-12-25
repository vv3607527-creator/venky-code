import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { syncVersion } from './set-version.mjs';

test('syncVersion updates desktop, mobile, and npx manifests consistently', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'venky-version-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  for (const sub of ['src-tauri', 'packages/npx', 'mobile', 'website/src/data']) {
    await mkdir(join(dir, sub), { recursive: true });
  }
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: 'venky', version: '0.3.53' }));
  await writeFile(join(dir, 'package-lock.json'), JSON.stringify({ name: 'venky', version: '0.3.53', packages: { '': { version: '0.3.53' } } }));
  await writeFile(join(dir, 'src-tauri/tauri.conf.json'), JSON.stringify({ version: '0.3.53' }));
  await writeFile(join(dir, 'packages/npx/package.json'), JSON.stringify({ name: 'venky-code', version: '0.3.53' }));
  await writeFile(join(dir, 'mobile/package.json'), JSON.stringify({ name: 'venky-mobile', version: '1.0.0' }));
  await writeFile(join(dir, 'mobile/app.json'), JSON.stringify({ expo: { name: 'VENKY Code', version: '1.0.0' } }));
  await writeFile(join(dir, 'src-tauri/Cargo.toml'), '[package]\nname = "venky"\nversion = "0.3.53"\n');
  await writeFile(join(dir, 'src-tauri/Cargo.lock'), '[[package]]\r\nname = "venky"\r\nversion = "0.3.53"\r\n');
  await writeFile(join(dir, 'website/src/data/release-dates.json'), JSON.stringify({ '0.3.53': '2026-12-24' }));

  const next = await syncVersion('0.3.54', dir, '2026-12-25');
  assert.equal(next, '0.3.54');

  const readJson = async rel => JSON.parse(await readFile(join(dir, rel), 'utf8'));
  assert.equal((await readJson('package.json')).version, '0.3.54');
  assert.equal((await readJson('package-lock.json')).version, '0.3.54');
  assert.equal((await readJson('package-lock.json')).packages[''].version, '0.3.54');
  assert.equal((await readJson('src-tauri/tauri.conf.json')).version, '0.3.54');
  assert.equal((await readJson('packages/npx/package.json')).version, '0.3.54');
  assert.equal((await readJson('mobile/package.json')).version, '0.3.54');
  assert.equal((await readJson('mobile/app.json')).expo.version, '0.3.54');
  assert.match(await readFile(join(dir, 'src-tauri/Cargo.toml'), 'utf8'), /version = "0\.3\.54"/);
  assert.equal(await readFile(join(dir, 'src-tauri/Cargo.lock'), 'utf8'), '[[package]]\r\nname = "venky"\r\nversion = "0.3.54"\r\n');
  assert.deepEqual(await readJson('website/src/data/release-dates.json'), {
    '0.3.53': '2026-12-24',
    '0.3.54': '2026-12-25',
  });
});

test('syncVersion rejects mobile/app.json missing expo object', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'venky-version-bad-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const sub of ['src-tauri', 'packages/npx', 'mobile', 'website/src/data']) {
    await mkdir(join(dir, sub), { recursive: true });
  }
  await writeFile(join(dir, 'package.json'), JSON.stringify({ version: '0.3.53' }));
  await writeFile(join(dir, 'package-lock.json'), JSON.stringify({ version: '0.3.53' }));
  await writeFile(join(dir, 'src-tauri/tauri.conf.json'), JSON.stringify({ version: '0.3.53' }));
  await writeFile(join(dir, 'packages/npx/package.json'), JSON.stringify({ version: '0.3.53' }));
  await writeFile(join(dir, 'mobile/package.json'), JSON.stringify({ version: '1.0.0' }));
  await writeFile(join(dir, 'mobile/app.json'), JSON.stringify({ name: 'broken' }));
  await assert.rejects(() => syncVersion('0.3.54', dir), /missing the expo object/);
});
