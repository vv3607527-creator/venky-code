// Builds one desktop installer on its native OS and copies it to
// release/<version>/ under its stable GitHub Release asset name, with a
// SHA-256 sidecar. Nothing is uploaded; .github/workflows/release.yml does that.
//
//   node scripts/release/build.mjs [darwin-aarch64|darwin-x86_64|windows-x86_64|windows-aarch64|linux-x86_64|linux-aarch64]
//
// Signing is required by default (production mode). Developer ID + notarization
// is required on macOS unless VENKY_ALLOW_UNSIGNED=true or ALLOW_UNSIGNED_MACOS=true;
// WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD are required on Windows unless
// VENKY_ALLOW_UNSIGNED=true. Linux builds are unsigned. With TAURI_SIGNING_PRIVATE_KEY
// (the release workflow's secret) the build also produces the signed update file and
// its `.sig` for the in-app updater.
import { existsSync, readdirSync } from 'node:fs';
import { readFile, writeFile, mkdir, copyFile, readdir, readlink, mkdtemp, rmdir, rm, chmod, symlink } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { root, version, json, run, digest, targetConfig, hostTarget, appImageBundleOptions, releaseDirectory } from './common.mjs';
import { repackAppImage } from './appimage.mjs';

const THIS_FILE = fileURLToPath(import.meta.url);
export const WINDOWS_TIMESTAMP_URL = 'https://timestamp.digicert.com';

// Never forwarded to the build: leftovers of the old license check in a developer
// shell must not change the output.
const STRIPPED = /^VENKYCODE_(LICENSE|UPDATE)_PUBLIC_KEY$/;

function isPreviewMode(env, { allowMacosAlias = false } = {}) {
  return env.VENKY_ALLOW_UNSIGNED === 'true' || (allowMacosAlias && env.ALLOW_UNSIGNED_MACOS === 'true');
}

export function macosSigning(env) {
  const identity = env.APPLE_SIGNING_IDENTITY?.trim();
  if (!identity || identity === '-') {
    if (isPreviewMode(env, { allowMacosAlias: true })) return { mode: 'adhoc', identity: '-' };
    throw new Error('macOS production builds require Developer ID signing and notarization. Set APPLE_SIGNING_IDENTITY and notarization credentials, or set VENKY_ALLOW_UNSIGNED=true (or ALLOW_UNSIGNED_MACOS=true) for an explicit preview build.');
  }
  if (!identity.startsWith('Developer ID Application:')) throw new Error('APPLE_SIGNING_IDENTITY must be a "Developer ID Application: ..." certificate, or unset in preview mode.');
  const complete = names => names.every(name => env[name]?.trim());
  if (!complete(['APPLE_API_KEY', 'APPLE_API_ISSUER', 'APPLE_API_KEY_PATH']) && !complete(['APPLE_ID', 'APPLE_PASSWORD', 'APPLE_TEAM_ID'])) {
    throw new Error('Developer ID builds must be notarized: set APPLE_API_KEY, APPLE_API_ISSUER and APPLE_API_KEY_PATH, or APPLE_ID, APPLE_PASSWORD and APPLE_TEAM_ID.');
  }
  return { mode: 'developer-id', identity };
}

export function macosNotaryArgs(env) {
  if (['APPLE_API_KEY', 'APPLE_API_ISSUER', 'APPLE_API_KEY_PATH'].every(name => env[name]?.trim())) {
    return ['--key', env.APPLE_API_KEY_PATH.trim(), '--key-id', env.APPLE_API_KEY.trim(), '--issuer', env.APPLE_API_ISSUER.trim()];
  }
  if (['APPLE_ID', 'APPLE_PASSWORD', 'APPLE_TEAM_ID'].every(name => env[name]?.trim())) {
    return ['--apple-id', env.APPLE_ID.trim(), '--password', env.APPLE_PASSWORD, '--team-id', env.APPLE_TEAM_ID.trim()];
  }
  throw new Error('Missing macOS notarization credentials.');
}

export function windowsSigning(env) {
  const hasPfx = Boolean(env.WINDOWS_CERT_PFX?.trim());
  const hasPassword = typeof env.WINDOWS_CERT_PASSWORD === 'string' && env.WINDOWS_CERT_PASSWORD.length > 0;
  if (!hasPfx && !hasPassword) {
    if (isPreviewMode(env)) return { mode: 'unsigned' };
    throw new Error('Windows production builds require Authenticode signing. Set WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD, or set VENKY_ALLOW_UNSIGNED=true for an explicit preview build.');
  }
  if (!hasPfx || !hasPassword) throw new Error('Windows Authenticode signing requires both WINDOWS_CERT_PFX and WINDOWS_CERT_PASSWORD.');
  return { mode: 'authenticode' };
}

function withoutApple(env) {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith('APPLE_')));
}

function withoutWindowsSigning(env) {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !/^WINDOWS_CERT_|^VENKY_WINDOWS_PFX_PATH$/.test(name)));
}

function isRawTauriKey(value) {
  if (value.startsWith('untrusted comment:')) return true;
  if (/\s/.test(value)) return false;
  if (!/^[A-Za-z0-9+/=_-]+$/.test(value)) return false;
  return Buffer.from(value, 'base64').toString('utf8').startsWith('untrusted comment:');
}

// `tauri build` accepts either the key or a path to it; `tauri signer sign` needs
// the key itself.
export async function signingEnvironment(env) {
  const key = env.TAURI_SIGNING_PRIVATE_KEY?.trim();
  if (!key) return env;
  if (key.includes('\n') || key.includes('\r')) {
    if (!key.startsWith('untrusted comment:')) {
      throw new Error('TAURI_SIGNING_PRIVATE_KEY text is not a valid minisign private key.');
    }
    return { ...env, TAURI_SIGNING_PRIVATE_KEY: key };
  }
  try {
    const content = (await readFile(key, 'utf8')).trim();
    if (!content) throw new Error('TAURI_SIGNING_PRIVATE_KEY file is empty.');
    return { ...env, TAURI_SIGNING_PRIVATE_KEY: content };
  } catch (error) {
    if (error.code === 'ENOENT' && isRawTauriKey(key)) return { ...env, TAURI_SIGNING_PRIVATE_KEY: key };
    if (error.code === 'ENAMETOOLONG' && isRawTauriKey(key)) return { ...env, TAURI_SIGNING_PRIVATE_KEY: key };
    if (error.message === 'TAURI_SIGNING_PRIVATE_KEY file is empty.') throw error;
    throw new Error(`Invalid TAURI_SIGNING_PRIVATE_KEY path or value (${error.code ?? 'error'}). Pass a readable key file path or a minisign private key.`);
  }
}

export function buildPlan(releaseTarget, inherited, platform = process.platform, arch = process.arch) {
  const config = targetConfig(releaseTarget);
  if (platform !== config.platform || arch !== config.arch) throw new Error(`Build ${releaseTarget} on its native ${config.platform}/${config.arch} host.`);
  const base = Object.fromEntries(Object.entries(inherited).filter(([name]) => !STRIPPED.test(name)));
  // Update files need the signing key; local builds without it skip them.
  const shared = { createUpdaterArtifacts: Boolean(base.TAURI_SIGNING_PRIVATE_KEY?.trim()), ...appImageBundleOptions(releaseTarget) };
  const cargoTarget = { CARGO_TARGET_DIR: resolve(root, 'src-tauri/target') };
  if (releaseTarget.startsWith('darwin-')) {
    const signing = macosSigning(base);
    const cleaned = withoutWindowsSigning(base);
    const env = signing.mode === 'adhoc' ? withoutApple(cleaned) : cleaned;
    return plan(config, { ...env, ...cargoTarget, APPLE_SIGNING_IDENTITY: signing.identity }, signing.mode, { ...shared, macOS: { signingIdentity: signing.identity } });
  }
  // Neither Windows nor Linux uses Apple credentials, even if a shell has them.
  const env = { ...withoutApple(base), ...cargoTarget };
  if (releaseTarget.startsWith('windows-')) {
    const signing = windowsSigning(base);
    // Keep WINDOWS_CERT_PFX out of the child env; main() decodes it to a temp PFX file.
    const { WINDOWS_CERT_PFX: _pfx, ...winEnv } = env;
    const windows = { webviewInstallMode: { type: 'downloadBootstrapper', silent: true }, nsis: { installMode: 'currentUser' } };
    if (signing.mode === 'authenticode') {
      windows.signCommand = { cmd: process.execPath, args: [THIS_FILE, '--sign-windows', '%1'] };
    } else {
      delete winEnv.WINDOWS_CERT_PASSWORD;
      delete winEnv.VENKY_WINDOWS_PFX_PATH;
    }
    // A local STATIC_VCRUNTIME=false must not produce an installer that only
    // starts on machines with the Visual C++ redistributable installed.
    return plan(config, { ...winEnv, STATIC_VCRUNTIME: 'true' }, signing.mode, { ...shared, windows });
  }
  return plan(config, withoutWindowsSigning(env), 'unsigned', shared);
}

function plan(config, env, mode, bundle) {
  return { env, signing: { mode }, updater: bundle.createUpdaterArtifacts, args: ['build', ...(env.VENKY_AUDITABLE_RUNNER ? ['--runner', env.VENKY_AUDITABLE_RUNNER] : []), '--target', config.triple, '--bundles', config.bundles, '--config', JSON.stringify({ bundle })] };
}

export function builtArtifact(names, releaseVersion, releaseTarget) {
  const expected = targetConfig(releaseTarget).built(version(releaseVersion));
  if (!names.includes(expected)) throw new Error(`Tauri did not produce ${expected}.`);
  return expected;
}

export function checksumLine(sha256, filename) {
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error('Invalid SHA-256 digest.');
  return `${sha256}  ${filename}\n`;
}

function findSigntool(arch = process.arch) {
  const onPath = spawnSync('where.exe', ['signtool.exe'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (onPath.status === 0) {
    const first = onPath.stdout.split(/\r?\n/).map(line => line.trim()).find(Boolean);
    if (first && existsSync(first)) return first;
  }
  const kitsRoot = join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Windows Kits', '10', 'bin');
  if (!existsSync(kitsRoot)) return null;
  const preferred = arch === 'arm64' ? ['arm64', 'x64', 'x86'] : ['x64', 'arm64', 'x86'];
  const versions = readdirSync(kitsRoot).filter(name => /^\d+\.\d+/.test(name)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const ver of versions) {
    for (const dir of preferred) {
      const candidate = join(kitsRoot, ver, dir, 'signtool.exe');
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

export const WINDOWS_SIGN_SCRIPT = `
$ErrorActionPreference = 'Stop'
$flags = [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::UserKeySet -bor [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::PersistKeySet
$collection = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2Collection
$collection.Import($env:VENKY_WINDOWS_PFX_PATH, $env:WINDOWS_CERT_PASSWORD, $flags)
$signingCerts = @($collection | Where-Object { $_.HasPrivateKey })
if ($signingCerts.Count -eq 0) { throw 'Windows PFX contains no certificate with a private key.' }
$leaf = $signingCerts[0]
$thumb = $leaf.Thumbprint
$store = New-Object System.Security.Cryptography.X509Certificates.X509Store('My', 'CurrentUser')
$store.Open('ReadWrite')
$existed = $store.Certificates.Find('FindByThumbprint', $thumb, $false).Count -gt 0
try {
  if (-not $existed) { $store.Add($leaf) }
  & $env:VENKY_SIGNTOOL_PATH sign /sha1 $thumb /s My /fd SHA256 /tr $env:VENKY_WINDOWS_TIMESTAMP_URL /td SHA256 $env:VENKY_SIGN_TARGET
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
  if (-not $existed) {
    $added = $store.Certificates.Find('FindByThumbprint', $thumb, $false)
    foreach ($cert in $added) { $store.Remove($cert) }
  }
  $store.Close()
  foreach ($cert in $collection) { $cert.Dispose() }
}
`.trim();

function findPowerShell() {
  for (const candidate of ['pwsh.exe', 'pwsh', 'powershell.exe']) {
    const check = spawnSync('where.exe', [candidate], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    if (check.status === 0) {
      const first = check.stdout.split(/\r?\n/).map(line => line.trim()).find(Boolean);
      if (first && existsSync(first)) return first;
    }
  }
  return null;
}

function signWindowsFile(targetFile) {
  if (!targetFile) throw new Error('Usage: build.mjs --sign-windows <file>');
  const pfxPath = process.env.VENKY_WINDOWS_PFX_PATH;
  const password = process.env.WINDOWS_CERT_PASSWORD;
  if (!pfxPath || !existsSync(pfxPath) || !password) throw new Error('Windows Authenticode signing environment is incomplete.');
  const signtool = findSigntool();
  if (!signtool) throw new Error('Could not find signtool.exe. Install the Windows SDK.');
  const shell = findPowerShell();
  if (!shell) throw new Error('Could not find PowerShell (pwsh.exe or powershell.exe) for certificate import.');
  const result = spawnSync(
    shell,
    ['-NoProfile', '-NonInteractive', '-Command', '-'],
    {
      input: `${WINDOWS_SIGN_SCRIPT}\n`,
      env: {
        ...process.env,
        VENKY_SIGNTOOL_PATH: signtool,
        VENKY_WINDOWS_TIMESTAMP_URL: WINDOWS_TIMESTAMP_URL,
        VENKY_SIGN_TARGET: targetFile,
      },
      stdio: ['pipe', 'inherit', 'inherit'],
    },
  );
  if (result.error || result.status !== 0) throw new Error(`Windows Authenticode signing failed${typeof result.status === 'number' ? ` (exit ${result.status})` : ''}.`);
}

async function checkVersions(releaseVersion) {
  const tauri = await json(resolve(root, 'src-tauri/tauri.conf.json'));
  const pkg = await json(resolve(root, 'package.json'));
  const cargo = await readFile(resolve(root, 'src-tauri/Cargo.toml'), 'utf8');
  if (tauri.version !== releaseVersion || pkg.version !== releaseVersion || !cargo.includes(`version = "${releaseVersion}"`)) {
    throw new Error('package.json, tauri.conf.json and Cargo.toml disagree on the version. Run npm run release:version first.');
  }
}

function verifyAdhocSignature(app) {
  const result = spawnSync('/usr/bin/codesign', ['--display', '--verbose=4', app], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const details = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status !== 0 || !/^Signature=adhoc\r?$/m.test(details) || /^Authority=/m.test(details)) throw new Error('Expected an ad-hoc macOS signature.');
}

// Tauri staples right after notarization, but Apple's ticket can take a while to
// propagate, and then that staple fails without failing the build. Staple again until
// the ticket is there; throw loudly if it still is not available after all attempts.
export async function stapleTicket(target, attempts = 10, { runSync = spawnSync, wait = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    if (runSync('xcrun', ['stapler', 'validate', target], { stdio: 'ignore' }).status === 0) return;
    if (attempt >= attempts) throw new Error(`Apple has no notarization ticket for ${target} yet; stapling failed.`);
    if (runSync('xcrun', ['stapler', 'staple', target], { stdio: 'inherit' }).status === 0) continue;
    await wait(30_000);
  }
}

async function verifyMacApp(app, mode) {
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
  if (mode === 'adhoc') return verifyAdhocSignature(app);
  await stapleTicket(app);
  await run('spctl', ['--assess', '--type', 'execute', '--verbose', app]);
}

async function verifyDmg(path, app, releaseVersion, mode) {
  await run('/usr/bin/hdiutil', ['verify', path, '-quiet']);
  const scratch = await mkdtemp(resolve(tmpdir(), 'venky-dmg-verify-'));
  const mount = resolve(scratch, 'volume');
  await mkdir(mount);
  let mounted = false;
  let appStapled = false;
  try {
    await run('/usr/bin/hdiutil', ['attach', path, '-readonly', '-nobrowse', '-noautoopen', '-mountpoint', mount, '-quiet']);
    mounted = true;
    if (await readlink(resolve(mount, 'Applications')) !== '/Applications') throw new Error('The disk image is missing its Applications shortcut.');
    const installed = resolve(mount, 'VENKY Code.app');
    await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', installed]);
    const installedVersion = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleShortVersionString', resolve(installed, 'Contents/Info.plist')], { encoding: 'utf8' }).trim();
    if (installedVersion !== releaseVersion || await digest(resolve(installed, 'Contents/MacOS/venky')) !== await digest(resolve(app, 'Contents/MacOS/venky'))) throw new Error('The disk image contains a different app build.');
    if (mode === 'developer-id') {
      appStapled = spawnSync('xcrun', ['stapler', 'validate', installed], { stdio: 'ignore' }).status === 0;
    }
  } finally {
    if (mounted) await run('/usr/bin/hdiutil', ['detach', mount, '-quiet']);
    // Only remove empty mount directories; never recursively delete a volume.
    await rmdir(mount); await rmdir(scratch);
  }
  return { appStapled };
}

async function repackMacArtifacts(dmgPath, appPath, updaterArchive, updater, tauriCli, env) {
  const stage = await mkdtemp(resolve(tmpdir(), 'venky-dmg-stage-'));
  try {
    await run('/usr/bin/ditto', [appPath, resolve(stage, 'VENKY Code.app')]);
    await symlink('/Applications', resolve(stage, 'Applications'));
    await run('/usr/bin/hdiutil', ['create', '-volname', 'VENKY Code', '-srcfolder', stage, '-ov', '-format', 'UDZO', dmgPath, '-quiet']);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
  if (updater) {
    await run('/usr/bin/tar', ['-czf', updaterArchive, '-C', resolve(appPath, '..'), 'VENKY Code.app']);
    await run(process.execPath, [tauriCli, 'signer', 'sign', updaterArchive], { env: await signingEnvironment(env) });
  }
}

async function ensureMacDmgStapled(dmgPath, env) {
  if (spawnSync('xcrun', ['stapler', 'validate', dmgPath], { stdio: 'ignore' }).status !== 0) {
    if (spawnSync('xcrun', ['stapler', 'staple', dmgPath], { stdio: 'inherit' }).status !== 0) {
      const submit = spawnSync('xcrun', ['notarytool', 'submit', dmgPath, ...macosNotaryArgs(env), '--wait'], { stdio: ['ignore', 'inherit', 'inherit'] });
      if (submit.error || submit.status !== 0) throw new Error('macOS DMG notarization failed.');
      await stapleTicket(dmgPath);
    } else {
      await stapleTicket(dmgPath, 3);
    }
  }
  await run('spctl', ['--assess', '--type', 'open', '--context', 'context:primary-signature', '--verbose', dmgPath]);
}

async function main() {
  if (process.argv[2] === '--sign-windows') {
    signWindowsFile(process.argv[3]);
    return;
  }
  const releaseTarget = process.argv[2] || process.env.RELEASE_TARGET || hostTarget();
  const config = targetConfig(releaseTarget);
  const releaseVersion = version((await json(resolve(root, 'src-tauri/tauri.conf.json'))).version);
  await checkVersions(releaseVersion);
  const build = buildPlan(releaseTarget, process.env);
  // Execute Node directly: npm.cmd is not an executable for spawn() on Windows.
  const tauriCli = resolve(root, 'node_modules/@tauri-apps/cli/tauri.js');
  let winSignDir = null;
  try {
    if (build.signing.mode === 'authenticode') {
      winSignDir = await mkdtemp(resolve(tmpdir(), 'venky-win-sign-'));
      const pfxPath = resolve(winSignDir, 'signing.pfx');
      const rawPfx = Buffer.from(process.env.WINDOWS_CERT_PFX.replace(/\s+/g, ''), 'base64');
      if (!rawPfx.length) throw new Error('WINDOWS_CERT_PFX decoded to an empty file.');
      await writeFile(pfxPath, rawPfx, { mode: 0o600 });
      build.env.VENKY_WINDOWS_PFX_PATH = pfxPath;
    }
    await run(process.execPath, [tauriCli, ...build.args], { env: build.env });
  } finally {
    if (winSignDir) await rm(winSignDir, { recursive: true, force: true });
  }
  const bundleRoot = resolve(root, 'src-tauri/target', config.triple, 'release/bundle');
  const bundleDir = resolve(bundleRoot, config.bundleDir);
  const source = resolve(bundleDir, builtArtifact(await readdir(bundleDir), releaseVersion, releaseTarget));
  if (releaseTarget.startsWith('darwin-')) {
    const app = resolve(bundleRoot, 'macos/VENKY Code.app');
    await verifyMacApp(app, build.signing.mode);
    const { appStapled } = await verifyDmg(source, app, releaseVersion, build.signing.mode);
    if (build.signing.mode === 'developer-id') {
      if (!appStapled) {
        const updaterArchive = resolve(bundleRoot, config.updater(releaseVersion));
        await repackMacArtifacts(source, app, updaterArchive, build.updater, tauriCli, build.env);
      }
      await ensureMacDmgStapled(source, build.env);
      const recheck = await verifyDmg(source, app, releaseVersion, build.signing.mode);
      if (!recheck.appStapled) throw new Error('The macOS app inside the DMG is missing its stapled notarization ticket.');
    }
  }
  if (releaseTarget.startsWith('linux-')) {
    // Drop the build host's Wayland libraries, let GDK_BACKEND be overridden (see
    // appimage.mjs), and sign the
    // final bytes again, since Tauri signed the image before this rebuild.
    await repackAppImage(source, { log: message => console.log(message) });
    if (build.updater) await run(process.execPath, [tauriCli, 'signer', 'sign', source], { env: await signingEnvironment(build.env) });
  }
  const output = releaseDirectory(releaseVersion);
  await mkdir(output, { recursive: true });
  const destination = resolve(output, config.asset);
  await copyFile(source, destination);
  if (releaseTarget.startsWith('linux-')) await chmod(destination, 0o755);
  await writeFile(`${destination}.sha256`, checksumLine(await digest(destination), config.asset));
  if (build.updater) {
    const updater = resolve(bundleRoot, config.updater(releaseVersion));
    if (config.updaterAsset !== config.asset) await copyFile(updater, resolve(output, config.updaterAsset));
    await copyFile(`${updater}.sig`, resolve(output, `${config.updaterAsset}.sig`));
  }
  console.log(`Built ${config.asset} (${build.signing.mode}) in ${output}. Nothing was uploaded.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
