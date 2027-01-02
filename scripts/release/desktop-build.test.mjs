import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WINDOWS_SIGN_SCRIPT, WINDOWS_TIMESTAMP_URL, buildPlan, builtArtifact, checksumLine, macosNotaryArgs, macosSigning, signingEnvironment, stapleTicket, windowsSigning } from './build.mjs';
import { appImageBundleOptions } from './common.mjs';

const previewEnv = { VENKY_ALLOW_UNSIGNED: 'true', VENKYCODE_LICENSE_PUBLIC_KEY: 'stale', VENKYCODE_UPDATE_PUBLIC_KEY: 'stale', TAURI_SIGNING_PRIVATE_KEY: 'stale', APPLE_ID: 'someone', APPLE_SIGNING_IDENTITY: 'Developer ID Application: Someone', PATH: 'test-path' };
const config = plan => JSON.parse(plan.args.at(-1));

test('builds require the native host and never forward old license keys or Apple variables to Windows and Linux', () => {
  for (const [target, platform] of [['windows-x86_64', 'win32'], ['windows-aarch64', 'win32'], ['linux-x86_64', 'linux']]) {
    const arch = target === 'windows-aarch64' ? 'arm64' : 'x64';
    const plan = buildPlan(target, previewEnv, platform, arch);
    for (const name of ['APPLE_ID', 'APPLE_SIGNING_IDENTITY', 'VENKYCODE_LICENSE_PUBLIC_KEY', 'VENKYCODE_UPDATE_PUBLIC_KEY']) assert.equal(plan.env[name], undefined, name);
    assert.equal(plan.env.PATH, 'test-path');
    assert.equal(plan.signing.mode, 'unsigned');
    // The update signing key is the one secret a build needs: it signs the in-app update file.
    assert.equal(plan.env.TAURI_SIGNING_PRIVATE_KEY, 'stale');
    assert.equal(config(plan).bundle.createUpdaterArtifacts, true);
    assert.equal(config(buildPlan(target, { PATH: 'p', VENKY_ALLOW_UNSIGNED: 'true' }, platform, arch)).bundle.createUpdaterArtifacts, false);
    assert.equal(config(plan).plugins, undefined);
    assert.throws(() => buildPlan(target, previewEnv, 'darwin', 'arm64'), /native/);
  }
  assert.throws(() => buildPlan('darwin-aarch64', previewEnv, 'darwin', 'x64'), /native/);
  assert.throws(() => buildPlan('darwin-x86_64', previewEnv, 'darwin', 'arm64'), /native/);
  assert.ok(buildPlan('darwin-x86_64', { PATH: 'p', ALLOW_UNSIGNED_MACOS: 'true' }, 'darwin', 'x64').args.includes('x86_64-apple-darwin'));
  assert.equal(previewEnv.APPLE_ID, 'someone', 'the caller environment is unchanged');
});

test('Windows installs per user, bootstraps WebView2 and links the C++ runtime statically', () => {
  const plan = buildPlan('windows-x86_64', { ...previewEnv, STATIC_VCRUNTIME: 'false' }, 'win32', 'x64');
  assert.equal(plan.env.STATIC_VCRUNTIME, 'true');
  assert.deepEqual(config(plan).bundle.windows.webviewInstallMode, { type: 'downloadBootstrapper', silent: true });
  assert.equal(config(plan).bundle.windows.nsis.installMode, 'currentUser');
  assert.equal(config(plan).bundle.windows.signCommand, undefined);
  assert.equal(buildPlan('linux-x86_64', { STATIC_VCRUNTIME: 'false' }, 'linux', 'x64').env.STATIC_VCRUNTIME, 'false');
});

test('production mode fails closed on macOS and Windows without signing credentials', () => {
  assert.throws(() => macosSigning({}), /Developer ID signing and notarization/);
  assert.throws(() => buildPlan('darwin-aarch64', { PATH: 'p' }, 'darwin', 'arm64'), /Developer ID signing and notarization/);
  assert.throws(() => windowsSigning({}), /Authenticode signing/);
  assert.throws(() => buildPlan('windows-x86_64', { PATH: 'p' }, 'win32', 'x64'), /Authenticode signing/);
  assert.throws(() => windowsSigning({ ALLOW_UNSIGNED_MACOS: 'true' }), /Authenticode signing/);
  assert.deepEqual(macosSigning({ ALLOW_UNSIGNED_MACOS: 'true' }), { mode: 'adhoc', identity: '-' });
  assert.deepEqual(macosSigning({ VENKY_ALLOW_UNSIGNED: 'true' }), { mode: 'adhoc', identity: '-' });
  assert.deepEqual(windowsSigning({ VENKY_ALLOW_UNSIGNED: 'true' }), { mode: 'unsigned' });
});

test('Windows Authenticode signing uses HTTPS timestamp and avoids passing password on CLI args', async () => {
  assert.equal(WINDOWS_TIMESTAMP_URL, 'https://timestamp.digicert.com');
  assert.doesNotMatch(WINDOWS_SIGN_SCRIPT, /(?:^|\s)\/p(?:\s|$)/);
  assert.match(WINDOWS_SIGN_SCRIPT, /\$env:WINDOWS_CERT_PASSWORD/);
  assert.match(WINDOWS_SIGN_SCRIPT, /Remove\(\$cert\)/);
  assert.throws(() => windowsSigning({ WINDOWS_CERT_PFX: 'secret-pfx' }), /both WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD/);
  assert.throws(() => windowsSigning({ WINDOWS_CERT_PASSWORD: 'secret-password' }), /both WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD/);
  const signedEnv = { WINDOWS_CERT_PFX: 'cGZ4', WINDOWS_CERT_PASSWORD: 'secret-password', PATH: 'p' };
  for (const target of ['windows-x86_64', 'windows-aarch64']) {
    const arch = target === 'windows-aarch64' ? 'arm64' : 'x64';
    const plan = buildPlan(target, signedEnv, 'win32', arch);
    assert.equal(plan.signing.mode, 'authenticode');
    assert.equal(plan.env.WINDOWS_CERT_PFX, undefined);
    assert.equal(plan.env.WINDOWS_CERT_PASSWORD, 'secret-password');
    const signCommand = config(plan).bundle.windows.signCommand;
    assert.equal(signCommand.cmd, process.execPath);
    assert.deepEqual(signCommand.args.slice(-2), ['--sign-windows', '%1']);
    assert.ok(!plan.args.join(' ').includes('secret-password'));
    assert.ok(!plan.args.join(' ').includes('cGZ4'));
  }
  const linux = buildPlan('linux-x86_64', signedEnv, 'linux', 'x64');
  assert.equal(linux.env.WINDOWS_CERT_PFX, undefined);
  assert.equal(linux.env.WINDOWS_CERT_PASSWORD, undefined);
  const mac = buildPlan('darwin-aarch64', { ...signedEnv, VENKY_ALLOW_UNSIGNED: 'true' }, 'darwin', 'arm64');
  assert.equal(mac.env.WINDOWS_CERT_PFX, undefined);
  assert.equal(mac.env.WINDOWS_CERT_PASSWORD, undefined);
  const psCheck = await readFile(new URL('./check-windows.ps1', import.meta.url), 'utf8');
  assert.match(psCheck, /\$env:VENKY_ALLOW_UNSIGNED -eq 'true'/);
  assert.match(psCheck, /throw "Windows \$arch \$Label failed Authenticode verification: \$status"/);
  const macCheck = await readFile(new URL('./check-macos.sh', import.meta.url), 'utf8');
  assert.match(macCheck, /VENKY_ALLOW_UNSIGNED:-false/);
  assert.match(macCheck, /PUBLISHING:-true/);
});

test('signingEnvironment reads valid key files, preserves minisign keys, and rejects bad paths', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'venky-key-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const keyText = 'untrusted comment: minisign secret key\nRWQf6LRCGA9i53mlYecO4IzT51TGPpvWucNSCh1CBM0QTaLn73Y7GFO3\n';
  const keyFile = join(dir, 'tauri.key');
  const emptyFile = join(dir, 'empty.key');
  await writeFile(keyFile, keyText);
  await writeFile(emptyFile, '  \n');

  assert.equal((await signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: keyFile })).TAURI_SIGNING_PRIVATE_KEY, keyText.trim());
  assert.equal((await signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: keyText })).TAURI_SIGNING_PRIVATE_KEY, keyText.trim());
  const b64Key = Buffer.from(keyText).toString('base64');
  assert.equal((await signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: b64Key })).TAURI_SIGNING_PRIVATE_KEY, b64Key);
  await assert.rejects(() => signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: emptyFile }), /file is empty/);
  await assert.rejects(() => signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: join(dir, 'missing.key') }), /Invalid TAURI_SIGNING_PRIVATE_KEY/);
  await assert.rejects(() => signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: dir }), /Invalid TAURI_SIGNING_PRIVATE_KEY/);
  await assert.rejects(() => signingEnvironment({ TAURI_SIGNING_PRIVATE_KEY: 'not-a-key-or-path' }), /Invalid TAURI_SIGNING_PRIVATE_KEY/);
});

test('Linux bundles the external-link helper without changing Mac or Windows bundles', () => {
  const expected = { linux: { appimage: { files: { '/usr/bin/xdg-open': '/usr/bin/xdg-open' } } } };
  assert.deepEqual(appImageBundleOptions('linux-x86_64'), expected);
  assert.deepEqual(appImageBundleOptions('linux-aarch64'), expected);
  assert.deepEqual(config(buildPlan('linux-x86_64', previewEnv, 'linux', 'x64')).bundle.linux, expected.linux);
  assert.deepEqual(appImageBundleOptions('darwin-aarch64'), {});
  assert.equal(config(buildPlan('windows-x86_64', previewEnv, 'win32', 'x64')).bundle.linux, undefined);
});

test('macOS preview mode falls back to an ad-hoc signature and drops partial Apple credentials', () => {
  const plan = buildPlan('darwin-aarch64', { APPLE_ID: 'someone', VENKY_ALLOW_UNSIGNED: 'true', PATH: 'p' }, 'darwin', 'arm64');
  assert.equal(plan.signing.mode, 'adhoc');
  assert.equal(plan.env.APPLE_SIGNING_IDENTITY, '-');
  assert.equal(plan.env.APPLE_ID, undefined);
  assert.equal(config(plan).bundle.macOS.signingIdentity, '-');
  assert.ok(plan.args.includes('app,dmg'));
});

test('Developer ID signing requires a real identity and notarization credentials', () => {
  const identity = 'Developer ID Application: Example (TEAM123)';
  assert.throws(() => macosSigning({ APPLE_SIGNING_IDENTITY: 'Apple Development: Someone' }), /Developer ID/);
  assert.throws(() => macosSigning({ APPLE_SIGNING_IDENTITY: identity }), /notarized/);
  assert.deepEqual(macosSigning({ APPLE_SIGNING_IDENTITY: identity, APPLE_API_KEY: 'k', APPLE_API_ISSUER: 'i', APPLE_API_KEY_PATH: '/k.p8' }), { mode: 'developer-id', identity });
  assert.deepEqual(macosNotaryArgs({ APPLE_API_KEY: 'k', APPLE_API_ISSUER: 'i', APPLE_API_KEY_PATH: '/k.p8' }), ['--key', '/k.p8', '--key-id', 'k', '--issuer', 'i']);
  assert.deepEqual(macosNotaryArgs({ APPLE_ID: 'a', APPLE_PASSWORD: 'p', APPLE_TEAM_ID: 't' }), ['--apple-id', 'a', '--password', 'p', '--team-id', 't']);
  assert.throws(() => macosNotaryArgs({}), /notarization credentials/);
  const plan = buildPlan('darwin-aarch64', { APPLE_SIGNING_IDENTITY: identity, APPLE_ID: 'a', APPLE_PASSWORD: 'p', APPLE_TEAM_ID: 't' }, 'darwin', 'arm64');
  assert.equal(plan.signing.mode, 'developer-id');
  assert.equal(plan.env.APPLE_ID, 'a');
});

test('stapleTicket retries on propagation lag and fails loudly if still unavailable', async () => {
  const calls = [];
  let stapled = false;
  await stapleTicket('/tmp/app.dmg', 3, {
    runSync: (_cmd, args) => {
      calls.push(args[1]);
      if (args[1] === 'validate') return { status: stapled ? 0 : 1 };
      if (calls.filter(c => c === 'staple').length === 2) { stapled = true; return { status: 0 }; }
      return { status: 65 };
    },
    wait: async () => {},
  });
  assert.deepEqual(calls, ['validate', 'staple', 'validate', 'staple', 'validate']);

  await assert.rejects(
    stapleTicket('/tmp/app.dmg', 2, { runSync: () => ({ status: 65 }), wait: async () => {} }),
    /stapling failed/,
  );
});

test('the build selects the exact versioned bundle Tauri produced', () => {
  for (const [target, file] of [['windows-x86_64', 'VENKY Code_1.2.3_x64-setup.exe'], ['linux-x86_64', 'VENKY Code_1.2.3_amd64.AppImage'], ['darwin-aarch64', 'VENKY Code_1.2.3_aarch64.dmg'], ['darwin-x86_64', 'VENKY Code_1.2.3_x64.dmg']]) {
    assert.equal(builtArtifact([file, file.replace('1.2.3', '1.2.2')], '1.2.3', target), file);
    assert.throws(() => builtArtifact([file], '1.2.4', target), /did not produce/);
  }
});

test('checksum sidecars use the sha256sum format', () => {
  assert.equal(checksumLine('a'.repeat(64), 'VENKY-Linux-x86_64.AppImage'), `${'a'.repeat(64)}  VENKY-Linux-x86_64.AppImage\n`);
  assert.throws(() => checksumLine('nothex', 'x'), /SHA-256/);
});

test('Tauri passes the inventory runner through as one argument', () => {
  const runner = '/some path/build-with-inventory';
  const plan = buildPlan('linux-x86_64', { VENKY_AUDITABLE_RUNNER: runner }, 'linux', 'x64');
  assert.deepEqual(plan.args.slice(0, 3), ['build', '--runner', runner]);
  assert.ok(!buildPlan('linux-x86_64', {}, 'linux', 'x64').args.includes('--runner'));
});
