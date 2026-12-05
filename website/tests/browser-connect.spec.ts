import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { browserConnect } from '../../relay/src/browser.ts';
import { BROWSER_PROTOCOL } from '../../relay/src/browser-ticket.ts';
import { decodeSecret, fingerprint, generateSecret, open, pairKey, publicKey, seal, uuid } from '../../mobile/src/connect/crypto.ts';

// Use the ws version already locked in the native companion's dependency tree.
const requireMobile = createRequire(new URL('../../mobile/package.json', import.meta.url));
const { WebSocketServer } = createRequire(requireMobile.resolve('@expo/cli/package.json'))('ws');
const stageDist = process.env.VENKYCODE_BROWSER_STAGE_OUTPUT
  ? pathToFileURL(resolve(process.env.VENKYCODE_BROWSER_STAGE_OUTPUT) + sep)
  : new URL('../../.work/browser-stage-site/', import.meta.url);

test('pairs over a real browser socket against mock GitHub and a synthetic desktop', async ({ page }) => {
  const hostId = uuid();
  const hostSecret = decodeSecret(generateSecret())!;
  const hostPublic = publicKey(hostSecret);
  const hostKey = fingerprint(hostPublic).slice(0, 16).match(/.{4}/g)!.join(' ');
  const code = '038491';
  const successfulCodes: string[] = [];
  const used = new Set<string>();
  const authPaths: string[] = [];
  const clientFrames: string[] = [];
  const allowed = { async limit() { return { success: true }; } };
  let authorized = false;
  let device: { id: string; publicKey: string } | undefined;
  let origin: string;
  const env = () => ({
    BROWSER_CONNECT_ORIGIN: origin, GITHUB_CLIENT_ID: 'fake', GITHUB_CLIENT_SECRET: 'local-fixture-only',
    SESSION_SECRET: 'local-fixture-test-key-for-browser-app',
    AUTH_LIMITER: allowed, GLOBAL_AUTH_LIMITER: allowed, ACCOUNT_LIMITER: allowed,
  });
  const github: typeof fetch = async (url) => {
    if (String(url) === 'https://github.com/login/device/code') {
      return Response.json({ device_code: 'private-synthetic-code', user_code: 'DEMO-CODE',
        verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 5 });
    }
    if (String(url) === 'https://github.com/login/oauth/access_token') return Response.json(
      authorized ? { access_token: 'fake-gh-secret' } : { error: 'authorization_pending' },
    );
    return Response.json({ user: { id: 7, login: 'local-fixture', avatar_url: '' } });
  };
  const dispatch = async (account: string, input: Request) => {
    expect(account).toBe('gh:7');
    const path = new URL(input.url).pathname;
    if (path === '/internal/register') {
      device = await input.json();
      return Response.json({ gen: 42 });
    }
    if (input.headers.get('x-device-id') !== device?.id || input.headers.get('x-token-gen') !== '42')
      return new Response(null, { status: 401 });
    if (path === '/v1/browser/connect') {
      const ticket = input.headers.get('x-browser-ticket')!;
      if (used.has(ticket)) return new Response(null, { status: 401 });
      used.add(ticket);
    } else if (path === '/v1/browser/logout') {
      device = undefined;
    }
    return Response.json({ ok: true, gen: 42 });
  };
  const server = createServer(async (request, response) => {
    try {
      const path = request.url ?? '/';
      if (path.startsWith('/v1/browser/')) {
        authPaths.push(path);
        const chunks: Uint8Array[] = [];
        for await (const chunk of request) chunks.push(chunk);
        const result = await browserConnect(new Request(origin + path, {
          method: request.method, headers: request.headers as Record<string, string>,
          body: request.method === 'POST' ? Buffer.concat(chunks) : undefined,
        }), env(), dispatch, github);
        response.writeHead(result.status, Object.fromEntries(result.headers)).end(await result.text());
        return;
      }
      const file = path === '/companion/connect/' ? 'companion/connect/index.html' :
        /^\/_astro\/[A-Za-z0-9_.-]+\.(css|js)$/.test(path) || path === '/companion/companion.css' ? path.slice(1) : null;
      if (!file) { response.writeHead(404).end(); return; }
      const content = await readFile(new URL(file, stageDist));
      const type = file.endsWith('html') ? 'text/html' : file.endsWith('css') ? 'text/css' : 'text/javascript';
      response.writeHead(200, {
        'content-type': type,
        'content-security-policy': `default-src 'self'; connect-src 'self' ${origin.replace('http:', 'ws:')}; frame-ancestors 'none'`,
      }).end(content);
    } catch (error) {
      response.writeHead(500).end(String(error));
    }
  });
  const socketServer = new WebSocketServer({
    noServer: true, handleProtocols: (offered: Set<string>) => offered.has(BROWSER_PROTOCOL) ? BROWSER_PROTOCOL : false,
  });
  server.on('upgrade', async (request, socket, head) => {
    try {
      const path = request.url ?? '/';
      expect(path).toBe('/v1/browser/connect');
      const result = await browserConnect(new Request(origin + path, {
        headers: request.headers as Record<string, string>,
      }), env(), dispatch, github);
      if (!result.ok || !device) { socket.destroy(); return; }
      const viewer = device;
      socketServer.handleUpgrade(request, socket, head, (peer: {
        send: (value: string) => void;
        on: (type: string, callback: (buffer: Buffer) => void) => void;
      }) => {
        peer.send(JSON.stringify({ kind: 'presence', devices: [
          { id: hostId, name: 'Synthetic desktop', publicKey: hostPublic, host: true, online: true },
        ] }));
        peer.on('message', (buffer) => {
          const frame = buffer.toString();
          if (frame === 'ping') { peer.send('pong'); return; }
          clientFrames.push(frame);
          const { to, body, ref } = JSON.parse(frame);
          expect(to).toBe(hostId);
          const key = pairKey(hostSecret, hostId, viewer.publicKey, viewer.id);
          const message = JSON.parse(open(key, viewer.id, hostId, body));
          expect(message).toMatchObject({ type: 'req', id: ref, method: 'pair.redeem', params: { code } });
          expect(Math.abs(Date.now() - message.ts)).toBeLessThan(60_000);
          successfulCodes.push(message.params.code);
          const reply = { type: 'res', id: ref, ok: true, result: { scope: 'view' }, nonce: uuid(), ts: Date.now() };
          peer.send(JSON.stringify({ from: hostId, to: viewer.id, body: seal(key, hostId, viewer.id, JSON.stringify(reply)) }));
        });
      });
    } catch { socket.destroy(); }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Cannot start loopback server.');
  origin = `http://127.0.0.1:${address.port}`;
  try {
    await page.goto(`${origin}/companion/connect/`);
    for (const name of ['ciphers', 'curves', 'hashes']) {
      const license = await readFile(new URL(`../node_modules/@noble/${name}/LICENSE`, import.meta.url), 'utf8');
      expect((await page.locator(`[data-notice="@noble/${name}"]`).textContent())?.replace(/\r\n/g, '\n')).toBe(license.replace(/\r\n/g, '\n'));
    }
    expect(authPaths).toEqual([]);
    await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await expect(page.getByText('DEMO-CODE')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole('link', { name: 'Open GitHub device verification' })).toHaveAttribute('href', 'https://github.com/login/device');
    authorized = true;
    await expect(page.getByRole('option', { name: 'Synthetic desktop' })).toBeAttached({ timeout: 25_000 });
    const identity = device;
    const select = page.getByRole('combobox', { name: 'Computer', exact: true });
    const fingerprintInput = page.getByLabel('This computer’s key from desktop settings');
    const codeInput = page.getByLabel('Six-digit pairing code');
    await select.selectOption({ label: 'Synthetic desktop' });
    await fingerprintInput.fill('1111 2222 3333 4444');
    await codeInput.fill(code);
    await page.getByRole('button', { name: 'Pair this browser' }).click();
    await expect(page.getByRole('status')).toContainText('The computer key does not match.');
    expect(clientFrames).toEqual([]);
    await fingerprintInput.fill(hostKey);
    await codeInput.fill(code);
    await page.getByRole('button', { name: 'Pair this browser' }).click();
    await expect(page.getByRole('status')).toHaveText('Paired with view access.');
    expect(successfulCodes).toEqual([code]);
    expect(clientFrames).toHaveLength(1);
    expect(clientFrames[0]).not.toContain('pair.redeem');
    expect(clientFrames[0]).not.toContain(code);
    expect(await page.evaluate(async () => [localStorage.length, sessionStorage.length, (await caches.keys()).length, document.cookie])).toEqual([0, 0, 0, '']);
    for (const peer of socketServer.clients) peer.close(1012, 'synthetic relay restart');
    await expect(page.getByRole('status')).toHaveText('Disconnected from the relay.');
    await page.getByRole('button', { name: 'Reconnect' }).click();
    await expect(select).toBeVisible();
    expect(device).toEqual(identity);
    expect(used.size).toBe(2);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('status')).toContainText('Signed out.');
    expect(device).toBeUndefined();
    await page.reload();
    await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await expect(page.getByRole('option', { name: 'Synthetic desktop' })).toBeAttached({ timeout: 25_000 });
    expect(device).toEqual(identity);
    expect(used.size).toBe(3);
  } finally {
    for (const socket of socketServer.clients) socket.terminate();
    socketServer.close();
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
