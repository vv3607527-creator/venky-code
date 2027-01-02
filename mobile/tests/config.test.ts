/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidClientId, isValidRelayOrigin, parseConnectConfig } from '../src/connect/config-check.ts';

test('isValidClientId matches desktop remote/config.rs charset', () => {
  assert.equal(isValidClientId('Iv1.abc_DEF-0123'), true);
  assert.equal(isValidClientId('Ov23liAbCdEf1234'), true);
  assert.equal(isValidClientId(''), false);
  assert.equal(isValidClientId('bad id'), false);
  assert.equal(isValidClientId('bad\nid'), false);
  assert.equal(isValidClientId('bad\tid'), false);
  assert.equal(isValidClientId('bad\u0000id'), false);
  assert.equal(isValidClientId('bad/id'), false);
  assert.equal(isValidClientId('bad?id=1'), false);
  assert.equal(isValidClientId('bad&id'), false);
  assert.equal(isValidClientId('bad#id'), false);
  assert.equal(isValidClientId('bad:id'), false);
  assert.equal(isValidClientId('id✓'), false);
});

test('isValidRelayOrigin requires HTTPS origin with no path, query, fragment, whitespace, or control chars', () => {
  assert.equal(isValidRelayOrigin('https://relay.example.com'), true);
  assert.equal(isValidRelayOrigin('https://relay.example.com:8443'), true);
  assert.equal(isValidRelayOrigin('http://relay.example.com'), false);
  assert.equal(isValidRelayOrigin('https://relay.example.com/v1'), false);
  assert.equal(isValidRelayOrigin('https://relay.example.com?a=1'), false);
  assert.equal(isValidRelayOrigin('https://relay.example.com#frag'), false);
  assert.equal(isValidRelayOrigin('https://relay example.com'), false);
  assert.equal(isValidRelayOrigin('https://relay\u0000.example.com'), false);
});

test('parseConnectConfig trims values, strips trailing slashes, and fails closed on invalid input', () => {
  assert.deepEqual(parseConnectConfig(' https://relay.example.com/// ', ' Iv1.abc_123 '), {
    build: { relay: 'https://relay.example.com', clientId: 'Iv1.abc_123' },
    problem: '',
  });
  assert.equal(parseConnectConfig('', 'Iv1.abc').build, null);
  assert.equal(parseConnectConfig('https://relay.example.com', '').build, null);
  assert.equal(parseConnectConfig('https://relay.example.com', 'Iv1.abc def').build, null);
  assert.match(parseConnectConfig('https://relay.example.com', 'Iv1.abc def').problem, /invalid characters/i);
  assert.equal(parseConnectConfig('http://relay.example.com', 'Iv1.abc').build, null);
  assert.equal(parseConnectConfig('https://relay.example.com/path', 'Iv1.abc').build, null);
});
