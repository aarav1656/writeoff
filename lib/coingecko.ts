import { getJson } from './http';

export const ROOT = 'https://pro-api.coingecko.com/api/v3';
export const PAGE_SIZE = 100;
export const MAX_PAGES = 5;

export function headers() {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error('COINGECKO_API_KEY is not configured');
  return { 'x-cg-pro-api-key': key, accept: 'application/json' };
}

export interface PnlRow {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  realized_pnl_usd: string | null;
  unrealized_pnl_usd: string | null;
  average_buy_price_usd: string | null;
  total_buy_usd: string | null;
  total_sell_usd: string | null;
}

export interface PnlPage {
  total_realized_pnl_usd: string;
  total_unrealized_pnl_usd: string;
  total_tokens: number;
  token_stats: PnlRow[];
}

export async function fetchPnlPage(wallet: string, page: number): Promise<PnlPage> {
  const url = `${ROOT}/onchain/wallets/${wallet}/pnl?networks=solana&per_page=${PAGE_SIZE}&page=${page}`;
  const body = await getJson<{ data: { attributes: PnlPage } }>(url, { headers: headers() });
  return body.data.attributes;
}

export interface TradeAttrs {
  block_timestamp: string;
  tx_hash: string;
  kind: 'buy' | 'sell';
  from_token_address: string;
  to_token_address: string;
  from_token_amount: string;
  to_token_amount: string;
  volume_in_usd: string | null;
  is_anomalous: boolean;
}

export interface TradesPage {
  trades: { id: string; attributes: TradeAttrs }[];
  nextCursor: string | null;
}

export async function fetchTradesPage(wallet: string, from: string, to: string, cursor: string | null): Promise<TradesPage> {
  const q = new URLSearchParams({ from, to, per_page: '300' });
  if (cursor) q.set('cursor', cursor);
  const url = `${ROOT}/onchain/networks/solana/wallets/${wallet}/trades?${q}`;
  const body = await getJson<{ data: { id: string; attributes: TradeAttrs }[]; meta?: { next_cursor: string | null } }>(url, { headers: headers() });
  return { trades: body.data ?? [], nextCursor: body.meta?.next_cursor ?? null };
}

export interface BalanceRow {
  address: string;
  token_type: string;
  balance: string;
  total_reserve_in_usd: string | null;
}

export interface Balances {
  holdings: number;
  rows: BalanceRow[];
}

export async function fetchBalances(wallet: string): Promise<Balances> {
  const url = `${ROOT}/onchain/wallets/${wallet}/balances?networks=solana`;
  const body = await getJson<{ data: { attributes: { balances: (BalanceRow & { network: string })[]; networks: { network: string; holdings: number }[] } } }>(url, { headers: headers() });
  const a = body.data.attributes;
  return {
    holdings: a.networks.find((n) => n.network === 'solana')?.holdings ?? 0,
    rows: a.balances.filter((b) => b.network === 'solana' && b.token_type !== 'native'),
  };
}

/** Logo per mint from the onchain tokens/multi endpoint; CoinGecko's "missing.png" placeholder and absent images are left out so callers fall back to the letter disc. */
export async function fetchTokenImages(mints: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const chunks: string[][] = [];
  for (let i = 0; i < mints.length; i += 30) chunks.push(mints.slice(i, i + 30));
  const bodies = await Promise.all(
    chunks.map((chunk) =>
      getJson<{ data: { attributes: { address: string; image_url: string | null } }[] }>(
        `${ROOT}/onchain/networks/solana/tokens/multi/${chunk.join(',')}`,
        { headers: headers() },
      ).catch(() => null),
    ),
  );
  for (const body of bodies) {
    for (const t of body?.data ?? []) {
      const url = t.attributes.image_url;
      if (url && url.startsWith('https://') && !/missing/i.test(url)) out[t.attributes.address] = url.replace('/large/', '/small/');
    }
  }
  return out;
}

export async function fetchTokenPrices(mints: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    const url = `${ROOT}/onchain/simple/networks/solana/token_price/${chunk.join(',')}`;
    const body = await getJson<{ data: { attributes: { token_prices: Record<string, string | null> } } }>(url, { headers: headers() });
    for (const [mint, price] of Object.entries(body.data.attributes.token_prices ?? {})) {
      if (price !== null && Number.isFinite(Number(price))) out[mint] = Number(price);
    }
  }
  return out;
}
