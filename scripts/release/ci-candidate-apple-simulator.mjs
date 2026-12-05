import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { EventEmitter, once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const site = new URL('../../website/dist/companion/', import.meta.url);
const deviceNames = ['iPhone 16', 'iPad (A16)'];
const assets = {
  'index.html': 'text/html; charset=utf-8',
  'availability.json': 'application/json',
  'companion.css': 'text/css',
  'companion.js': 'text/javascript',
  'sw.js': 'text/javascript',
  'app.webmanifest': 'application/manifest+json',
  'apple-touch-icon.png': 'image/png',
  'icon-192.png': 'image/png',
  'icon-512.png': 'image/png',
  'icon-maskable-512.png': 'image/png',
};

export function selectSimulatorTargets({ runtimes, devices }) {
  const iosRuntimes = runtimes
    .filter(runtime => runtime.isAvailable && runtime.identifier.startsWith('com.apple.CoreSimulator.SimRuntime.iOS-'))
    .sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }));
  for (const runtime of iosRuntimes) {
    const available = devices[runtime.identifier] ?? [];
    const targets = deviceNames.map(name => available.find(device =>
      device.isAvailable && device.state === 'Shutdown' && device.name === name));
    if (targets.every(Boolean)) return { runtime, targets };
  }
  throw new Error('No available iOS runtime has both a shut-down iPhone 16 and iPad (A16).');
}

export function safariServer(files) {
  const events = new EventEmitter();
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const key = url.pathname === '/companion/' ? 'index.html' : url.pathname.slice('/companion/'.length);
    const file = url.pathname.startsWith('/companion/') && files.get(key);
    if (request.method !== 'GET' || !file) {
      response.writeHead(404).end();
      return;
    }
    if (url.pathname === '/companion/' && /\bVersion\/\S+.*\bSafari\/\S+/.test(request.headers['user-agent'] ?? '')) {
      response.once('finish', () => events.emit(url.searchParams.get('safari-smoke') ?? 'untracked', request.headers['user-agent']));
    }
    response.writeHead(200, { 'Content-Type': assets[key], 'Content-Length': file.length }).end(file);
  });
  return { server, events };
}

export async function verifySafariNavigation({ server, events }, openUrl, timeout = 30_000) {
  const token = randomUUID();
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]);
  const url = `http://127.0.0.1:${server.address().port}/companion/?safari-smoke=${token}`;
  try {
    const [[userAgent]] = await Promise.all([once(events, token, { signal }), openUrl(url)]);
    return userAgent;
  } finally {
    controller.abort();
  }
}

async function main() {
  if (process.platform !== 'darwin' || process.arch !== 'arm64' ||
      process.env.GITHUB_ACTIONS !== 'true' || process.env.RUNNER_ENVIRONMENT !== 'github-hosted') {
    throw new Error('Safari simulator smoke requires a disposable Apple silicon GitHub-hosted runner.');
  }
  const command = async (tool, args, timeout = 15_000) =>
    (await exec(tool, args, { timeout, maxBuffer: 1024 * 1024 })).stdout.trim();
  const simctl = (args, timeout) => command('xcrun', ['simctl', ...args], timeout);
  console.log(await command('xcodebuild', ['-version']));
  const { runtime, targets } = selectSimulatorTargets(JSON.parse(await simctl(['list', '--json'])));
  console.log(`Simulator runtime ${runtime.name}, build ${runtime.buildversion}, ${runtime.identifier}`);

  const files = new Map(await Promise.all(Object.keys(assets).map(async name =>
    [name, await readFile(new URL(name, site))])));
  console.log(`Companion HTML SHA-256 ${createHash('sha256').update(files.get('index.html')).digest('hex')}`);
  const probe = safariServer(files);
  const listen = once(probe.server, 'listening');
  probe.server.listen(0, '127.0.0.1');
  await listen;
  try {
    for (const { name, udid, deviceTypeIdentifier } of targets) {
      console.log(`Booting ${name} (${deviceTypeIdentifier}, ${udid})`);
      try {
        await simctl(['boot', udid], 45_000);
        await simctl(['bootstatus', udid, '-b'], 180_000);
        const userAgent = await verifySafariNavigation(probe, url => simctl(['openurl', udid, url]));
        console.log(`${name}: Safari received the loopback companion HTML (HTTP 200). ${userAgent}`);
      } finally {
        try {
          await simctl(['shutdown', udid], 45_000);
        } catch (error) {
          console.warn(`Could not shut down ${name} before disposable runner teardown: ${error.message}`);
        }
      }
    }
  } finally {
    probe.server.close();
    probe.server.closeAllConnections();
  }
  console.log('Supplemental simulator result covers Safari loopback navigation. Physical-device and staging flows remain pending.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
