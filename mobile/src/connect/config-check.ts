// Pure build-config validator shared by config.ts and Node unit tests.
// Matches src-tauri/src/remote/config.rs client_id charset and requires an HTTPS relay origin.

export interface Build { relay: string; clientId: string }

export const CLIENT_ID_PATTERN = /^[A-Za-z0-9._-]+$/;
export const RELAY_ORIGIN_PATTERN = /^https:\/\/[^/\s?#]+$/;

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function isValidClientId(value: string): boolean {
  return CLIENT_ID_PATTERN.test(value);
}

export function isValidRelayOrigin(value: string): boolean {
  return RELAY_ORIGIN_PATTERN.test(value) && !hasControlChar(value);
}

export function parseConnectConfig(rawRelay?: string, rawClientId?: string): { build: Build | null; problem: string } {
  const relay = (typeof rawRelay === 'string' ? rawRelay : '').trim().replace(/\/+$/, '');
  const clientId = (typeof rawClientId === 'string' ? rawClientId : '').trim();
  const problem =
    !relay ? 'No relay URL was set (VENKYCODE_RELAY_URL).'
    : !isValidRelayOrigin(relay) ? `The relay URL must be https://host with no path (got ${relay}).`
    : !clientId ? 'No GitHub client ID was set (VENKYCODE_GITHUB_CLIENT_ID).'
    : !isValidClientId(clientId) ? 'The GitHub client ID contains invalid characters.'
    : '';
  return { build: problem ? null : { relay, clientId }, problem };
}
