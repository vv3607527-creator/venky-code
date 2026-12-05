import { readJsonCapped } from "./body.ts";
import { BROWSER_PROTOCOL } from "./browser-ticket.ts";
import { githubUser } from "./github.ts";
import { signClaims, type TokenClaims, verifyToken } from "./token.ts";
import { type DeviceInput, isUuid, parseDevice } from "./validate.ts";

// Browser credentials are memory-only and scoped to this API. Native authentication is separate.
const SESSION_SECONDS = 60 * 60;
const TICKET_SECONDS = 30;
const BODY_BYTES = 4096;
const GITHUB_DEVICE = "https://github.com/login/device";
const encoder = new TextEncoder();

interface BrowserEnv {
  BROWSER_CONNECT_ORIGIN?: string;
  SESSION_SECRET: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  AUTH_LIMITER: { limit(input: { key: string }): Promise<{ success: boolean }> };
  GLOBAL_AUTH_LIMITER: BrowserEnv["AUTH_LIMITER"];
  ACCOUNT_LIMITER: BrowserEnv["AUTH_LIMITER"];
}

type Dispatch = (account: string, request: Request) => Promise<Response>;

interface Challenge {
  device: DeviceInput;
  code: string;
  interval: number;
  expiresAt: number;
  nextAt: number;
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", vary: "Origin" },
  });
const fail = (status: number, error: string) => reply({ error }, status);

function originAllowed(request: Request, env: BrowserEnv): boolean {
  const origin = env.BROWSER_CONNECT_ORIGIN;
  if (!origin || origin !== request.headers.get("origin")) return false;
  const url = new URL(request.url);
  return url.origin === origin &&
    (url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1"));
}

function challengeKey(env: BrowserEnv): Promise<CryptoKey> {
  return crypto.subtle.digest("SHA-256", encoder.encode(`venky-browser-challenge\0${env.SESSION_SECRET}`))
    .then(key => crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt", "decrypt"]));
}

const challengeContext = (env: BrowserEnv) =>
  encoder.encode(`${env.BROWSER_CONNECT_ORIGIN}\0${env.GITHUB_CLIENT_ID}`);

async function seal(challenge: Challenge, env: BrowserEnv): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: challengeContext(env) },
    await challengeKey(env),
    encoder.encode(JSON.stringify(challenge)),
  );
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}

async function open(ticket: string, env: BrowserEnv): Promise<Challenge | null> {
  if (ticket.length > 2048) return null;
  try {
    const bytes = Uint8Array.from(atob(ticket), char => char.charCodeAt(0));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.subarray(0, 12), additionalData: challengeContext(env) },
      await challengeKey(env),
      bytes.subarray(12),
    );
    return JSON.parse(new TextDecoder().decode(plain)) as Challenge;
  } catch {
    return null;
  }
}

const stringField = (value: unknown, re: RegExp): value is string => typeof value === "string" && re.test(value);
const boundedInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;

async function github(path: string, fields: Record<string, string>, doFetch: typeof fetch): Promise<Record<string, unknown> | null> {
  try {
    const response = await doFetch(`https://github.com/login/${path}`, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields).toString(),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const read = await readJsonCapped(response, BODY_BYTES);
    return response.ok && typeof read !== "string" && read.value && typeof read.value === "object"
      ? read.value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

async function signIn(
  path: string, request: Request, env: BrowserEnv, dispatch: Dispatch, doFetch: typeof fetch, now: number,
): Promise<Response> {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return fail(404, "browser Connect is unavailable");
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type") ?? "")) return fail(415, "expected JSON");
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const poll = path.endsWith("/poll");
  if (!(await env.AUTH_LIMITER.limit({ key: `browser:${poll ? "poll" : "start"}:${ip}` })).success)
    return fail(429, "too many browser sign-in requests");
  if (!(await env.GLOBAL_AUTH_LIMITER.limit({ key: "all" })).success) return fail(429, "too many sign-in requests");
  const read = await readJsonCapped(request, BODY_BYTES);
  if (read === "too-large") return fail(413, "request too large");
  if (read === "invalid" || !read.value || typeof read.value !== "object") return fail(400, "expected a JSON object");
  const input = read.value as Record<string, unknown>;
  const client_id = env.GITHUB_CLIENT_ID;

  if (!poll) {
    const device = parseDevice(input.device);
    if (typeof device === "string") return fail(400, device);
    const code = await github("device/code", { client_id, scope: "" }, doFetch);
    if (!code || !stringField(code.device_code, /^[a-zA-Z0-9._-]{1,256}$/) ||
        !stringField(code.user_code, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/) || code.verification_uri !== GITHUB_DEVICE ||
        !boundedInt(code.expires_in, 1, 1800) || !boundedInt(code.interval, 1, 60))
      return fail(502, "GitHub could not start sign-in");
    // The per-IP poll limiter permits ten requests per minute. Wait at least seven seconds.
    const interval = Math.max(7, code.interval);
    const challenge: Challenge = {
      device: { ...device, platform: "web" }, code: code.device_code, interval,
      expiresAt: now + code.expires_in * 1000, nextAt: now + interval * 1000,
    };
    return reply({ challenge: await seal(challenge, env), userCode: code.user_code, interval, expiresAt: challenge.expiresAt });
  }

  const challenge = typeof input.challenge === "string" ? await open(input.challenge, env) : null;
  if (!challenge || challenge.expiresAt <= now) return fail(401, "the sign-in code expired or is invalid");
  if (challenge.nextAt > now) return fail(429, "wait before checking GitHub again");
  const result = await github("oauth/access_token", {
    client_id, device_code: challenge.code, grant_type: "urn:ietf:params:oauth:grant-type:device_code",
  }, doFetch);
  if (result?.error === "authorization_pending" || result?.error === "slow_down") {
    if (result.error === "slow_down") challenge.interval = Math.max(
      challenge.interval + 5, boundedInt(result.interval, 1, 300) ? result.interval : 0,
    );
    challenge.nextAt = now + challenge.interval * 1000;
    return reply({ challenge: await seal(challenge, env), interval: challenge.interval }, 202);
  }
  if (result?.error === "expired_token" || result?.error === "access_denied") return fail(401, "GitHub sign-in ended");
  if (!result || !stringField(result.access_token, /^[a-zA-Z0-9._-]{1,512}$/))
    return fail(502, "GitHub could not complete sign-in");

  const user = await githubUser(result.access_token, client_id, env.GITHUB_CLIENT_SECRET, doFetch);
  if ("status" in user) return fail(user.status, user.error);
  const res = await dispatch(user.id, new Request("https://account/internal/register", {
    method: "POST", body: JSON.stringify(challenge.device),
  }));
  if (!res.ok) return fail(res.status, "the relay could not register this browser");
  const registered = await res.json().catch(() => null) as { gen?: unknown } | null;
  if (!boundedInt(registered?.gen, 0, 0xffffffff)) return fail(502, "the relay could not register this browser");
  const iat = Math.floor(now / 1000);
  const claims: TokenClaims = {
    acct: user.id, dev: challenge.device.id, gen: registered.gen, iat, exp: iat + SESSION_SECONDS, aud: "browser",
  };
  return reply({ token: await signClaims(env.SESSION_SECRET, claims), expiresAt: claims.exp * 1000, login: user.login });
}

function signedRequest(path: string, method: string, claims: TokenClaims): Request {
  const headers = new Headers({
    "x-device-id": claims.dev,
    "x-token-iat": String(claims.iat),
    "x-token-gen": String(claims.gen),
  });
  if (path === "/v1/browser/connect") {
    headers.set("upgrade", "websocket");
    headers.set("x-browser-ticket", claims.jti!);
    headers.set("x-browser-ticket-exp", String(claims.exp));
    headers.set("x-browser-session-exp", String(claims.sessionExp!));
  }
  return new Request(`https://account${path}`, { method, headers });
}

export async function browserConnect(
  request: Request, env: BrowserEnv, dispatch: Dispatch, doFetch: typeof fetch = fetch, now = Date.now(),
): Promise<Response> {
  const url = new URL(request.url);
  if (!originAllowed(request, env) || url.search) return fail(404, "not found");
  const { pathname: path } = url;
  if (path === "/v1/browser/auth/start" || path === "/v1/browser/auth/poll") {
    return request.method === "POST" ? signIn(path, request, env, dispatch, doFetch, now) : fail(405, "method not allowed");
  }

  const upgrade = path === "/v1/browser/connect";
  if (!upgrade && path !== "/v1/browser/socket-ticket" && path !== "/v1/browser/logout") return fail(404, "not found");
  if (request.method !== (upgrade ? "GET" : "POST")) return fail(405, "method not allowed");
  if (upgrade && request.headers.get("upgrade")?.toLowerCase() !== "websocket") return fail(426, "WebSocket upgrade required");
  const token = upgrade
    ? new RegExp(`^${BROWSER_PROTOCOL},\\s*ticket\\.([A-Za-z0-9_.-]+)$`).exec(request.headers.get("sec-websocket-protocol") ?? "")?.[1]
    : /^Bearer ([A-Za-z0-9_.-]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const seconds = Math.floor(now / 1000);
  const claims = token && token.length <= 1024 ? await verifyToken(env.SESSION_SECRET, token, seconds) : null;
  if (!claims || claims.aud !== (upgrade ? "browser-socket" : "browser") || !isUuid(claims.dev) ||
      !boundedInt(claims.gen, 0, 0xffffffff) || !/^gh:[0-9]+$/.test(claims.acct))
    return fail(401, "invalid or expired browser credential");
  if (upgrade && (!isUuid(claims.jti) || !boundedInt(claims.sessionExp, claims.exp, seconds + SESSION_SECONDS)))
    return fail(401, "invalid or expired browser ticket");
  if (!(await env.ACCOUNT_LIMITER.limit({ key: claims.acct })).success) return fail(429, "too many requests");
  if (upgrade) return dispatch(claims.acct, signedRequest(path, "GET", claims));
  if (path === "/v1/browser/logout") {
    const result = await dispatch(claims.acct, signedRequest(path, "POST", claims));
    return result.ok ? reply({ ok: true }) : fail(result.status, "the relay could not remove this browser");
  }
  const check = await dispatch(claims.acct, signedRequest("/v1/token", "POST", claims));
  if (!check.ok) return fail(check.status, "the browser is no longer signed in");
  return reply({ ticket: await signClaims(env.SESSION_SECRET, {
    ...claims, aud: "browser-socket", iat: seconds, exp: Math.min(claims.exp, seconds + TICKET_SECONDS),
    jti: crypto.randomUUID(), sessionExp: claims.exp,
  }) });
}

