import { getJson } from './http';

const ROOT = 'https://pro-api.coingecko.com/api/v3';
const NET = '/onchain/networks/solana';
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const DAY = 86_400_000;
export const CACHE_MS = 5 * 60_000;
const FIRST_BUY_WINDOW_DAYS = 29;
const FIRST_BUY_MAX_WINDOWS = 6;
const TRADE_PAGES = 3;
const LIQ_PAGES = 4;
const LIQ_DEXES = 3;

export const isMint = (s: string) => BASE58.test(s);

function headers() {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error('COINGECKO_API_KEY is not configured');
  return { 'x-cg-pro-api-key': key, accept: 'application/json' };
}

const get = <T>(path: string) => getJson<T>(ROOT + path, { headers: headers() });

export interface TokenFacts {
  name: string;
  symbol: string;
  gtScore: number | null;
  gtVerified: boolean;
  freezeAuthorityLive: boolean | null;
  mintAuthorityLive: boolean | null;
  holdersCount: number | null;
  twitter: string | null;
  website: string | null;
  launchpadCompletedAt: string | null;
}

export interface ChartPoint {
  t: number;
  close: number;
  high: number;
  low: number;
}

export interface Removal {
  at: string;
  usd: number;
  tx: string;
  sharePct: number | null;
}

export interface Liquidity {
  pool: string;
  poolName: string;
  dex: string;
  reserveUsd: number | null;
  events: number;
  oldest: string | null;
  biggestRemoval: Removal | null;
  removedUsd: number;
}

export interface Holders {
  top10Pct: number | null;
  lpPct: number | null;
  count: number | null;
  countThen: number | null;
  thenAt: string | null;
  trendPct: number | null;
}

export interface Pressure {
  trades: number;
  spanHours: number;
  buys: number;
  sells: number;
  buyUsd: number;
  sellUsd: number;
  sellSharePct: number | null;
}

export interface Core {
  mint: string;
  asOf: string;
  token: TokenFacts | null;
  priceNowUsd: number | null;
  chart: ChartPoint[] | null;
  liquidity: Liquidity | null;
  liquidityNote: string | null;
  holders: Holders | null;
  pressure: Pressure | null;
  unavailable: Record<string, string>;
}

export type Tone = 'bad' | 'warn' | 'ok';
export interface Finding {
  key: 'freeze' | 'mint' | 'price' | 'liquidity' | 'holders' | 'pressure';
  tone: Tone;
  text: string;
}

export interface Verdict {
  headline: string;
  findings: Finding[];
}

export interface FirstBuy {
  at: string;
  usd: number | null;
  priceUsd: number | null;
}

export interface Postmortem extends Core {
  firstBuy: FirstBuy | null;
  verdict: Verdict;
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' || typeof v === 'number' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 160);

async function attempt<T>(out: Record<string, string>, key: string, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (e) {
    out[key] = errText(e);
    return null;
  }
}

interface InfoBody {
  data: { attributes: {
    name: string; symbol: string; gt_score: number | null; gt_verified: boolean;
    freeze_authority: string | null; mint_authority: string | null;
    holders?: { count: number | null };
    twitter_handle: string | null; websites: string[] | null;
    launchpad_details?: { completed_at?: string | null };
  } };
}

export function readInfo(b: InfoBody): TokenFacts {
  const a = b.data.attributes;
  const live = (v: string | null) => (v === null || v === undefined ? null : v.toLowerCase() !== 'no');
  return {
    name: a.name,
    symbol: a.symbol,
    gtScore: num(a.gt_score),
    gtVerified: !!a.gt_verified,
    freezeAuthorityLive: live(a.freeze_authority),
    mintAuthorityLive: live(a.mint_authority),
    holdersCount: num(a.holders?.count),
    twitter: a.twitter_handle || null,
    website: a.websites?.[0] || null,
    launchpadCompletedAt: a.launchpad_details?.completed_at ?? null,
  };
}

/** CoinGecko returns candles newest first; the chart wants oldest first. */
export function readCandles(list: number[][]): ChartPoint[] {
  return list
    .filter((c) => c.length >= 5 && c.every((x) => Number.isFinite(x)))
    .map((c) => ({ t: c[0] * 1000, high: c[2], low: c[3], close: c[4] }))
    .sort((x, y) => x.t - y.t);
}

interface TradeAttr { block_timestamp: string; from_token_address: string; to_token_address: string; volume_in_usd: string | null; is_anomalous: boolean }

/** A sell is a trade that moves the token out of a pool-side wallet's hands: the token is the from side. */
export function readPressure(trades: TradeAttr[], mint: string, now: number): Pressure | null {
  const within = trades.filter((t) => !t.is_anomalous && now - Date.parse(t.block_timestamp) <= DAY);
  if (!within.length) return null;
  let buys = 0, sells = 0, buyUsd = 0, sellUsd = 0;
  for (const t of within) {
    const v = num(t.volume_in_usd) ?? 0;
    if (t.from_token_address === mint) { sells++; sellUsd += v; }
    else if (t.to_token_address === mint) { buys++; buyUsd += v; }
  }
  const oldest = Math.min(...within.map((t) => Date.parse(t.block_timestamp)));
  const total = buyUsd + sellUsd;
  return { trades: buys + sells, spanHours: Math.max(0.01, (now - oldest) / 3_600_000), buys, sells, buyUsd, sellUsd, sellSharePct: total > 0 ? (sellUsd / total) * 100 : null };
}

interface HolderRow { label: string | null; percentage: string }

export function readHolders(rows: HolderRow[], chart: [string, number][] | null, count: number | null): Holders {
  const nonLp = rows.filter((r) => r.label !== 'LP').slice(0, 10);
  const top10 = nonLp.length === 10 ? nonLp.reduce((s, r) => s + (num(r.percentage) ?? 0), 0) : null;
  const lp = rows.filter((r) => r.label === 'LP').reduce((s, r) => s + (num(r.percentage) ?? 0), 0);
  const first = chart?.[0];
  const last = chart?.[chart.length - 1];
  const now = last ? last[1] : count;
  return {
    top10Pct: top10,
    lpPct: rows.some((r) => r.label === 'LP') ? lp : null,
    count: now ?? null,
    countThen: first ? first[1] : null,
    thenAt: first ? first[0] : null,
    trendPct: first && now !== null && now !== undefined && first[1] > 0 ? ((now - first[1]) / first[1]) * 100 : null,
  };
}

interface LiqAttr { block_timestamp: string; tx_hash: string; kind: string; volume_in_usd: string | null }

export function readRemovals(events: LiqAttr[], reserveUsd: number | null): Pick<Liquidity, 'events' | 'oldest' | 'biggestRemoval' | 'removedUsd'> {
  const removes = events.filter((e) => e.kind === 'remove');
  let best: LiqAttr | null = null;
  let sum = 0;
  for (const e of removes) {
    const v = num(e.volume_in_usd) ?? 0;
    sum += v;
    if (!best || v > (num(best.volume_in_usd) ?? 0)) best = e;
  }
  const bestUsd = best ? num(best.volume_in_usd) ?? 0 : 0;
  const times = removes.map((e) => Date.parse(e.block_timestamp));
  return {
    events: removes.length,
    oldest: times.length ? new Date(Math.min(...times)).toISOString() : null,
    biggestRemoval: best ? { at: best.block_timestamp, usd: bestUsd, tx: best.tx_hash, sharePct: reserveUsd && reserveUsd > 0 ? (bestUsd / reserveUsd) * 100 : null } : null,
    removedUsd: sum,
  };
}

async function loadLiquidity(pools: PoolRow[], out: Record<string, string>): Promise<{ liquidity: Liquidity | null; note: string | null }> {
  let note: string | null = null;
  for (const p of pools.slice(0, LIQ_DEXES)) {
    const reserve = num(p.attributes.reserve_in_usd);
    const events: LiqAttr[] = [];
    let cursor = '';
    try {
      for (let i = 0; i < LIQ_PAGES; i++) {
        const body = await get<{ data: { attributes: LiqAttr }[]; meta?: { next_cursor: string | null } }>(
          `${NET}/pools/${p.attributes.address}/liquidity_events?kind=remove&per_page=50${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`,
        );
        events.push(...body.data.map((d) => d.attributes));
        cursor = body.meta?.next_cursor ?? '';
        if (!cursor) break;
      }
    } catch (e) {
      const m = errText(e);
      if (m.includes('400')) { note = 'CoinGecko tracks liquidity events for PumpSwap and Meteora DAMM v2 pools only'; continue; }
      out.liquidity = m;
      return { liquidity: null, note };
    }
    return {
      liquidity: { pool: p.attributes.address, poolName: p.attributes.name, dex: p.relationships.dex.data.id, reserveUsd: reserve, ...readRemovals(events, reserve) },
      note: null,
    };
  }
  return { liquidity: null, note: note ?? 'No pool found for this token' };
}

interface PoolRow { attributes: { address: string; name: string; reserve_in_usd: string; token_price_usd: string }; relationships: { dex: { data: { id: string } } } }

async function loadCore(mint: string): Promise<Core> {
  const unavailable: Record<string, string> = {};
  const now = Date.now();
  const [info, pools, ohlcv, top, hchart, trades] = await Promise.all([
    attempt(unavailable, 'info', () => get<InfoBody>(`${NET}/tokens/${mint}/info`)),
    attempt(unavailable, 'pools', () => get<{ data: PoolRow[] }>(`${NET}/tokens/${mint}/pools?include=dex`)),
    attempt(unavailable, 'chart', () => get<{ data: { attributes: { ohlcv_list: number[][] } } }>(`${NET}/tokens/${mint}/ohlcv/day?limit=1000&include_empty_intervals=true`)),
    attempt(unavailable, 'holders', () => get<{ data: { attributes: { holders: HolderRow[] } } }>(`${NET}/tokens/${mint}/top_holders?holders=40`)),
    attempt(unavailable, 'holderTrend', () => get<{ data: { attributes: { token_holders_list: [string, number][] } } }>(`${NET}/tokens/${mint}/holders_chart?days=30`)),
    attempt(unavailable, 'pressure', async () => {
      const all: TradeAttr[] = [];
      let cursor = '';
      for (let i = 0; i < TRADE_PAGES; i++) {
        const body = await get<{ data: { attributes: TradeAttr }[]; meta?: { next_cursor: string | null } }>(
          `${NET}/tokens/${mint}/trades?per_page=300${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`,
        );
        all.push(...body.data.map((d) => d.attributes));
        cursor = body.meta?.next_cursor ?? '';
        const oldest = all.length ? Date.parse(all[all.length - 1].block_timestamp) : now;
        if (!cursor || now - oldest > DAY) break;
      }
      return all;
    }),
  ]);

  const token = info ? readInfo(info) : null;
  const poolRows = pools?.data ?? [];
  const chart = ohlcv ? readCandles(ohlcv.data.attributes.ohlcv_list) : null;
  const priceNow = num(poolRows[0]?.attributes.token_price_usd) ?? (chart?.length ? chart[chart.length - 1].close : null);
  let liquidity: Liquidity | null = null;
  let liquidityNote: string | null = null;
  if (pools) ({ liquidity, note: liquidityNote } = await loadLiquidity(poolRows, unavailable));

  return {
    mint,
    asOf: new Date(now).toISOString(),
    token,
    priceNowUsd: priceNow,
    chart,
    liquidity,
    liquidityNote,
    holders: top ? readHolders(top.data.attributes.holders, hchart?.data.attributes.token_holders_list ?? null, token?.holdersCount ?? null) : null,
    pressure: trades ? readPressure(trades, mint, now) : null,
    unavailable,
  };
}

const coreCache = new Map<string, { at: number; ttl: number; value: Promise<Core> }>();

/** One shared read per mint per 5 minutes; a read with failed sections is kept for 20 seconds only. */
export function getCore(mint: string): Promise<Core> {
  const hit = coreCache.get(mint);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.value;
  const value = loadCore(mint);
  const entry = { at: Date.now(), ttl: CACHE_MS, value };
  coreCache.set(mint, entry);
  value.then(
    (c) => { if (Object.keys(c.unavailable).length) entry.ttl = 20_000; },
    () => coreCache.delete(mint),
  );
  return value;
}

interface WalletTradeAttr { block_timestamp: string; to_token_address: string; from_token_address: string; volume_in_usd: string | null; to_token_amount: string }

/** Earliest buy of this mint by the wallet inside the last six 29-day windows (CoinGecko caps a wallet range at 30 days). */
export async function walletFirstBuy(wallet: string, mint: string, since: number): Promise<FirstBuy | null> {
  const now = Date.now();
  const step = FIRST_BUY_WINDOW_DAYS * DAY;
  const wins: [number, number][] = [];
  for (let to = now, i = 0; i < FIRST_BUY_MAX_WINDOWS && to > since - DAY; i++, to -= step) wins.push([Math.max(to - step, since - DAY), to]);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16);
  const pages = await Promise.all(wins.map(async ([from, to]) => {
    const rows: WalletTradeAttr[] = [];
    let cursor = '';
    for (let i = 0; i < 3; i++) {
      const body = await get<{ data: { attributes: WalletTradeAttr }[]; meta?: { next_cursor: string | null } }>(
        `${NET}/wallets/${wallet}/trades?token=${mint}&from=${iso(from)}&to=${iso(to)}&per_page=300${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`,
      );
      rows.push(...body.data.map((d) => d.attributes));
      cursor = body.meta?.next_cursor ?? '';
      if (!cursor) break;
    }
    return rows;
  }));
  return pickFirstBuy(pages.flat(), mint);
}

export function pickFirstBuy(rows: WalletTradeAttr[], mint: string): FirstBuy | null {
  const buys = rows.filter((r) => r.to_token_address === mint).sort((a, b) => Date.parse(a.block_timestamp) - Date.parse(b.block_timestamp));
  const b = buys[0];
  if (!b) return null;
  const usd = num(b.volume_in_usd);
  const amount = num(b.to_token_amount);
  return { at: b.block_timestamp, usd, priceUsd: usd !== null && amount ? usd / amount : null };
}

const buyCache = new Map<string, { at: number; value: Promise<FirstBuy | null> }>();
export function getFirstBuy(wallet: string, mint: string, since: number): Promise<FirstBuy | null> {
  const k = wallet + ':' + mint;
  const hit = buyCache.get(k);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = walletFirstBuy(wallet, mint, since);
  buyCache.set(k, { at: Date.now(), value });
  value.catch(() => buyCache.delete(k));
  return value;
}

const money = (n: number) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'k' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'k' : '$' + Math.round(n));
const day = (iso: string | number) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const pct = (n: number) => Math.round(n) + '%';

export const THRESHOLDS = {
  freezeBad: true,
  priceBadDrop: 90,
  priceWarnDrop: 60,
  removalBadShare: 25,
  removalMinUsd: 1000,
  top10Bad: 50,
  top10Warn: 30,
  sellBad: 60,
  sellWarn: 50,
  thinTrades: 20,
  holdersBadTrend: -15,
} as const;

/** Plain-English findings computed only from the numbers in core; avgCostUsd is the wallet's CoinGecko average buy price. */
export function buildVerdict(core: Core, avgCostUsd: number | null): Verdict {
  const f: Finding[] = [];
  const t = core.token;
  if (t?.freezeAuthorityLive) f.push({ key: 'freeze', tone: 'bad', text: 'Freeze authority is live: the token creator can freeze accounts, so a sale can be blocked.' });
  else if (t && t.freezeAuthorityLive === false) f.push({ key: 'freeze', tone: 'ok', text: 'Freeze authority renounced: nobody can block your sale.' });
  if (t?.mintAuthorityLive) f.push({ key: 'mint', tone: 'warn', text: 'Mint authority is live: new supply can still be created.' });

  const c = core.chart;
  if (c && c.length >= 2 && core.priceNowUsd !== null) {
    const peak = c.reduce((m, p) => (p.close > m.close ? p : m), c[0]);
    const drop = peak.close > 0 ? (1 - core.priceNowUsd / peak.close) * 100 : 0;
    const vsCost = avgCostUsd && avgCostUsd > 0 ? (1 - core.priceNowUsd / avgCostUsd) * 100 : null;
    const tone: Tone = drop >= THRESHOLDS.priceBadDrop ? 'bad' : drop >= THRESHOLDS.priceWarnDrop ? 'warn' : 'ok';
    f.push({ key: 'price', tone, text: `Price is down ${pct(Math.max(0, drop))} from its ${day(peak.t)} peak${vsCost !== null && vsCost > 0 ? ` and ${pct(vsCost)} below your average cost` : ''}.` });
  }

  const l = core.liquidity;
  if (l) {
    const r = l.biggestRemoval;
    if (r && r.usd >= THRESHOLDS.removalMinUsd) {
      const big = r.sharePct !== null && r.sharePct >= THRESHOLDS.removalBadShare;
      f.push({ key: 'liquidity', tone: big ? 'bad' : 'warn', text: `Liquidity pulled on ${day(r.at)}: a ${money(r.usd)} removal${r.sharePct !== null ? `, ${pct(r.sharePct)} of today's ${money(l.reserveUsd ?? 0)} pool` : ''}.` });
    } else {
      f.push({ key: 'liquidity', tone: 'ok', text: l.events === 0 ? 'No liquidity removals on record for this pool.' : `No liquidity removal above ${money(THRESHOLDS.removalMinUsd)} in the ${l.events} removals read.` });
    }
  }

  const h = core.holders;
  if (h && (h.top10Pct !== null || h.trendPct !== null)) {
    const parts: string[] = [];
    let tone: Tone = 'ok';
    if (h.top10Pct !== null) {
      parts.push(`Top 10 holders own ${pct(h.top10Pct)}` + (h.lpPct !== null ? ' (pool excluded)' : ''));
      tone = h.top10Pct >= THRESHOLDS.top10Bad ? 'bad' : h.top10Pct >= THRESHOLDS.top10Warn ? 'warn' : 'ok';
    }
    if (h.trendPct !== null && h.count !== null && h.countThen !== null) {
      parts.push(`holders ${Math.abs(h.trendPct) < 1 ? 'flat' : (h.trendPct < 0 ? 'down ' : 'up ') + pct(Math.abs(h.trendPct))} since ${day(h.thenAt!)} (${h.countThen.toLocaleString('en-US')} to ${h.count.toLocaleString('en-US')})`);
      if (h.trendPct <= THRESHOLDS.holdersBadTrend && tone === 'ok') tone = 'warn';
    }
    f.push({ key: 'holders', tone, text: parts.join(', ') + '.' });
  }

  const p = core.pressure;
  if (p && p.sellSharePct !== null) {
    const thin = p.trades < THRESHOLDS.thinTrades;
    const tone: Tone = thin ? 'warn' : p.sellSharePct >= THRESHOLDS.sellBad ? 'bad' : p.sellSharePct >= THRESHOLDS.sellWarn ? 'warn' : 'ok';
    f.push({ key: 'pressure', tone, text: thin ? `Only ${p.trades} ${p.trades === 1 ? 'trade' : 'trades'} in the last 24 hours: the market has almost no activity.` : `Sells were ${pct(p.sellSharePct)} of the ${money(p.buyUsd + p.sellUsd)} traded across the last ${p.trades} trades (${p.spanHours < 1 ? Math.max(1, Math.round(p.spanHours * 60)) + ' min' : Math.round(p.spanHours) + ' h'}).` });
  }

  const order: Finding['key'][] = ['freeze', 'liquidity', 'price', 'holders', 'pressure', 'mint'];
  f.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const bad = f.filter((x) => x.tone === 'bad');
  const warn = f.filter((x) => x.tone === 'warn');
  const lead = [...bad, ...warn].slice(0, 3);
  const headline = lead.length
    ? lead.map((x) => x.text).join(' ')
    : f.length
      ? 'No single cause stands out: the pool, holders and trading all read normal for a token this far below its peak.'
      : 'CoinGecko returned no onchain data for this token.';
  return { headline, findings: f };
}

export async function buildPostmortem(mint: string, opts: { wallet?: string; avgCostUsd?: number | null } = {}): Promise<Postmortem> {
  const core = await getCore(mint);
  const since = core.chart?.length ? core.chart[0].t : Date.now() - FIRST_BUY_MAX_WINDOWS * FIRST_BUY_WINDOW_DAYS * DAY;
  let firstBuy: FirstBuy | null = null;
  const unavailable = { ...core.unavailable };
  if (opts.wallet) firstBuy = await getFirstBuy(opts.wallet, mint, since).catch((e) => { unavailable.firstBuy = errText(e); return null; });
  return { ...core, unavailable, firstBuy, verdict: buildVerdict(core, opts.avgCostUsd ?? null) };
}
