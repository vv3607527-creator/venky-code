import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { browserConnect } from "../src/browser.ts";
import { BROWSER_PROTOCOL, CREATE_BROWSER_TICKETS, consumeBrowserTicket } from "../src/browser-ticket.ts";
import { signClaims, signToken, verifyToken } from "../src/token.ts";

const origin = "https://staging.example.test";
const epoch = 1_800_000_000_000;
const device = { id: "28e62fe6-cb89-4740-b523-1760aeb9748b", name: "Web companion", platform: "macos", publicKey: btoa("a".repeat(32)) };
const allowed = { async limit() { return { success: true }; } };
const env = {
  BROWSER_CONNECT_ORIGIN: origin,
  GITHUB_CLIENT_ID: "fake-app",
  GITHUB_CLIENT_SECRET: "fake-github-app-secret",
  SESSION_SECRET: "fake-local-test-session-secret-for-worker",
  AUTH_LIMITER: allowed, GLOBAL_AUTH_LIMITER: allowed, ACCOUNT_LIMITER: allowed,
};

const request = (path: string, method = "POST", body?: unknown, headers?: Record<string, string>) =>
  new Request(`${origin}/v1/browser/${path}`, {
    method, headers: {
      origin, ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers,
    }, body: body === undefined ? undefined : JSON.stringify(body),
  });

const unreachable = async () => { throw new Error("unexpected external or account request"); };

test("browser routes are off by default and require the exact same secure origin", async () => {
  for (const variables of [{ ...env, BROWSER_CONNECT_ORIGIN: undefined }, { ...env, BROWSER_CONNECT_ORIGIN: "https://other.example.test" }]) {
    const result = await browserConnect(request("auth/start", "POST", { device }), variables, unreachable, unreachable);
    assert.equal(result.status, 404);
  }
  for (const attempted of ["null", "https://evil.example.test", `${origin}.evil.example.test`]) {
    const result = await browserConnect(request("auth/start", "POST", { device }, { origin: attempted }), env, unreachable, unreachable);
    assert.equal(result.status, 404);
  }
  const missing = new Request(`${origin}/v1/browser/auth/start`, { method: "POST" });
  assert.equal((await browserConnect(missing, env, unreachable, unreachable)).status, 404);
  assert.equal((await browserConnect(request("connect?ticket=stolen", "GET"), env, unreachable, unreachable)).status, 404);
  assert.equal((await browserConnect(request("auth/start", "POST", { device }, { "content-type": "text/plain" }), env, unreachable, unreachable)).status, 415);
  assert.equal((await browserConnect(request("auth/start", "POST", { device, padding: "x".repeat(5000) }), env, unreachable, unreachable)).status, 413);
});

test("device authorization keeps GitHub credentials on the relay and scopes the session to the account's browser", async () => {
  let polls = 0;
  let registered = false;
  const startCode = "fake_github_device_code";
  const githubToken = "fake_github_access_token";
  const fakeGitHub: typeof fetch = async (url, init) => {
    assert.equal(init?.redirect, "error");
    if (String(url) === "https://github.com/login/device/code") {
      assert.deepEqual(Object.fromEntries(new URLSearchParams(String(init?.body))), { client_id: env.GITHUB_CLIENT_ID, scope: "" });
      return Response.json({ device_code: startCode, user_code: "DEMO-CODE", verification_uri: "https://github.com/login/device", interval: 5, expires_in: 900 });
    }
    if (String(url) === "https://github.com/login/oauth/access_token") {
      const form = new URLSearchParams(String(init?.body));
      assert.equal(form.get("device_code"), startCode);
      assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:device_code");
      polls++;
      if (polls === 1) return Response.json({ error: "authorization_pending" });
      if (polls === 2) return Response.json({ error: "slow_down", interval: 10 });
      return Response.json({ access_token: githubToken, refresh_token: "fake_github_refresh_token" });
    }
    assert.equal(String(url), "https://api.github.com/applications/fake-app/token");
    assert.deepEqual(JSON.parse(String(init?.body)), { access_token: githubToken });
    return Response.json({ user: { id: 77, login: "test-user", avatar_url: "https://example.test/avatar" } });
  };
  const dispatch = async (account: string, inner: Request) => {
    assert.equal(account, "gh:77");
    assert.equal(new URL(inner.url).pathname, "/internal/register");
    assert.deepEqual(await inner.json(), { ...device, platform: "web" });
    registered = true;
    return Response.json({ gen: 13 });
  };
  const call = (path: string, body: unknown, now: number) =>
    browserConnect(request(path, "POST", body), env, dispatch, fakeGitHub, now);
  const started = await call("auth/start", { device }, epoch);
  assert.equal(started.status, 200);
  assert.equal(started.headers.get("cache-control"), "no-store");
  const first = await started.json() as { userCode: string; challenge: string; interval: number };
  assert.equal(first.userCode, "DEMO-CODE");
  assert.equal(first.interval, 7);
  assert.ok(!atob(first.challenge).includes(startCode));
  assert.equal((await call("auth/poll", { challenge: first.challenge }, epoch + 6000)).status, 429);
  assert.equal((await call("auth/poll", { challenge: first.challenge.slice(0, -4) }, epoch + 7000)).status, 401);
  assert.equal((await call("auth/poll", { challenge: first.challenge }, epoch + 900_000)).status, 401);
  assert.equal(polls, 0);
  const pending = await call("auth/poll", { challenge: first.challenge }, epoch + 7000);
  assert.equal(pending.status, 202);
  const second = await pending.json() as { challenge: string };
  const slowed = await call("auth/poll", { challenge: second.challenge }, epoch + 14_000);
  assert.equal(slowed.status, 202);
  const third = await slowed.json() as { challenge: string; interval: number };
  assert.equal(third.interval, 12);
  assert.equal((await call("auth/poll", { challenge: third.challenge }, epoch + 25_000)).status, 429);
  const finished = await call("auth/poll", { challenge: third.challenge }, epoch + 26_000);
  assert.equal(polls, 3);
  assert.ok(registered);
  assert.equal(finished.headers.get("cache-control"), "no-store");
  const body = await finished.text();
  assert.ok(!body.includes(githubToken));
  assert.ok(!body.includes("fake_github_refresh_token"));
  const result = JSON.parse(body);
  const claims = await verifyToken(env.SESSION_SECRET, result.token, (epoch + 26_000) / 1000);
  assert.equal(claims?.acct, "gh:77");
  assert.equal(claims?.dev, device.id);
  assert.equal(claims?.aud, "browser");
  assert.equal(claims?.gen, 13);
  assert.equal(result.expiresAt, epoch + 26_000 + 3_600_000);
});

test("unauthorized branch and provider responses never register a device", async () => {
  const denied = { ...env, AUTH_LIMITER: { async limit() { return { success: false }; } } };
  assert.equal((await browserConnect(request("auth/start", "POST", { device }), denied, unreachable, unreachable)).status, 429);
  const malformed = async () => Response.json({ verification_uri: "https://bad.example.test" });
  assert.equal((await browserConnect(request("auth/start", "POST", { device }), env, unreachable, malformed, epoch)).status, 502);
});

test("socket tickets expire, are single use, and forward validated generation without browser credentials", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(CREATE_BROWSER_TICKETS);
    const sql = {
      exec<T extends { id: string }>(query: string, ...values: (string | number)[]) {
        const rows = db.prepare(query).all(...values) as T[];
        return { toArray: () => rows };
      },
    };
    const native = await signToken(env.SESSION_SECRET, "gh:77", device.id, epoch / 1000, 13);
    const header = (token: string) => ({ authorization: `Bearer ${token}` });
    const invoke = (req: Request, dispatch = unreachable as (account: string, inner: Request) => Promise<Response>, now = epoch) =>
      browserConnect(req, env, dispatch, unreachable, now);
    assert.equal((await invoke(request("socket-ticket", "POST", undefined, header(native)))).status, 401);
    const browser = await signClaims(env.SESSION_SECRET, {
      acct: "gh:77", dev: device.id, iat: epoch / 1000, exp: epoch / 1000 + 3600, gen: 13, aud: "browser",
    });
    const mint = await invoke(request("socket-ticket", "POST", undefined, header(browser)), async (account, inner) => {
      assert.equal(account, "gh:77");
      assert.equal(new URL(inner.url).pathname, "/v1/token");
      assert.equal(inner.headers.get("x-token-gen"), "13");
      return Response.json({ ok: true, gen: 13 });
    });
    assert.equal(mint.status, 200);
    const { ticket } = await mint.json() as { ticket: string };
    const wire = (credential: string) => request("connect", "GET", undefined, {
      upgrade: "websocket", "sec-websocket-protocol": `${BROWSER_PROTOCOL}, ticket.${credential}`,
      "x-device-id": "attacker", "x-browser-session-exp": "9",
    });
    assert.equal((await invoke(wire(browser))).status, 401);
    assert.equal((await invoke(request("socket-ticket", "POST", undefined, header(ticket)))).status, 401);
    const forward = async (account: string, inner: Request) => {
      assert.equal(account, "gh:77");
      assert.equal(inner.headers.get("x-device-id"), device.id);
      assert.equal(inner.headers.get("sec-websocket-protocol"), null);
      assert.equal(inner.headers.get("authorization"), null);
      assert.equal(inner.headers.get("x-browser-session-exp"), String(epoch / 1000 + 3600));
      const id = inner.headers.get("x-browser-ticket")!;
      const exp = Number(inner.headers.get("x-browser-ticket-exp")) * 1000;
      return new Response(null, { status: consumeBrowserTicket(sql, id, exp, epoch) ? 204 : 401 });
    };
    assert.equal((await invoke(wire(ticket), forward)).status, 204);
    assert.equal((await invoke(wire(ticket), forward)).status, 401);
    assert.equal((await invoke(wire(ticket), unreachable, epoch + 30_000)).status, 401);
    assert.equal(consumeBrowserTicket(sql, "new", epoch + 31_000, epoch + 30_000), true);
    assert.equal(consumeBrowserTicket(sql, "expired", epoch, epoch), false);
    assert.equal(db.prepare("SELECT count(*) AS count FROM browser_tickets").get()?.count, 1);
    const logout = await invoke(request("logout", "POST", undefined, header(browser)), async (account, inner) => {
      assert.equal(account, "gh:77");
      assert.equal(new URL(inner.url).pathname, "/v1/browser/logout");
      assert.equal(inner.headers.get("x-device-id"), device.id);
      return Response.json({ ok: true });
    });
    assert.deepEqual(await logout.json(), { ok: true });
  } finally {
    db.close();
  }
});
