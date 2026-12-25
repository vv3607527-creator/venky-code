// The "Installing" section of a release's notes.
//
//   node scripts/release/install-notes.mjs [--signed] [--windows-signed] [--android-signed]
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function macosNote(signed) {
  return signed
    ? 'This build is signed and notarized.'
    : 'Test only (preview / unsigned). Developer ID signing and notarization are required before distribution.';
}

export function windowsNote(signed) {
  return signed
    ? 'Authenticode signed.'
    : 'Preview / unsigned. If SmartScreen warns about an unknown publisher, choose **More info > Run anyway**.';
}

export function androidNote(signed) {
  return signed
    ? 'Release-signed.'
    : 'Preview / unsigned (signed with a development key until the release keystore is configured).';
}

/// The whole "Installing" section, reflecting each platform's signing state.
export function installNotes({ signed = false, windowsSigned = false, androidSigned = false } = {}) {
  return [
    '## Installing',
    '',
    '- **macOS (Apple silicon):** open `VENKY-macOS-arm64.dmg` and drag VENKY Code to Applications. ' + macosNote(signed),
    '- **macOS (Intel):** the same, with `VENKY-macOS-x64.dmg`.',
    '- **Windows x64:** run `VENKY-Windows-x64-setup.exe`. ' + windowsNote(windowsSigned),
    '- **Windows arm64:** run `VENKY-Windows-arm64-setup.exe`. ' + (windowsSigned ? 'Authenticode signed.' : 'Preview / unsigned (same SmartScreen step).'),
    '- **Linux x64:** `chmod +x VENKY-Linux-x86_64.AppImage` and run it.',
    '- **Linux arm64:** `chmod +x VENKY-Linux-aarch64.AppImage` and run it.',
    '- **Android (ARM64):** sideload `VENKY-Android-arm64.apk`. ' + androidNote(androidSigned) + ' Enable **Install unknown apps** for your browser or file manager, verify the SHA-256 checksum against its `.sha256` sidecar (for example `sha256sum -c`), and install.',
    '- **Any desktop above, from a terminal:** `npx venky-code` downloads, verifies and installs the right build.',
    '',
    'Each file has a `.sha256` checksum beside it. Installed desktop copies update themselves from this page. Build from source: see CONTRIBUTING.md.',
    '',
  ].join('\n');
}

function main() {
  const args = new Set(process.argv.slice(2));
  process.stdout.write(installNotes({
    signed: args.has('--signed'),
    windowsSigned: args.has('--windows-signed'),
    androidSigned: args.has('--android-signed'),
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
