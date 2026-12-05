/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchJson } from '../src/connect/json-request.ts';

const url = 'https://example.invalid/device';
const waitForAbort = (_url: string, init: RequestInit) => new Promise<Response>((_, reject) => {
  init.signal!.addEventListener('abort', () => reject(new Error('Network request failed')), { once: true });
});

test('a GitHub poll still times out when the caller supplies a cancellation signal', async t => {
  t.mock.method(globalThis, 'fetch', waitForAbort);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const caller = new AbortController();
  const request = fetchJson(url, { signal: caller.signal }, 'GitHub');
  t.mock.timers.tick(20_000);
  await assert.rejects(request, /GitHub did not answer in time/);
  assert.equal(caller.signal.aborted, false);
});

test('cancelling mobile sign-in aborts a pending request and skips further requests', async t => {
  const network = t.mock.method(globalThis, 'fetch', waitForAbort);
  const caller = new AbortController();
  const request = fetchJson(url, { signal: caller.signal }, 'GitHub');
  caller.abort();
  await assert.rejects(request, /Sign-in was cancelled/);
  await assert.rejects(fetchJson(url, { signal: caller.signal }, 'GitHub'), /Sign-in was cancelled/);
  assert.equal(network.mock.callCount(), 1);
});
