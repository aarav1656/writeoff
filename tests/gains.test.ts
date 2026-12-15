// Realized-gains autofill. Expected values come from raw CoinGecko reads with different page size and window
// boundaries than the app uses, never from the app under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ytdGains, realizedFromTrades, withBuyAverages, ytdWindows } from '../lib/gains';
import type { TradeAttrs } from '../lib/coingecko';

const BASE = process.env.BASE ?? 'http://localhost:3111';
const WALLET = process.env.GAINS_WALLET ?? 'FUFi7WSDyycfJxthQY9ANdSHQZjKkfmtbw6eptWo9f56';
const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const QUOTE = ['So11111111111111111111111111111111111111112', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'];
const ROOT = 'https://pro-api.coingecko.com/api/v3';
const cg = async (path: string) => {
  const res = await fetch(ROOT + path, { headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY } });
  assert.equal(res.status, 200, path);
  return (await res.json()) as any;
};

const T = (o: Partial<TradeAttrs>): TradeAttrs => ({
  block_timestamp: '2026-06-01T00:00:00Z', tx_hash: 'x', kind: 'sell', from_token_address: 'TOK', to_token_address: 'So11111111111111111111111111111111111111112',
  from_token_amount: '100', to_token_amount: '1', volume_in_usd: '50', is_anomalous: false, ...o,
});

test('pure: realized = proceeds minus amount times average cost, only sells since 1 Jan', () => {
  const since = Date.UTC(2026, 0, 1);
  const avg = new Map([['TOK', 0.2]]);
  const r = realizedFromTrades(
    [T({}), T({ volume_in_usd: '10' }), T({ block_timestamp: '2025-12-31T23:59:59Z' }), T({ kind: 'buy' }), T({ from_token_address: 'NEW' }), T({ is_anomalous: true })],
    avg,
    since,
  );
  assert.equal(r.costedSells, 2);
  assert.equal(r.uncostedSells, 1);
  assert.ok(Math.abs(r.gainUsd - 30) < 1e-9 && Math.abs(r.lossUsd - 10) < 1e-9 && Math.abs(r.netUsd - 20) < 1e-9);
  const filled = withBuyAverages([T({ kind: 'buy', from_token_address: 'SOL', to_token_address: 'NEW', to_token_amount: '200', volume_in_usd: '20' })], avg);
  assert.equal(filled.get('NEW'), 0.1);
  assert.equal(filled.get('TOK'), 0.2);
});

test('windows never exceed 30 days and cover 1 Jan to now', () => {
  const now = new Date('2026-12-15T07:00:00Z');
  const w = ytdWindows(now);
  assert.equal(w[0].from, '2026-01-01T00:00');
  assert.equal(w[w.length - 1].to, '2026-12-15T07:00');
  for (const x of w) assert.ok(Date.parse(x.to + ':00Z') - Date.parse(x.from + ':00Z') <= 30 * 86_400_000);
});

test('app route matches an independent read of the same wallet', async () => {
  const res = (await (await fetch(BASE + '/api/scan/gains?wallet=' + WALLET)).json()) as any;
  assert.equal(res.state, 'ytd');
  assert.equal(res.truncated, false);
  assert.ok(res.sells >= 5, 'sample wallet needs sells or this proves nothing');

  const pnl = await cg('/onchain/wallets/' + WALLET + '/pnl?networks=solana&per_page=100&page=1');
  const avg = new Map<string, number>(pnl.data.attributes.token_stats.map((r: any) => [r.address, Number(r.average_buy_price_usd)]));
  const asOf = Date.parse(res.asOf);
  let net = 0;
  let sells = 0;
  const seen = new Set<string>();
  for (let from = Date.UTC(2026, 0, 1); from < asOf; from += 25 * 86_400_000) {
    const to = Math.min(from + 25 * 86_400_000, asOf);
    let cursor = '';
    do {
      const page = await cg('/onchain/networks/solana/wallets/' + WALLET + '/trades?from=' + Math.floor(from / 1000) + '&to=' + Math.floor(to / 1000) + '&per_page=100' + (cursor ? '&cursor=' + cursor : ''));
      for (const t of page.data) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        const a = t.attributes;
        if (a.kind !== 'sell' || a.is_anomalous || QUOTE.includes(a.from_token_address)) continue;
        sells++;
        net += Number(a.volume_in_usd) - Number(a.from_token_amount) * (avg.get(a.from_token_address) ?? NaN);
      }
      cursor = page.meta?.next_cursor ?? '';
    } while (cursor);
  }
  assert.equal(sells, res.sells);
  assert.ok(Math.abs(net - res.realizedUsd) < 0.01, 'independent ' + net + ' vs app ' + res.realizedUsd);
});

test('no sells in the window falls back to lifetime realized PnL, labelled as lifetime', async () => {
  const early = await ytdGains(WALLET, new Date('2026-01-01T06:00:00Z'));
  const pnl = await cg('/onchain/wallets/' + WALLET + '/pnl?networks=solana&per_page=1&page=1');
  assert.equal(early.state, 'lifetime');
  assert.ok(/lifetime/i.test(early.label));
  assert.ok(Math.abs(early.realizedUsd - Number(pnl.data.attributes.total_realized_pnl_usd)) < 1, 'lifetime figure must equal CoinGecko total_realized_pnl_usd');
});
