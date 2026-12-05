/** Read a bounded JSON response with a timeout and optional caller cancellation. */
export async function fetchJson(url: string, init: RequestInit, label: string): Promise<{ status: number; body: any }> {
  const signal = init.signal;
  if (signal?.aborted) throw new Error('Sign-in was cancelled.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 20_000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    if (text.length > 1024 * 1024) throw new Error(`${label} sent a response that is too large.`);
    let body: any = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, body };
  } catch (error) {
    if (signal?.aborted) throw new Error('Sign-in was cancelled.');
    if (controller.signal.aborted) throw new Error(`${label} did not answer in time.`);
    if (error instanceof Error && error.message.startsWith(label)) throw error;
    throw new Error(`Could not reach ${label}. Check your connection.`);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
