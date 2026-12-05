import { generateSecret, decodeSecret, publicKey, uuid } from '../../../mobile/src/connect/crypto.ts';

interface StoredIdentity {
  id: string;
  wrapper: CryptoKey;
  encrypted: ArrayBuffer;
  iv: Uint8Array<ArrayBuffer>;
}

export interface Identity {
  id: string;
  secret: Uint8Array;
  publicKey: string;
}

const aad = (id: string) => new TextEncoder().encode(`venky-browser-key:${id}`);

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('venky-connect-browser', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('identity');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** This dedicated origin retains a wrapped device key and a non-exportable AES key.
 * GitHub and relay credentials, pairing codes, and remote replies never go into storage. */
export async function loadIdentity(): Promise<Identity> {
  const id = uuid();
  const secret = decodeSecret(generateSecret())!;
  const wrapper = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad(id) }, wrapper, new Uint8Array(secret),
  );
  secret.fill(0);
  const next = { id, wrapper, iv, encrypted } satisfies StoredIdentity;
  const db = await database();
  try {
    const stored = await new Promise<StoredIdentity>((resolve, reject) => {
      const transaction = db.transaction('identity', 'readwrite');
      const store = transaction.objectStore('identity');
      const entry = store.get('this-browser');
      let chosen = next;
      entry.onsuccess = () => {
        if (entry.result === undefined) store.add(next, 'this-browser');
        else chosen = entry.result as StoredIdentity;
      };
      transaction.oncomplete = () => resolve(chosen);
      transaction.onabort = () => reject(transaction.error);
    });
    const raw = new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: stored.iv, additionalData: aad(stored.id) }, stored.wrapper, stored.encrypted,
    ));
    return { id: stored.id, secret: raw, publicKey: publicKey(raw) };
  } finally {
    db.close();
  }
}
