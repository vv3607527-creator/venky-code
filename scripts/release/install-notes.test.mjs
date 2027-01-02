import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { installNotes } from './install-notes.mjs';

test('ad hoc builds are test-only and never suggest bypassing Gatekeeper', () => {
  assert.match(installNotes(), /Test only/);
  assert.match(installNotes(), /preview \/ unsigned/i);
  assert.doesNotMatch(installNotes(), /xattr|Open Anyway|signs it locally/);
});

test('a notarized build does not ask for the workaround', () => {
  const notes = installNotes({ signed: true });
  assert.doesNotMatch(notes, /xattr/);
  assert.doesNotMatch(notes, /Open Anyway/);
  assert.match(notes, /signed and notarized/);
});

test('every published asset is named once', () => {
  const notes = installNotes();
  for (const asset of [
    'VENKY-macOS-arm64.dmg',
    'VENKY-macOS-x64.dmg',
    'VENKY-Windows-x64-setup.exe',
    'VENKY-Windows-arm64-setup.exe',
    'VENKY-Linux-x86_64.AppImage',
    'VENKY-Linux-aarch64.AppImage',
    'VENKY-Android-arm64.apk',
  ]) {
    assert.equal(notes.split(asset).length - 1, 1, asset);
  }
});

test('the test-only designation applies to the whole macOS section', () => {
  assert.match(installNotes(), /macOS.*Test only/);
  assert.doesNotMatch(installNotes({ signed: true }), /Test only/);
});

test('Windows and Android signing flags toggle preview warnings accurately', () => {
  const unsigned = installNotes();
  assert.match(unsigned, /Windows x64:.*Preview \/ unsigned.*SmartScreen/i);
  assert.match(unsigned, /Android \(ARM64\):.*sideload.*Preview \/ unsigned.*sha256sum -c/i);

  const winSigned = installNotes({ windowsSigned: true });
  assert.match(winSigned, /Windows x64:.*Authenticode signed/);
  assert.match(winSigned, /Windows arm64:.*Authenticode signed/);
  assert.doesNotMatch(winSigned, /SmartScreen/);
  assert.match(winSigned, /Android \(ARM64\):.*Preview \/ unsigned/);

  const androidSigned = installNotes({ androidSigned: true });
  assert.match(androidSigned, /Android \(ARM64\):.*Release-signed/);
  assert.doesNotMatch(androidSigned, /development key/);

  const cli = execFileSync(process.execPath, [fileURLToPath(new URL('./install-notes.mjs', import.meta.url)), '--signed', '--windows-signed', '--android-signed'], { encoding: 'utf8' });
  assert.doesNotMatch(cli, /preview \/ unsigned/i);
  assert.match(cli, /signed and notarized/);
  assert.match(cli, /Authenticode signed/);
  assert.match(cli, /Release-signed/);
  assert.match(cli, /`npx venky-code`/);
  assert.doesNotMatch(cli, /`npx venky`/);
});
