import { PnlRow, TradeAttrs, fetchPnlPage, fetchTradesPage, MAX_PAGES } from './coingecko';
import { mapLimit } from './http';
import { OUTLIER_USD, USDC_MINT, USDT_MINT, WSOL_MINT } from './types';

const WINDOW_DAYS = 29;
const MAX_PAGES_PER_WINDOW = 12;
const QUOTE_SIDE = new Set([USDC_MINT, USDT_MINT, WSOL_MINT]);

export interface RealizedYtd {
  netUsd: number;
  gainUsd: number;
  lossUsd: number;
  sells: number;
  costedSells: number;
  uncostedSells: number;
  uncostedProceedsUsd: number;
}

export interface GainsResult {
  state: 'ytd' | 'lifetime' | 'none';
  year: number;
  realizedUsd: number;
  label: string;
  since: string;
  sells: number;
  costedSells: number;
  uncostedSells: number;
  trades: number;
  truncated: boolean;
  lifetimeRealizedUsd: number | null;
  asOf: string;
}

export function ytdWindows(now: Date): { from: string; to: string }[] {
  const start = Date.UTC(now.getUTCFullYear(), 0, 1);
  const step = WINDOW_DAYS * 86_400_000;
  const out: { from: string; to: string }[] = [];
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16);
  for (let t = start; t < now.getTime(); t += step) out.push({ from: iso(t), to: iso(Math.min(t + step, now.getTime())) });
  return out;
}

/** CoinGecko average cost first; for tokens outside its PnL list, the average price of this wallet's own CoinGecko-recorded buys. */
export function withBuyAverages(trades: TradeAttrs[], avgCostByMint: Map<string, number>): Map<string, number> {
  const bought = new Map<string, { usd: number; amount: number }>();
  for (const t of trades) {
    if (t.kind !== 'buy' || t.is_anomalous || QUOTE_SIDE.has(t.to_token_address) || avgCostByMint.has(t.to_token_address)) continue;
    const usd = Number(t.volume_in_usd);
    const amount = Number(t.to_token_amount);
    if (!(usd > 0) || !(amount > 0)) continue;
    const b = bought.get(t.to_token_address) ?? { usd: 0, amount: 0 };
    b.usd += usd;
    b.amount += amount;
    bought.set(t.to_token_address, b);
  }
  const out = new Map(avgCostByMint);
  for (const [mint, b] of bought) out.set(mint, b.usd / b.amount);
  return out;
}

export function realizedFromTrades(trades: TradeAttrs[], avgCostByMint: Map<string, number>, sinceMs: number): RealizedYtd {
  const r: RealizedYtd = { netUsd: 0, gainUsd: 0, lossUsd: 0, sells: 0, costedSells: 0, uncostedSells: 0, uncostedProceedsUsd: 0 };
  for (const t of trades) {
    if (t.kind !== 'sell' || t.is_anomalous || QUOTE_SIDE.has(t.from_token_address)) continue;
    if (Date.parse(t.block_timestamp) < sinceMs) continue;
    const proceeds = Number(t.volume_in_usd);
    const amount = Number(t.from_token_amount);
    if (!Number.isFinite(proceeds) || !Number.isFinite(amount)) continue;
    r.sells++;
    const avg = avgCostByMint.get(t.from_token_address);
    if (!(avg !== undefined && avg > 0)) {
      r.uncostedSells++;
      r.uncostedProceedsUsd += proceeds;
      continue;
    }
    const pnl = proceeds - amount * avg;
    r.costedSells++;
    r.netUsd += pnl;
    if (pnl >= 0) r.gainUsd += pnl;
    else r.lossUsd += -pnl;
  }
  return r;
}

async function fetchAllPnlRows(wallet: string) {
  const first = await fetchPnlPage(wallet, 1);
  const pages = Math.min(MAX_PAGES, Math.ceil(first.total_tokens / (first.token_stats.length || 1)) || 1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPnlPage(wallet, i + 2)));
  return { first, rows: [first, ...rest].flatMap((p) => p.token_stats) as PnlRow[] };
}

async function fetchWindow(wallet: string, w: { from: string; to: string }) {
  const trades = new Map<string, TradeAttrs>();
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES_PER_WINDOW; page++) {
    const p = await fetchTradesPage(wallet, w.from, w.to, cursor);
    for (const t of p.trades) trades.set(t.id, t.attributes);
    cursor = p.nextCursor;
    if (!cursor) return { trades, truncated: false };
  }
  return { trades, truncated: true };
}

export async function ytdGains(wallet: string, now = new Date()): Promise<GainsResult> {
  const year = now.getUTCFullYear();
  const since = `${year}-01-01`;
  const sinceMs = Date.UTC(year, 0, 1);
  const [{ first, rows }, windows] = [await fetchAllPnlRows(wallet), ytdWindows(now)];
  const avg = new Map<string, number>();
  for (const row of rows) {
    const a = Number(row.average_buy_price_usd ?? 0);
    if (a > 0) avg.set(row.address, a);
  }
  const lifetime = Number(first.total_realized_pnl_usd);
  const lifetimeRealizedUsd = Number.isFinite(lifetime) ? lifetime : null;

  if (Math.abs(lifetime) > OUTLIER_USD) {
    return { year, since, state: 'none', realizedUsd: 0, label: '', sells: 0, costedSells: 0, uncostedSells: 0, trades: 0, truncated: false, lifetimeRealizedUsd, asOf: now.toISOString() };
  }
  const byId = new Map<string, TradeAttrs>();
  let truncated = false;
  let failed = false;
  try {
    const results = await mapLimit(windows, 6, (w) => fetchWindow(wallet, w));
    for (const res of results) {
      truncated ||= res.truncated;
      for (const [id, t] of res.trades) byId.set(id, t);
    }
  } catch {
    failed = true;
    byId.clear();
  }
  const trades = [...byId.values()];

  const base = { year, since, trades: trades.length, truncated, lifetimeRealizedUsd, asOf: now.toISOString() };
  const ytd = realizedFromTrades(trades, withBuyAverages(trades, avg), sinceMs);
  if (!failed && trades.length > 0 && ytd.costedSells > 0) {
    return {
      ...base,
      state: 'ytd',
      realizedUsd: ytd.netUsd,
      label: 'CoinGecko average cost, sells since 1 Jan',
      sells: ytd.sells,
      costedSells: ytd.costedSells,
      uncostedSells: ytd.uncostedSells,
    };
  }
  if (lifetimeRealizedUsd !== null) {
    return { ...base, state: 'lifetime', realizedUsd: lifetimeRealizedUsd, label: 'Lifetime realized PnL from CoinGecko, not just this year', sells: 0, costedSells: 0, uncostedSells: 0 };
  }
  return { ...base, state: 'none', realizedUsd: 0, label: '', sells: 0, costedSells: 0, uncostedSells: 0 };
}
