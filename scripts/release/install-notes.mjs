// The "Installing" section of a release's notes.
//
//   node scripts/release/install-notes.mjs [--signed]
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/// What a macOS user is told before the app opens for the first time.
export function macosNote(signed) {
  if (signed) {
    return 'This build is signed and notarized.';
  }
  return [
    'This build has an ad-hoc signature and has no Apple notarization. macOS may block launch.',
    '  After verifying the publisher and checksum, use Apple’s [Open Anyway instructions](https://support.apple.com/en-us/102445) if the option appears.',
    '  If macOS or your organization blocks the app, stop installation.',
  ].join('\n');
}

/// The whole "Installing" section, for a signed or an unsigned release.
export function installNotes({ signed = false } = {}) {
  return [
    '## Installing',
    '',
    '- **macOS (Apple silicon):** open `VENKY-macOS-arm64.dmg` and drag VENKY Code to Applications. ' + macosNote(signed),
    '- **macOS (Intel):** the same, with `VENKY-macOS-x64.dmg`.',
    '- **Windows x64:** verify the SHA-256 for `VENKY-Windows-x64-setup.exe`. The installer is unsigned and Windows may block it.',
    '- **Windows arm64:** verify the SHA-256 for `VENKY-Windows-arm64-setup.exe`. The installer is unsigned and Windows may block it.',
    '- **Linux x64:** `chmod +x VENKY-Linux-x86_64.AppImage` and run it.',
    '- **Linux arm64:** `chmod +x VENKY-Linux-aarch64.AppImage` and run it.',
    '',
    'Each installer has a `.sha256` checksum beside it. Automatic updates and installation through the npm CLI are disabled. See CONTRIBUTING.md to build from source.',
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
