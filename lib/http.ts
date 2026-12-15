import { record } from './trace';

export async function getJson<T>(url: string, init: RequestInit = {}, attempts = 4): Promise<T> {
  let last = '';
  for (let i = 0; i < attempts; i++) {
    const t0 = performance.now();
    const res = await fetch(url, { ...init, cache: 'no-store' });
    const text = await res.text();
    record(url, res.status, performance.now() - t0, text.length);
    if (res.ok) return JSON.parse(text) as T;
    last = `${res.status} ${text.slice(0, 200)}`;
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, 400 * 2 ** i));
  }
  throw new Error(`request failed: ${last}`);
}

export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}
