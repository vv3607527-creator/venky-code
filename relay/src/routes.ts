export function isKnownRoute(path: string): boolean {
  return path === "/v1/connect" || path === "/v1/account" || path === "/v1/devices" || path === "/v1/token" || path.startsWith("/v1/devices/");
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export function healthRoute(path: string, method: string): Response | null {
  if (path !== "/health") return null;
  return method === "GET" ? jsonResponse({ ok: true }) : jsonResponse({ error: "method not allowed" }, 405);
}

/** Missing or empty CF-Connecting-IP falls back to a shared "unknown" bucket so rate limiting never crashes or bypasses. */
export function clientIp(headers: Pick<Headers, "get">): string {
  return headers.get("CF-Connecting-IP")?.trim() || "unknown";
}
