import { AsyncLocalStorage } from 'node:async_hooks';
import { Call, normalizeEndpoint } from './calls';

const store = new AsyncLocalStorage<Call[]>();

export async function withTrace<T>(fn: () => Promise<T>): Promise<{ value: T; calls: Call[] }> {
  const calls: Call[] = [];
  const value = await store.run(calls, fn);
  return { value, calls };
}

export function record(url: string, status: number, ms: number, bytes: number) {
  const calls = store.getStore();
  if (!calls) return;
  const u = new URL(url);
  calls.push({ host: u.host, endpoint: normalizeEndpoint(u.pathname), status, ms: Math.round(ms), bytes, at: new Date().toISOString() });
}
