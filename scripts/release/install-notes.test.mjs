import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installNotes, macosNote } from './install-notes.mjs';

test('an ad-hoc macOS build points to Apple’s per-app instructions', () => {
  const notes = installNotes();
  assert.doesNotMatch(notes, /xattr|spctl/);
  assert.match(notes, /ad-hoc signature/);
  assert.match(notes, /Open Anyway/);
  assert.match(notes, /support\.apple\.com\/en-us\/102445/);
});

test('a notarized build does not ask for the workaround', () => {
  const notes = installNotes({ signed: true });
  assert.doesNotMatch(notes, /xattr/);
  assert.doesNotMatch(notes, /Open Anyway/);
  assert.match(notes, /signed and notarized/);
});

test('both builds describe the disabled updater and npm installer', () => {
  for (const notes of [installNotes(), installNotes({ signed: true })]) {
    assert.match(notes, /Automatic updates and installation through the npm CLI are disabled/);
  }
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

test('every line of the macOS note stays inside its list item', () => {
  for (const line of macosNote(false).split('\n').slice(1)) {
    assert.ok(line === '' || line.startsWith('  '), JSON.stringify(line));
  }
});
