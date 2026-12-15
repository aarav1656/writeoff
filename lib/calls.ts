export interface Call {
  host: string;
  endpoint: string;
  status: number;
  ms: number;
  bytes: number;
  at: string;
}

export const COINGECKO_HOST = 'pro-api.coingecko.com';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function normalizeEndpoint(pathname: string): string {
  return pathname
    .replace(/^\/api\/v3/, '')
    .split('/')
    .map((seg) => {
      const parts = seg.split(',');
      if (parts.length > 1 && parts.every((p) => BASE58.test(p))) return '{addresses}';
      return BASE58.test(seg) ? '{address}' : seg;
    })
    .join('/');
}

export interface EndpointStat {
  endpoint: string;
  count: number;
  medianMs: number;
  maxMs: number;
  ok: number;
  retried: number;
  bytes: number;
}

export function summarize(calls: Call[]): EndpointStat[] {
  const seen = new Set<string>();
  const by = new Map<string, Call[]>();
  for (const c of calls) {
    if (c.host !== COINGECKO_HOST) continue;
    const key = c.endpoint + '|' + c.at + '|' + c.ms;
    if (seen.has(key)) continue;
    seen.add(key);
    by.set(c.endpoint, [...(by.get(c.endpoint) ?? []), c]);
  }
  return [...by.entries()]
    .map(([endpoint, cs]) => {
      const ms = cs.map((c) => c.ms).sort((a, b) => a - b);
      return {
        endpoint,
        count: cs.length,
        medianMs: ms[Math.floor(ms.length / 2)],
        maxMs: ms[ms.length - 1],
        ok: cs.filter((c) => c.status >= 200 && c.status < 300).length,
        retried: cs.filter((c) => c.status === 429 || c.status >= 500).length,
        bytes: cs.reduce((s, c) => s + c.bytes, 0),
      };
    })
    .sort((a, b) => b.count - a.count || a.endpoint.localeCompare(b.endpoint));
}
