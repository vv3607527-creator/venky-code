import { loadIdentity, type Identity } from './identity.ts';
import { connect, displayedFingerprint, type Host, type PairingSocket, post, RelayError } from './protocol.ts';

function mount(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const start = get<HTMLButtonElement>('connect-start');
  const cancel = get<HTMLButtonElement>('connect-cancel');
  const retry = get<HTMLButtonElement>('connect-retry');
  const codePanel = get('connect-github');
  const userCode = get('connect-user-code');
  const status = get('connect-status');
  const ownKey = get('connect-browser-key');
  const form = get<HTMLFormElement>('connect-pair');
  const hosts = get<HTMLSelectElement>('connect-host');
  const hostKey = get<HTMLInputElement>('connect-host-key');
  const pairCode = get<HTMLInputElement>('connect-pair-code');
  const pairButton = get<HTMLButtonElement>('connect-pair-button');
  let abort: AbortController | undefined;
  let identity: Identity | undefined;
  let token: string | undefined;
  let socket: PairingSocket | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;

  const show = (text: string) => { status.textContent = text; };
  const errorMessage = (error: unknown) => error instanceof RelayError ? error.message :
    error instanceof Error && error.name === 'Error' ? error.message : 'Could not reach Connect. Try again.';
  const updateHosts = (list: Host[]) => {
    const choice = hosts.value;
    hosts.replaceChildren(new Option('Choose a computer', ''));
    for (const device of list) hosts.add(new Option(device.name, device.id));
    if (list.some(device => device.id === choice)) hosts.value = choice;
    form.hidden = list.length === 0;
    if (!list.length) show('Waiting for an online computer with remote control enabled.');
    else if (status.textContent?.startsWith('Waiting')) show('Choose a computer to pair.');
  };

  function reset() {
    abort?.abort();
    abort = undefined;
    socket?.close();
    socket = undefined;
    identity?.secret.fill(0);
    identity = undefined;
    token = undefined;
    clearTimeout(deadline);
    start.hidden = false;
    start.disabled = false;
    cancel.hidden = retry.hidden = codePanel.hidden = form.hidden = ownKey.hidden = true;
    userCode.textContent = ownKey.textContent = '';
    form.reset();
    hosts.replaceChildren();
  }

  function sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const stopped = () => { clearTimeout(timer); reject(signal.reason); };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', stopped);
        resolve();
      }, ms);
      signal.addEventListener('abort', stopped, { once: true });
    });
  }

  async function attach(signal: AbortSignal) {
    if (!identity || !token || socket) return;
    retry.hidden = true;
    show('Waiting for the relay connection.');
    try {
      socket = await connect(identity, token, signal, (list) => {
        if (!signal.aborted) updateHosts(list);
      }, () => {
        if (signal.aborted) return;
        socket = undefined;
        form.hidden = true;
        pairCode.value = '';
        show('Disconnected from the relay.');
        retry.hidden = false;
      });
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof RelayError && error.status === 401) reset();
      else retry.hidden = false;
      show(errorMessage(error));
    }
  }

  start.addEventListener('click', async () => {
    reset();
    const current = abort = new AbortController();
    const { signal } = current;
    start.hidden = true;
    cancel.textContent = 'Cancel sign-in';
    cancel.hidden = false;
    show('Preparing this browser’s device key.');
    try {
      const loaded = await loadIdentity().catch(() => { throw new Error('Could not save a device key in this browser.'); });
      if (signal.aborted) { loaded.secret.fill(0); return; }
      identity = loaded;
      show('Starting GitHub sign-in.');
      let challenge = await post('auth/start', signal, { device: {
        id: loaded.id, name: 'Web companion', platform: 'web', publicKey: loaded.publicKey,
      } });
      if (typeof challenge.userCode !== 'string' || !/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(challenge.userCode) ||
          typeof challenge.expiresAt !== 'number' || !Number.isFinite(challenge.expiresAt)) throw new Error('The relay returned an invalid sign-in code.');
      const end = challenge.expiresAt;
      userCode.textContent = challenge.userCode;
      codePanel.hidden = false;
      show('Waiting for GitHub approval.');
      for (;;) {
        const { interval, challenge: key } = challenge;
        if (typeof interval !== 'number' || !Number.isFinite(interval) || interval < 1 || interval > 1800 ||
            typeof key !== 'string' || key.length > 2048) throw new Error('The relay returned an invalid sign-in code.');
        await sleep(Math.min(interval * 1000, Math.max(0, end - Date.now())), signal);
        if (Date.now() >= end) throw new Error('The sign-in code expired. Start again.');
        challenge = await post('auth/poll', signal, { challenge: key });
        if (signal.aborted) return;
        if (typeof challenge.token !== 'string') continue;
        if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(challenge.token) || challenge.token.length > 1024 ||
            typeof challenge.expiresAt !== 'number' || !Number.isFinite(challenge.expiresAt) ||
            challenge.expiresAt <= Date.now() || challenge.expiresAt > Date.now() + 3_600_000) throw new Error('The relay returned an invalid session.');
        token = challenge.token;
        deadline = setTimeout(() => { reset(); show('This browser’s Connect session expired. Sign in again.'); }, challenge.expiresAt - Date.now());
        break;
      }
      userCode.textContent = '';
      codePanel.hidden = true;
      cancel.textContent = 'Sign out';
      ownKey.textContent = `This browser’s key is ${displayedFingerprint(loaded.publicKey).match(/.{4}/g)!.join(' ')}.`;
      ownKey.hidden = false;
      await attach(signal);
    } catch (error) {
      if (signal.aborted) return;
      reset();
      show(errorMessage(error));
    }
  });

  retry.addEventListener('click', () => { if (abort) void attach(abort.signal); });
  cancel.addEventListener('click', async () => {
    const credential = token;
    reset();
    start.disabled = true;
    show(credential ? 'Signing out.' : 'Sign-in cancelled.');
    if (credential) {
      try {
        await post('logout', new AbortController().signal, undefined, credential);
        show('Signed out. The relay removed this browser from the account.');
      } catch (error) {
        show(error instanceof RelayError && error.status === 401 ? 'Signed out.' :
          'Signed out here. The relay could not remove this browser. You can remove it in desktop settings.');
      }
    }
    start.disabled = false;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const connection = socket;
    const signal = abort?.signal;
    if (!connection || !signal || pairButton.disabled) return;
    pairButton.disabled = true;
    try {
      const expected = hostKey.value.replace(/\s/g, '').toLowerCase();
      const code = pairCode.value.replace(/\s/g, '');
      pairCode.value = '';
      const scope = await connection.pair(hosts.value, expected, code);
      if (signal.aborted) return;
      form.reset();
      show(`Paired with ${scope} access.`);
    } catch (error) {
      if (!signal.aborted) show(errorMessage(error));
    } finally {
      pairButton.disabled = false;
    }
  });

  start.disabled = !isSecureContext || typeof crypto.subtle === 'undefined';
  if (start.disabled) show('Connect requires a secure browser context.');
  window.addEventListener('pagehide', reset);
}

const root = document.querySelector<HTMLElement>('[data-browser-connect]');
if (root) mount(root);
