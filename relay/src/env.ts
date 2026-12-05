export interface Env {
  ACCOUNT: DurableObjectNamespace;
  AUTH_LIMITER: RateLimit;
  ACCOUNT_LIMITER: RateLimit;
  GLOBAL_AUTH_LIMITER: RateLimit;
  SESSION_SECRET: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** Exact origin of the isolated browser stage. Missing in the standard relay configuration. */
  BROWSER_CONNECT_ORIGIN?: string;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export const fail = (status: number, error: string) => json({ error }, status);
