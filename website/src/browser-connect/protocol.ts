import { fingerprint, open, pairKey, seal, uuid } from '../../../mobile/src/connect/crypto.ts';
import { Pending, Replay } from '../../../mobile/src/connect/rpc.ts';
import type { Identity } from './identity.ts';

const PROTOCOL = 'venky-browser-v1';
const TICKET = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_FRAME = 256 * 1024;
const MAX_REPLY = 16 * 1024;

type Json = Record<string, unknown>;

export class RelayError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function post(path: string, signal: AbortSignal, body?: unknown, token?: string): Promise<Json> {
  const headers = new Headers();
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (token) headers.set('authorization', `Bearer ${token}`);
  const response = await fetch(`/v1/browser/${path}`, {
    method: 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
  });
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > MAX_REPLY) {
        void reader.cancel().catch(() => {});
        throw new Error('The relay returned too much data.');
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  }
  const data = json(text);
  if (!response.ok) {
    throw new RelayError(response.status, typeof data?.error === 'string' ? data.error.slice(0, 180) : 'The relay refused the request.');
  }
  if (!data) throw new Error('The relay sent an unreadable reply.');
  return data;
}

function json(text: string): Json | null {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Json : null;
  } catch { return null; }
}

export interface Host {
  id: string;
  name: string;
  publicKey: string;
}

function host(value: unknown): value is Host {
  if (!value || typeof value !== 'object') return false;
  const row = value as Json;
  return row.online === true && row.host === true && typeof row.id === 'string' && UUID.test(row.id) &&
    typeof row.name === 'string' && row.name.length <= 128 &&
    typeof row.publicKey === 'string' && row.publicKey.length === 44 && !!fingerprint(row.publicKey);
}

export const displayedFingerprint = (key: string) => fingerprint(key).slice(0, 16);

/** The staging viewer can redeem a desktop code. Presence alone never authenticates a host. */
export class PairingSocket {
  private readonly pending = new Pending();
  private readonly replay = new Replay();
  private key: { device: string; bytes: Uint8Array } | null = null;
  private hosts: Host[] = [];

  constructor(
    private readonly socket: WebSocket,
    private readonly identity: Identity,
    onHosts: (hosts: Host[]) => void,
    onClose: () => void,
  ) {
    const ping = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) socket.send('ping');
    }, 25_000);
    const connected = setTimeout(() => {
      if (socket.readyState === WebSocket.CONNECTING) this.close();
    }, 12_000);
    socket.addEventListener('open', () => {
      clearTimeout(connected);
      if (socket.protocol !== PROTOCOL) this.close();
    }, { once: true });
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string' || event.data.length > MAX_FRAME) return;
      const frame = json(event.data);
      if (!frame) return;
      if (frame.kind === 'presence' && Array.isArray(frame.devices) && frame.devices.length <= 10) {
        this.hosts = frame.devices.filter(host).filter(device => device.id !== identity.id);
        onHosts(this.hosts);
        return;
      }
      if (frame.kind === 'undeliverable' && typeof frame.to === 'string' && typeof frame.ref === 'string') {
        this.pending.fail(frame.to, frame.ref, 'The relay could not reach this computer. Try again.');
        return;
      }
      const key = this.key;
      if (!key || frame.from !== key.device || frame.to !== identity.id || typeof frame.body !== 'string') return;
      let answer: Json | null;
      try { answer = json(open(key.bytes, key.device, identity.id, frame.body)); }
      catch { return; }
      if (answer?.type === 'res' && this.replay.check(answer.ts, answer.nonce)) this.pending.resolve(key.device, answer);
    });
    socket.addEventListener('close', () => {
      clearInterval(ping);
      clearTimeout(connected);
      this.pending.failAll('The connection to the relay closed.');
      this.key?.bytes.fill(0);
      this.key = null;
      this.hosts = [];
      onClose();
    }, { once: true });
  }

  close() { this.socket.close(); }

  async pair(hostId: string, expected: string, code: string): Promise<string> {
    const device = this.hosts.find(entry => entry.id === hostId);
    if (!device || this.socket.readyState !== WebSocket.OPEN) throw new Error('Choose an online computer.');
    if (!/^[0-9a-f]{16}$/.test(expected) || displayedFingerprint(device.publicKey) !== expected)
      throw new Error('The computer key does not match. Check the key shown in desktop settings.');
    if (!/^\d{6}$/.test(code)) throw new Error('Enter the six-digit pairing code.');
    const { identity } = this;
    const id = uuid();
    const message = { type: 'req', id, method: 'pair.redeem', params: { code }, ts: Date.now(), nonce: uuid() };
    const key = { device: device.id, bytes: pairKey(identity.secret, identity.id, device.publicKey, device.id) };
    this.key = key;
    try {
      const body = seal(key.bytes, identity.id, device.id, JSON.stringify(message));
      const reply = this.pending.wait(device.id, id, 20_000);
      try { this.socket.send(JSON.stringify({ to: device.id, body, ref: id })); }
      catch { this.pending.fail(device.id, id, 'The connection to the relay closed.'); }
      const result = await reply as Json | null;
      if (result?.scope === 'view' || result?.scope === 'control' || result?.scope === 'full') return result.scope;
      throw new Error('The computer returned an unreadable access level.');
    } finally {
      key.bytes.fill(0);
      if (this.key === key) this.key = null;
    }
  }
}

export async function connect(
  identity: Identity, token: string, signal: AbortSignal, onHosts: (hosts: Host[]) => void, onClose: () => void,
): Promise<PairingSocket> {
  const data = await post('socket-ticket', signal, undefined, token);
  if (typeof data.ticket !== 'string' || data.ticket.length > 1024 || !TICKET.test(data.ticket))
    throw new Error('The relay did not issue a browser socket ticket.');
  signal.throwIfAborted();
  const url = new URL('/v1/browser/connect', location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return new PairingSocket(new WebSocket(url, [PROTOCOL, `ticket.${data.ticket}`]), identity, onHosts, onClose);
}
