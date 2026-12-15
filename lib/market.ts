import { getJson } from './http';
import { ROOT, headers } from './coingecko';
import { Call } from './calls';
import { withTrace } from './trace';

export interface FiatInfo {
  code: string;
  name: string;
}

export interface Fng {
  value: number;
  label: string;
  at: string;
  week: number[];
}

export interface FxResponse {
  currency: string;
  fxPerUsd: number;
  solFiat: number | null;
  solAsOf: string | null;
  currencies: FiatInfo[];
  fng: Fng | null;
  market: { capChange24hPct: number; totalCapUsd: number; btcDominancePct: number } | null;
  calls: Call[];
  asOf: string;
}

const TTL_MS = 60_000;
const NOT_CURRENCIES = new Set(['xdr', 'vef']);

interface Base {
  at: number;
  rates: Record<string, { name: string; value: number; type: string }>;
  supported: Set<string>;
  fng: Fng | null;
  market: FxResponse['market'];
  calls: Call[];
}

let base: { at: number; p: Promise<Base> } | null = null;
const sol = new Map<string, { at: number; p: Promise<{ price: number | null; asOf: string | null; calls: Call[] }> }>();

const get = <T>(path: string) => getJson<T>(ROOT + path, { headers: headers() });

async function loadBase(): Promise<Base> {
  const { value, calls } = await withTrace(() =>
    Promise.all([
      get<{ rates: Base['rates'] }>('/exchange_rates'),
      get<string[]>('/simple/supported_vs_currencies'),
      get<{ fear_and_greed: [number, number, string][] }>('/global/fear_and_greed_chart?days=7').catch(() => null),
      get<{ data: { market_cap_change_percentage_24h_usd: number; total_market_cap: { usd: number }; market_cap_percentage: { btc: number } } }>('/global').catch(() => null),
    ]),
  );
  const [er, supported, fg, gl] = value;
  const rows = fg?.fear_and_greed ?? [];
  const last = rows[rows.length - 1];
  return {
    at: Date.now(),
    rates: er.rates,
    supported: new Set(supported),
    fng: last ? { value: last[1], label: last[2], at: new Date(last[0]).toISOString(), week: rows.map((r) => r[1]) } : null,
    market: gl ? { capChange24hPct: gl.data.market_cap_change_percentage_24h_usd, totalCapUsd: gl.data.total_market_cap.usd, btcDominancePct: gl.data.market_cap_percentage.btc } : null,
    calls,
  };
}

async function loadSol(cur: string) {
  const { value, calls } = await withTrace(() => get<{ solana?: Record<string, number> }>(`/simple/price?ids=solana&vs_currencies=${cur}&include_last_updated_at=true`));
  const s = value.solana;
  return { price: s && Number.isFinite(s[cur]) ? s[cur] : null, asOf: s?.last_updated_at ? new Date(s.last_updated_at * 1000).toISOString() : null, calls };
}

export async function fetchFx(want: string): Promise<FxResponse> {
  if (!base || Date.now() - base.at > TTL_MS) {
    const p = loadBase();
    base = { at: Date.now(), p };
    p.catch(() => (base = null));
  }
  const b = await base.p;
  const fiat = Object.entries(b.rates)
    .filter(([code, r]) => r.type === 'fiat' && b.supported.has(code) && !NOT_CURRENCIES.has(code))
    .map(([code, r]) => ({ code: code.toUpperCase(), name: r.name }));
  const key = want.toLowerCase();
  const cur = fiat.some((f) => f.code.toLowerCase() === key) ? key : 'usd';
  let s = sol.get(cur);
  if (!s || Date.now() - s.at > TTL_MS) {
    const p = loadSol(cur);
    s = { at: Date.now(), p };
    sol.set(cur, s);
    p.catch(() => sol.delete(cur));
  }
  const px = await s.p;
  return {
    currency: cur.toUpperCase(),
    fxPerUsd: b.rates[cur].value / b.rates.usd.value,
    solFiat: px.price,
    solAsOf: px.asOf,
    currencies: fiat,
    fng: b.fng,
    market: b.market,
    calls: [...b.calls, ...px.calls],
    asOf: new Date().toISOString(),
  };
}
