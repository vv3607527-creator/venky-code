import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installNotes } from './install-notes.mjs';

test('ad hoc builds are test-only and never suggest bypassing Gatekeeper', () => {
  assert.match(installNotes(), /Test only/);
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
  ]) {
    assert.equal(notes.split(asset).length - 1, 1, asset);
  }
});

test('the test-only designation applies to the whole macOS section', () => {
  assert.match(installNotes(), /macOS.*Test only/);
  assert.doesNotMatch(installNotes({ signed: true }), /Test only/);
});
