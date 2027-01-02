import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gateway } from '../gateway.mjs'
import { buildStartParams, buildSubscribeParams, createLiveState, handleInboundMessage, seedSubscribedTask } from '../protocol.ts'

function makeReplay(windowMs = 60_000) {
  const seen = new Map()
  return (ts, nonce, now = Date.now()) => {
    if (typeof ts !== 'number' || typeof nonce !== 'string' || !/^[\x21-\x7e]{16,64}$/.test(nonce) || Math.abs(now - ts) > windowMs) return false
    for (const [key, at] of seen) if (at < now - windowMs) seen.delete(key)
    if (seen.has(nonce)) return false
    seen.set(nonce, ts)
    return true
  }
}

const ORIGIN = 'https://connect.example.com'
const DEVICE_ID = '3f2b8c1e-9a4d-4e0b-8c55-0a1b2c3d4e5f'

function makeEnv(relayFetch = async () => Response.json({ ok: true }), allowed = true) {
  return {
    ORIGIN,
    GITHUB_CLIENT_ID: 'Iv1.test',
    LIMIT: { limit: async () => ({ success: allowed }) },
    RELAY: { fetch: relayFetch },
    ASSETS: { fetch: async () => new Response('ok', { status: 200 }) },
  }
}

test('GET /connect/api/health returns ok JSON without Origin or auth', async () => {
  const res = await gateway(new Request(ORIGIN + '/connect/api/health', { method: 'GET' }), makeEnv())
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { ok: true })
  assert.equal(res.headers.get('cache-control'), 'no-store')

  const post = await gateway(new Request(ORIGIN + '/connect/api/health', { method: 'POST', headers: { Origin: ORIGIN } }), makeEnv())
  assert.equal(post.status, 403)
})

test('gateway accepts application/json; charset=utf-8 and chunked bodies without Content-Length', async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{'))
      controller.enqueue(new TextEncoder().encode('}'))
      controller.close()
    },
  })
  const req = new Request(ORIGIN + '/connect/api/code', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json; charset=utf-8' },
    body: stream,
    duplex: 'half',
  })
  const fakeGithub = async () => Response.json({ device_code: 'dc', user_code: 'AB-CD', expires_in: 900, interval: 5 })
  const res = await gateway(req, makeEnv(), fakeGithub)
  assert.equal(res.status, 200)
  assert.equal((await res.json()).user_code, 'AB-CD')
})

test('gateway rejects streaming bodies larger than 1024 bytes with 413', async () => {
  const stream = new ReadableStream({
    start(controller) {
      for (let i = 0; i < 4; i++) controller.enqueue(new TextEncoder().encode('x'.repeat(300)))
      controller.close()
    },
  })
  const req = new Request(ORIGIN + '/connect/api/code', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
    body: stream,
    duplex: 'half',
  })
  const res = await gateway(req, makeEnv())
  assert.equal(res.status, 413)
})

test('POST /connect/api/account/delete requires CSRF confirmation, forwards DELETE /v1/account, and clears cookies only on ok:true', async () => {
  let called = 0
  let relayReply = () => Response.json({ ok: true })
  const env = makeEnv(async (url, init) => {
    called++
    assert.equal(url, 'https://relay/v1/account')
    assert.equal(init.method, 'DELETE')
    assert.equal(init.headers.Authorization, 'Bearer tok-123')
    return relayReply()
  })
  const authCookie = `__Host-connect=tok-123; __Host-device=${DEVICE_ID}`
  const post = (body, cookie = authCookie, origin = ORIGIN) =>
    gateway(new Request(ORIGIN + '/connect/api/account/delete', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json; charset=utf-8', cookie },
      body: JSON.stringify(body),
    }), env)

  assert.equal((await post({ id: DEVICE_ID, confirm: false })).status, 403)
  assert.equal((await post({ id: DEVICE_ID, confirm: true }, authCookie, 'https://evil.example')).status, 403)
  assert.equal((await post({ id: '00000000-0000-4000-8000-000000000000', confirm: true })).status, 403)
  assert.equal(called, 0)

  // Unconfirmed relay reply keeps session cookies intact so the user can retry.
  relayReply = () => Response.json({ ok: false })
  const unconfirmed = await post({ id: DEVICE_ID, confirm: true })
  assert.equal(unconfirmed.status, 502)
  assert.equal(unconfirmed.headers.getSetCookie().length, 0)

  // Confirmed relay reply clears all Connect cookies.
  relayReply = () => Response.json({ ok: true })
  const ok = await post({ id: DEVICE_ID, confirm: true })
  assert.equal(ok.status, 200)
  assert.deepEqual(await ok.json(), { ok: true })
  const cleared = ok.headers.getSetCookie()
  assert.equal(cleared.length, 3)
  assert.ok(cleared.every(c => c.includes('Max-Age=0') && c.includes('HttpOnly') && c.includes('Secure') && c.includes('SameSite=Strict')))
})

test('protocol handles streaming agent.events, run.finished, approvals, inputs, replay checks, and subscribe cursors', () => {
  const replay = makeReplay()
  const now = Date.now()
  const state = createLiveState()

  seedSubscribedTask({
    sessionId: 's1',
    status: 'waiting',
    seq: 4,
    pending: [{ kind: 'approval', requestId: 'a0', text: 'Run test?' }],
  }, 's1', state)
  assert.equal(state.approvals.length, 1)
  assert.deepEqual(buildSubscribeParams('s1', state), { sessionIds: ['s1'], afterSeq: { s1: 4 } })

  // Missing/replayed nonce is rejected.
  assert.equal(handleInboundMessage({ type: 'event', name: 'agent.events', data: { events: [] } }, 's1', state, (ts, n) => replay(ts, n, now)).kind, 'rejected')
  // Stale timestamp outside ±60s is rejected.
  assert.equal(handleInboundMessage({ type: 'event', name: 'agent.events', ts: now - 61_000, nonce: '9999999999999999', data: { events: [] } }, 's1', state, (ts, n) => replay(ts, n, now)).kind, 'rejected')

  const n1 = '1111111111111111'
  const evRes = handleInboundMessage({
    type: 'event',
    name: 'agent.events',
    ts: now,
    nonce: n1,
    data: {
      epoch: 'ep1',
      lagged: true,
      events: [
        { sessionId: 's1', kind: 'text', text: 'Hello ', seq: 5 },
        { sessionId: 's1', kind: 'text', text: 'world', seq: 6 },
        { sessionId: 's1', kind: 'input_request', requestId: 'q1', text: 'Pick one', seq: 7 },
      ],
    },
  }, 's1', state, (ts, n) => replay(ts, n, now))
  assert.deepEqual(evRes, { kind: 'events', lagged: true, touchedActive: true })
  assert.equal(state.streamText, 'Hello world')
  assert.equal(state.inputs.length, 1)
  assert.equal(state.epoch, 'ep1')
  assert.deepEqual(buildSubscribeParams('s1', state), { sessionIds: ['s1'], epoch: 'ep1', afterSeq: { s1: 7 } })

  // Cancellation clears pending items without ending the run.
  const cancelRes = handleInboundMessage({
    type: 'event',
    name: 'agent.events',
    ts: now,
    nonce: '3333333333333333',
    data: {
      events: [
        { sessionId: 's1', kind: 'approval_cancelled', requestId: 'a0', seq: 7 },
        { sessionId: 's1', kind: 'tool', tool: { id: 't1', name: 'bash', status: 'completed', input: 'ls', output: '' }, seq: 7 },
      ],
    },
  }, 's1', state, (ts, n) => replay(ts, n, now))
  assert.deepEqual(cancelRes, { kind: 'events', lagged: false, touchedActive: true })
  assert.equal(state.approvals.length, 0)
  assert.equal(state.inputs.length, 1)
  assert.match(state.streamText, /\[bash: completed\]/)

  // Duplicate nonce is rejected.
  assert.equal(handleInboundMessage({
    type: 'event',
    name: 'run.finished',
    ts: now,
    nonce: n1,
    data: { sessionId: 's1', successful: true, stopped: false },
  }, 's1', state, (ts, n) => replay(ts, n, now)).kind, 'rejected')

  const finRes = handleInboundMessage({
    type: 'event',
    name: 'run.finished',
    ts: now,
    nonce: '2222222222222222',
    data: { sessionId: 's1', successful: true, stopped: false, seq: 8 },
  }, 's1', state, (ts, n) => replay(ts, n, now))
  assert.deepEqual(finRes, { kind: 'finished', sessionId: 's1', status: 'idle', touchedActive: true })
  assert.equal(state.approvals.length, 0)
  assert.equal(state.inputs.length, 0)
  assert.equal(state.seqByTask.s1, 8)
})

test('buildStartParams validates projectId or owner/repo and required fields', () => {
  assert.deepEqual(
    buildStartParams({ projectId: 'p1', repo: '', provider: 'claude', model: 'sonnet', prompt: '  fix bug  ', startId: 'st1' }),
    { projectId: 'p1', prompt: 'fix bug', provider: 'claude', model: 'sonnet', worktree: false, startId: 'st1' },
  )
  assert.deepEqual(
    buildStartParams({ projectId: '', repo: 'acme/app', provider: 'codex', model: 'gpt-5', prompt: 'hi', startId: 'st2' }),
    { repo: 'acme/app', prompt: 'hi', provider: 'codex', model: 'gpt-5', worktree: false, startId: 'st2' },
  )
  assert.throws(() => buildStartParams({ projectId: '', repo: 'bad repo', provider: 'claude', model: 'm', prompt: 'hi', startId: 's' }))
  assert.throws(() => buildStartParams({ projectId: 'p1', repo: '', provider: 'claude', model: 'm', prompt: '   ', startId: 's' }))
})
