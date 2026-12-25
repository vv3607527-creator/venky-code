// Downloads the latest VENKY Code release, verifies its Tauri updater (minisign)
// signature with node:crypto, and installs it. Zero dependencies.
import { createHash, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import { accessSync, constants, copyFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// plugins.updater.pubkey from src-tauri/tauri.conf.json (a test keeps them equal).
export const PUBKEY = 'dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDIxNjhBMjJBQTFERTE0NkQKUldSdEZONmhLcUpvSWZGTm5yRGNtZnU5dmJEVG14WTB0cE8wRnBPdGxyYVd4RzFwZDZ4OGlPYjcK';
export const BASE = 'https://github.com/vv3607527-creator/venky-code/releases/latest/download';
export const MAX_DOWNLOAD_BYTES = 250 * 1024 * 1024;
export const MAX_METADATA_BYTES = 64 * 1024;
export const ASSETS = {
  'darwin-arm64': 'VENKY-macOS-arm64.app.tar.gz',
  'darwin-x64': 'VENKY-macOS-x64.app.tar.gz',
  'win32-x64': 'VENKY-Windows-x64-setup.exe',
  'win32-arm64': 'VENKY-Windows-arm64-setup.exe',
  'linux-x64': 'VENKY-Linux-x86_64.AppImage',
  'linux-arm64': 'VENKY-Linux-aarch64.AppImage',
};

/** How each published build is named for people. */
const PLATFORMS = {
  'darwin-arm64': 'macOS Apple silicon',
  'darwin-x64': 'macOS Intel',
  'win32-x64': 'Windows x64',
  'win32-arm64': 'Windows arm64',
  'linux-x64': 'Linux x64',
  'linux-arm64': 'Linux arm64',
};

/** Every build a release publishes, named for people. */
export function supportedPlatforms() {
  return Object.keys(ASSETS).map(key => PLATFORMS[key]);
}

export function assetFor(platform = process.platform, arch = process.arch) {
  const asset = ASSETS[`${platform}-${arch}`];
  if (!asset) throw new Error(`VENKY Code has no build for ${platform}-${arch}. Supported: ${supportedPlatforms().join(', ')}.`);
  return asset;
}

const b64 = text => Buffer.from(text.trim(), 'base64');
const lines = buffer => buffer.toString('utf8').split('\n');
const SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const key = pk => createPublicKey({ key: Buffer.concat([SPKI_PREFIX, pk]), format: 'der', type: 'spki' });

/** Verify `data` against a Tauri `.sig` file (base64 of minisign text). Throws on any mismatch. */
export function verifyMinisign(data, sigFile, pubkey = PUBKEY) {
  if (typeof sigFile !== 'string' || !sigFile.trim()) throw new Error('Missing or empty signature.');
  const pubLines = lines(b64(pubkey));
  if (!pubLines[1]) throw new Error('Bad public key.');
  const pub = b64(pubLines[1]);
  const sigLines = lines(b64(sigFile));
  if (!sigLines[1]) throw new Error('Bad signature.');
  const sig = b64(sigLines[1]);
  if (pub.length !== 42 || pub.subarray(0, 2).toString() !== 'Ed') throw new Error('Bad public key.');
  if (sig.length !== 74) throw new Error('Bad signature.');
  const alg = sig.subarray(0, 2).toString();
  if (alg !== 'ED' && alg !== 'Ed') throw new Error('Unknown signature algorithm.');
  if (!pub.subarray(2, 10).equals(sig.subarray(2, 10))) throw new Error('Signature was made with a different key.');
  const pk = key(pub.subarray(10));
  const message = alg === 'ED' ? createHash('blake2b512').update(data).digest() : data;
  const raw = sig.subarray(10);
  if (!verify(null, message, pk, raw)) throw new Error('Signature does not match the download.');
  const prefix = 'trusted comment: ';
  if (!sigLines[2]?.startsWith(prefix)) throw new Error('Signature has no trusted comment.');
  const comment = Buffer.from(sigLines[2].slice(prefix.length));
  if (!verify(null, Buffer.concat([raw, comment]), pk, b64(sigLines[3] ?? ''))) throw new Error('Signature comment does not match.');
}

/** Verify `data` against a `.sha256` sidecar file. Throws on bad format, wrong filename, or mismatch. */
export function verifySha256(data, sidecarText, assetName) {
  const match = /^([a-fA-F0-9]{64})(?:[ \t]+\*?([^\r\n]+))?\r?\n?$/.exec(String(sidecarText ?? ''));
  if (!match) throw new Error(`Invalid SHA-256 sidecar format for ${assetName}.`);
  const [, expectedHex, listedName] = match;
  if (listedName !== undefined && listedName !== assetName) {
    throw new Error(`SHA-256 sidecar names ${listedName}, expected ${assetName}.`);
  }
  const actual = createHash('sha256').update(data).digest();
  const expected = Buffer.from(expectedHex.toLowerCase(), 'hex');
  if (!timingSafeEqual(actual, expected)) throw new Error('SHA-256 checksum does not match the download.');
}

function escapeExec(path) {
  if (/[\r\n]/.test(path)) throw new Error('Desktop entry path must not contain a line break.');
  const escaped = path.replace(/%/g, '%%');
  if (!/[\s"'\\`$<>&|~;*?#()]/.test(escaped)) return escaped;
  return `"${escaped.replace(/[\\"`$]/g, '\\$&')}"`;
}

function escapeIcon(path) {
  if (/[\r\n]/.test(path)) throw new Error('Desktop entry path must not contain a line break.');
  if (!/[\s"'\\]/.test(path)) return path;
  return `"${path.replace(/[\\"]/g, '\\$&')}"`;
}

export function desktopEntry(exec, icon) {
  return `[Desktop Entry]\nType=Application\nName=VENKY Code\nComment=Desktop app for coding agents\nExec=${escapeExec(exec)}\nIcon=${escapeIcon(icon)}\nTerminal=false\nCategories=Development;\nStartupWMClass=VENKY Code\n`;
}

/** Copies `source` to a sibling temp file, sets `mode`, and atomically renames over `target`. */
export function copyAtomic(source, target, mode) {
  const temp = join(dirname(target), `.venky-${process.pid}-${randomBytes(6).toString('hex')}.tmp`);
  try {
    copyFileSync(source, temp);
    chmodSync(temp, mode);
    renameSync(temp, target);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}

export const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export async function download(url, file, { maxBytes = MAX_DOWNLOAD_BYTES, maxRedirects = MAX_REDIRECTS, fetchImpl = fetch, allowNotFound = false, quiet = false } = {}) {
  let currentUrl = url;
  let response;
  for (let hops = 0; ; hops += 1) {
    let parsed;
    try { parsed = new URL(currentUrl); } catch { throw new Error(`Invalid download URL: ${currentUrl}`); }
    if (parsed.protocol !== 'https:') {
      throw new Error(`Refusing non-HTTPS download URL: ${currentUrl}`);
    }
    response = await fetchImpl(parsed.toString(), { redirect: 'manual' });
    if (REDIRECT_STATUSES.has(response.status)) {
      await response.body?.cancel?.().catch(() => {});
      if (hops >= maxRedirects) throw new Error(`Too many redirects (${maxRedirects}) for ${file}.`);
      const location = response.headers?.get?.('location');
      if (!location) throw new Error(`Redirect (${response.status}) missing Location header for ${file}.`);
      let next;
      try { next = new URL(location, parsed); } catch { throw new Error(`Invalid redirect URL for ${file}: ${location}`); }
      if (next.protocol !== 'https:') {
        throw new Error(`Refusing non-HTTPS redirect for ${file}: ${next.toString()}`);
      }
      currentUrl = next.toString();
      continue;
    }
    break;
  }
  if (response.url) {
    let finalUrl;
    try { finalUrl = new URL(response.url); } catch { throw new Error(`Invalid final download URL for ${file}.`); }
    if (finalUrl.protocol !== 'https:') {
      await response.body?.cancel?.().catch(() => {});
      throw new Error(`Refusing non-HTTPS redirect for ${file}: ${response.url}`);
    }
  }
  if (allowNotFound && response.status === 404) return null;
  if (!response.ok) throw new Error(`Download failed (${response.status}) for ${currentUrl}`);
  const contentLength = response.headers?.get?.('content-length');
  const total = contentLength ? Number(contentLength) : 0;
  if (Number.isFinite(total) && total > maxBytes) {
    await response.body?.cancel?.().catch(() => {});
    throw new Error(`Download for ${file} exceeds maximum allowed size (${maxBytes} bytes).`);
  }
  if (!response.body) throw new Error(`Download response for ${file} had no body.`);
  const reader = response.body.getReader();
  const chunks = [];
  let got = 0;
  let shown = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      got += chunk.length;
      if (got > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(`Download for ${file} exceeds maximum allowed size (${maxBytes} bytes).`);
      }
      chunks.push(chunk);
      if (quiet || (got - shown < 1e6 && (!total || got < total))) continue;
      shown = got;
      const mb = (got / 1e6).toFixed(1);
      process.stderr.write(`\rDownloading ${file}: ${mb} MB${total ? ` (${Math.floor(got / total * 100)}%)` : ''}`);
    }
  } finally {
    reader.releaseLock();
  }
  if (!quiet) process.stderr.write('\n');
  return Buffer.concat(chunks, got);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', ...options });
  if (result.error) throw result.error;
  return result;
}

function installMac(archive, dir) {
  const extracted = join(dir, 'extracted');
  mkdirSync(extracted);
  const tar = run('tar', ['-xzf', archive, '-C', extracted]);
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr}`);
  const app = join(extracted, 'VENKY Code.app');
  if (!existsSync(app)) throw new Error('The archive does not contain VENKY Code.app.');
  let root = '/Applications';
  try { accessSync(root, constants.W_OK); } catch { root = join(homedir(), 'Applications'); mkdirSync(root, { recursive: true }); }
  const target = join(root, 'VENKY Code.app');
  const old = join(root, `.VENKY-old-${process.pid}.app`);
  if (existsSync(target)) renameSync(target, old);
  try { renameSync(app, target); } catch { // different volume
    const copy = run('cp', ['-R', app, target]);
    if (copy.status !== 0) { if (existsSync(old)) renameSync(old, target); throw new Error(`Could not copy the app: ${copy.stderr}`); }
  }
  rmSync(old, { recursive: true, force: true });
  const macos = join(target, 'Contents', 'MacOS');
  const names = readdirSync(macos);
  const binary = names.find(n => n === 'venky') ?? names[0];
  const sign = run(join(macos, binary), ['--local-sign']);
  if (sign.status !== 0) throw new Error(`Local signing failed:\n${sign.stdout}${sign.stderr}`);
  run('open', [target]);
  return target;
}

function installWindows(setup) {
  const result = run(setup, ['/S'], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`The installer exited with ${result.status}.`);
  const base = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local');
  const exe = ['VENKY Code', 'Programs\\VENKY Code'].map(d => join(base, d, 'venky.exe')).find(existsSync);
  if (!exe) return 'VENKY Code (installed; start it from the Start menu)';
  spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();
  return exe;
}

function installLinux(appImage) {
  const bin = join(homedir(), '.local', 'bin');
  const share = join(homedir(), '.local', 'share');
  mkdirSync(bin, { recursive: true });
  mkdirSync(join(share, 'applications'), { recursive: true });
  mkdirSync(join(share, 'icons'), { recursive: true });
  const target = join(bin, 'venky');
  copyAtomic(appImage, target, 0o755);
  const icon = join(share, 'icons', 'venky.png');
  copyAtomic(join(dirname(fileURLToPath(import.meta.url)), 'icon.png'), icon, 0o644);
  writeFileSync(join(share, 'applications', 'venky.desktop'), desktopEntry(target, icon));
  spawn(target, [], { detached: true, stdio: 'ignore' }).unref();
  return target;
}

export async function install({ dryRun = false, base = BASE, pubkey = PUBKEY, fetchImpl = fetch, quiet = false } = {}) {
  const asset = assetFor();
  const dir = mkdtempSync(join(tmpdir(), 'venky-'));
  try {
    const file = join(dir, asset);
    const data = await download(`${base}/${asset}`, asset, { maxBytes: MAX_DOWNLOAD_BYTES, fetchImpl, quiet });
    const sig = await download(`${base}/${asset}.sig`, `${asset}.sig`, { maxBytes: MAX_METADATA_BYTES, fetchImpl, quiet });
    verifyMinisign(data, sig.toString('utf8'), pubkey);
    console.log('Signature verified.');
    const shaSidecar = await download(`${base}/${asset}.sha256`, `${asset}.sha256`, {
      maxBytes: MAX_METADATA_BYTES,
      fetchImpl,
      allowNotFound: true,
      quiet,
    });
    if (shaSidecar !== null) {
      verifySha256(data, shaSidecar.toString('utf8'), asset);
      console.log('SHA-256 verified.');
    } else {
      console.error(`Warning: no .sha256 sidecar found for ${asset}; proceeding with verified minisign signature.`);
    }
    if (dryRun) return console.log('Dry run: nothing installed.');
    writeFileSync(file, data);
    const where = process.platform === 'darwin' ? installMac(file, dir) : process.platform === 'win32' ? installWindows(file) : installLinux(file);
    console.log(`Installed VENKY Code at ${where}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
