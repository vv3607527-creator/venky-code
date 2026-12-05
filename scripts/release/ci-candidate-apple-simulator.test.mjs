import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import {
  safariServer,
  selectSimulatorTargets,
  verifySafariNavigation,
} from './ci-candidate-apple-simulator.mjs';

test('select the newest available iOS runtime with both required simulators shut down', () => {
  const older = { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-26-2', isAvailable: true, version: '26.2' };
  const newer = { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-26-10', isAvailable: true, version: '26.10' };
  const phone = { name: 'iPhone 16', isAvailable: true, state: 'Shutdown' };
  const tablet = { name: 'iPad (A16)', isAvailable: true, state: 'Shutdown' };
  const inventory = {
    runtimes: [older, newer],
    devices: {
      [older.identifier]: [phone, tablet],
      [newer.identifier]: [phone, { ...tablet, state: 'Booted' }],
    },
  };
  assert.deepEqual(selectSimulatorTargets(inventory), { runtime: older, targets: [phone, tablet] });
  inventory.devices[newer.identifier] = [phone, tablet];
  assert.equal(selectSimulatorTargets(inventory).runtime, newer);
  newer.isAvailable = false;
  inventory.devices[older.identifier] = [phone];
  assert.throws(() => selectSimulatorTargets(inventory), /No available iOS runtime/);
});

test('require a Safari request for the exact navigation URL and serve the built HTML bytes', async () => {
  const html = Buffer.from('<h1>Web companion</h1>');
  const probe = safariServer(new Map([['index.html', html]]));
  const listen = once(probe.server, 'listening');
  probe.server.listen(0, '127.0.0.1');
  await listen;
  try {
    const userAgent = 'Mozilla/5.0 AppleWebKit/605.1.15 Version/26.2 Mobile/15E148 Safari/604.1';
    const observed = await verifySafariNavigation(probe, async url => {
      const response = await fetch(url, { headers: { 'User-Agent': userAgent } });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('Content-Type'), 'text/html; charset=utf-8');
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), html);
    });
    assert.equal(observed, userAgent);
    await assert.rejects(verifySafariNavigation(probe, async url => {
      const wrongToken = new URL(url);
      wrongToken.searchParams.set('safari-smoke', 'different-token');
      await (await fetch(wrongToken, { headers: { 'User-Agent': userAgent } })).text();
      await (await fetch(url)).text();
    }, 100), { name: 'AbortError' });
  } finally {
    probe.server.close();
    probe.server.closeAllConnections();
  }
});
