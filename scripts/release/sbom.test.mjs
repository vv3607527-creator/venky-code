import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import test from 'node:test';
import { EXTRA_NPM_SUBJECTS, coverage, inspectNpmPackage, inventoryStatus, markdown, payloadInventory, packagedAssets, platformOf, scanStatus } from './sbom.mjs';

test('picks installers, updater archives, and Android APK when present', () => {
  const names = ['VENKY-macOS-arm64.dmg', 'VENKY-macOS-arm64.dmg.sha256', 'latest.json', 'VENKY-macOS-arm64.app.tar.gz.sig', 'VENKY-Linux-x86_64.AppImage', 'VENKY-Android-arm64.apk'];
  assert.deepEqual(packagedAssets(names), ['VENKY-Android-arm64.apk', 'VENKY-Linux-x86_64.AppImage', 'VENKY-macOS-arm64.dmg']);
  assert.equal(platformOf('VENKY-Windows-x64-setup.exe'), 'win32/x64');
  assert.equal(platformOf('VENKY-Android-arm64.apk'), 'android/arm64-v8a');
});

test('an empty or failed inventory is incomplete, never ok', () => {
  assert.equal(inventoryStatus({ bom: { components: [] } }).status, 'incomplete');
  assert.equal(inventoryStatus({ bom: {} }).status, 'incomplete');
  assert.match(inventoryStatus({ error: 'boom' }).reason, /boom/);
  assert.deepEqual(inventoryStatus({ bom: { components: [{}, {}] } }), { status: 'ok', components: 2 });
});

test('a scan needs a complete inventory and counts severities', () => {
  assert.equal(scanStatus({ status: 'incomplete' }, {}).status, 'not-scanned');
  assert.equal(scanStatus({ status: 'ok' }, { error: 'db' }).status, 'failed');
  assert.equal(scanStatus({ status: 'ok', zeroDeps: true }, {}).status, 'not-applicable');
  const scanned = scanStatus({ status: 'ok' }, { report: { matches: [{ vulnerability: { severity: 'High' } }, { vulnerability: { severity: 'odd' } }] } });
  assert.equal(scanned.findings, 2);
  assert.equal(scanned.severities.High, 1);
  assert.equal(scanned.severities.Unknown, 1);
  assert.equal(scanStatus({ status: 'ok' }, { report: {} }).findings, 0);
});

test('coverage handles zero-dep npx honestly and renders npm package coverage table', () => {
  const ok = { name: 'a', kind: 'artifact', platform: 'x', inventory: { status: 'ok', components: 3 }, scan: { status: 'scanned', findings: 0 } };
  const zero = { name: 'venky-npx-npm', kind: 'npm package (zero deps)', platform: 'npx', inventory: { status: 'ok', components: 0, zeroDeps: true }, scan: { status: 'not-applicable', reason: 'zero dependencies declared' } };
  const bad = { name: 'b.dmg', kind: 'artifact', platform: 'y', sha256: 'ff', inventory: { status: 'incomplete', reason: 'none' }, scan: { status: 'not-scanned', reason: 'inventory incomplete' } };
  const base = { version: '1.2.3', commit: 'abc', scanners: { syft: '1', grype: '2' }, notes: ['n'], npmPackages: [{ directory: 'packages/npx', lockfile: null, status: 'zero-deps', detail: 'zero deps' }] };
  assert.equal(coverage({ ...base, entries: [ok, zero] }).complete, true);
  const report = coverage({ ...base, entries: [ok, zero, bad] });
  assert.equal(report.complete, false);
  assert.deepEqual(report.incomplete, ['b.dmg']);
  const md = markdown(report);
  assert.match(md, /Coverage is incomplete\*\* for: `b\.dmg`/);
  assert.match(md, /unknown|Vulnerability database built/);
  assert.match(md, /## npm Package Coverage/);
  assert.match(md, /`packages\/npx`/);
  assert.match(md, /0 components \(zero deps declared\)/);
});

test('inspectNpmPackage distinguishes lockfiles, zero-dep packages, and missing lockfiles', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sbom-npm-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'packages/npx'), { recursive: true });
  await mkdir(join(dir, 'mobile'), { recursive: true });
  await writeFile(join(dir, 'mobile/package-lock.json'), '{}');
  await writeFile(join(dir, 'packages/npx/package.json'), JSON.stringify({ name: 'venky-code' }));

  const mobile = await inspectNpmPackage(EXTRA_NPM_SUBJECTS.find(s => s.platform === 'mobile'), dir);
  assert.equal(mobile.mode, 'scan');
  const npx = await inspectNpmPackage(EXTRA_NPM_SUBJECTS.find(s => s.platform === 'npx'), dir);
  assert.equal(npx.mode, 'zero-deps');
  assert.equal(npx.scan.status, 'not-applicable');
  const relay = await inspectNpmPackage(EXTRA_NPM_SUBJECTS.find(s => s.platform === 'relay'), dir);
  assert.equal(relay.mode, 'incomplete');

  await writeFile(join(dir, 'packages/npx/package.json'), JSON.stringify({ name: 'venky-code', dependencies: { foo: '^1.0.0' } }));
  const npxWithDeps = await inspectNpmPackage(EXTRA_NPM_SUBJECTS.find(s => s.platform === 'npx'), dir);
  assert.equal(npxWithDeps.mode, 'incomplete');
});

test('unpacked inventories must match the installer and include Rust metadata', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'payload-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const name = 'VENKY-macOS-x64.dmg';
  const sha = 'a'.repeat(64);
  const dest = join(dir, 'output.json');
  const read = () => payloadInventory(dir, name, sha, dest);
  const write = components => writeFile(join(dir, name + '.cdx.json'), JSON.stringify({ components }));
  assert.equal((await read()).status, 'incomplete');
  await writeFile(join(dir, name + '.sha256'), sha + '  ' + name + '\n');
  await write([]);
  assert.equal((await read()).status, 'incomplete');
  await write([{ name: 'Info.plist' }]);
  const inventory = await read();
  assert.equal(inventory.partial, true);
  assert.equal(coverage({ entries: [{ name, inventory, scan: { status: 'scanned' } }] }).complete, false);
  await write([{ purl: 'pkg:cargo/zip@9.10.0' }]);
  assert.equal((await read()).rustComponents, 1);
  assert.equal((await payloadInventory(dir, name, 'b'.repeat(64), dest)).status, 'incomplete');
});
