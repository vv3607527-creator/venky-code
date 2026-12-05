export const BROWSER_PROTOCOL = "venky-browser-v1";
export const CREATE_BROWSER_TICKETS =
  "CREATE TABLE IF NOT EXISTS browser_tickets (id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)";

interface Sql {
  exec<T extends { id: string }>(query: string, ...values: (string | number)[]): { toArray(): T[] };
}

/** Runs synchronously inside the account Durable Object so concurrent upgrades cannot reuse the ticket. */
export function consumeBrowserTicket(sql: Sql, id: string, expiresAt: number, now: number): boolean {
  if (expiresAt <= now) return false;
  sql.exec("DELETE FROM browser_tickets WHERE expires_at <= ?", now);
  return sql.exec<{ id: string }>(
    "INSERT OR IGNORE INTO browser_tickets (id, expires_at) VALUES (?, ?) RETURNING id", id, expiresAt,
  ).toArray().length === 1;
}
