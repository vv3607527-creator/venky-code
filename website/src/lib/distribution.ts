// Where VENKY Code lives. Builds are published on GitHub Releases.
// Update signingNotice only after production Apple Developer ID, Windows Authenticode,
// and Android release keystore signing are configured for release tags.
const repoUrl = 'https://github.com/vv3607527-creator/venky-code';

export const project = {
  repo: repoUrl,
  clone: `${repoUrl}.git`,
  releases: `${repoUrl}/releases/latest`,
  allReleases: `${repoUrl}/releases`,
  issues: `${repoUrl}/issues`,
  security: `${repoUrl}/security/policy`,
  upstream: 'https://github.com/aicodeking/pandacode',
};

// Direct downloads: release assets keep these names, so /releases/latest/download/ always
// points at the newest build. Each has a matching .sha256 beside it.
const latest = `${repoUrl}/releases/latest/download`;
export const platformDownloads = [
  { label: 'macOS', detail: 'Apple silicon', href: `${latest}/VENKY-macOS-arm64.dmg` },
  { label: 'macOS', detail: 'Intel', href: `${latest}/VENKY-macOS-x64.dmg` },
  { label: 'Windows', detail: 'x64', href: `${latest}/VENKY-Windows-x64-setup.exe` },
  { label: 'Windows', detail: 'arm64', href: `${latest}/VENKY-Windows-arm64-setup.exe` },
  { label: 'Linux', detail: 'x86_64', href: `${latest}/VENKY-Linux-x86_64.AppImage` },
  { label: 'Linux', detail: 'aarch64', href: `${latest}/VENKY-Linux-aarch64.AppImage` },
] as const;

export const distribution = {
  platforms: 'macOS · Windows · Linux',
  hasNote: true,
  requirements: 'Apple silicon or Intel · macOS 12+',
  signingNotice: 'Preview builds are ad-hoc signed / unsigned (not yet Apple notarized).',
  cliInstallNote: 'CLI installer (`npx venky-code`) is pending npm publication.',
};
