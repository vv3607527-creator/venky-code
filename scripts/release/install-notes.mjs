// The "Installing" section of a release's notes.
//
//   node scripts/release/install-notes.mjs [--signed]
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function macosNote(signed) {
  return signed
    ? 'This build is signed and notarized.'
    : 'Test only. Developer ID signing and notarization are required before distribution.';
}

/// The whole "Installing" section, for a signed or an unsigned release.
export function installNotes({ signed = false } = {}) {
  return [
    '## Installing',
    '',
    '- **macOS (Apple silicon):** open `VENKY-macOS-arm64.dmg` and drag VENKY Code to Applications. ' + macosNote(signed),
    '- **macOS (Intel):** the same, with `VENKY-macOS-x64.dmg`.',
    '- **Windows x64:** run `VENKY-Windows-x64-setup.exe`. If SmartScreen warns about an unknown publisher, choose **More info > Run anyway**.',
    '- **Windows arm64:** run `VENKY-Windows-arm64-setup.exe` (same SmartScreen step).',
    '- **Linux x64:** `chmod +x VENKY-Linux-x86_64.AppImage` and run it.',
    '- **Linux arm64:** `chmod +x VENKY-Linux-aarch64.AppImage` and run it.',
    '- **Any of the above, from a terminal:** `npx venky` downloads, verifies and installs the right build.',
    '',
    'Each file has a `.sha256` checksum beside it. Installed copies update themselves from this page. Build from source: see CONTRIBUTING.md.',
    '',
  ].join('\n');
}

function main() {
  const signed = process.argv.slice(2).includes('--signed');
  process.stdout.write(installNotes({ signed }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
