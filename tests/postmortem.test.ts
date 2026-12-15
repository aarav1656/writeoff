// Bag post-mortem. Expected values come from raw CoinGecko reads with different paging than the app uses,
// never from the app under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildVerdict, readCandles, readHolders, readPressure, readRemovals, THRESHOLDS, type Core } from '../lib/postmortem';

const BASE = process.env.BASE ?? 'http://localhost:3111';
const WALLET = '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d';
const ANSEM = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';
const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const ROOT = 'https://pro-api.coingecko.com/api/v3';
const cg = async (path: string) => {
  const res = await fetch(ROOT + path, { headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY } });
  assert.equal(res.status, 200, path);
  return (await res.json()) as any;
};

const blank = (o: Partial<Core>): Core => ({ mint: 'M', asOf: '2026-12-15T00:00:00Z', token: null, priceNowUsd: null, chart: null, liquidity: null, liquidityNote: null, holders: null, pressure: null, unavailable: {}, ...o });
const DAYMS = 86_400_000;

test('pure: candles come back oldest first and LP rows are not counted as top holders', () => {
  const c = readCandles([[300, 1, 2, 0.5, 1.5, 9], [100, 1, 2, 0.5, 0.9, 9], [200, 1, 2, 0.5, 1.1, 9]]);
  assert.deepEqual(c.map((p) => p.t), [100_000, 200_000, 300_000]);
  const rows = [{ label: 'LP', percentage: '40' }, ...Array.from({ length: 12 }, () => ({ label: null, percentage: '2' }))];
  const h = readHolders(rows, [['2026-11-16T00:00:00Z', 200], ['2026-12-15T00:00:00Z', 100]], 100);
  assert.equal(h.top10Pct, 20);
  assert.equal(h.lpPct, 40);
  assert.equal(h.trendPct, -50);
});

test('pure: biggest removal is the max remove event, adds are ignored, share is against today reserve', () => {
  const r = readRemovals(
    [
      { block_timestamp: '2026-11-01T00:00:00Z', tx_hash: 'a', kind: 'remove', volume_in_usd: '500' },
      { block_timestamp: '2026-11-03T00:00:00Z', tx_hash: 'b', kind: 'remove', volume_in_usd: '210000' },
      { block_timestamp: '2026-11-04T00:00:00Z', tx_hash: 'c', kind: 'add', volume_in_usd: '900000' },
    ],
    1_000_000,
  );
  assert.equal(r.biggestRemoval?.tx, 'b');
  assert.equal(r.biggestRemoval?.sharePct, 21);
  assert.equal(r.events, 2);
});

test('pure: pressure counts the token as the sold side and ignores anomalies and trades older than 24h', () => {
  const now = Date.parse('2026-12-15T12:00:00Z');
  const t = (o: object) => ({ block_timestamp: '2026-12-15T11:00:00Z', from_token_address: 'M', to_token_address: 'SOL', volume_in_usd: '100', is_anomalous: false, ...o });
  const p = readPressure([t({}), t({}), t({ from_token_address: 'SOL', to_token_address: 'M' }), t({ is_anomalous: true }), t({ block_timestamp: '2026-12-13T00:00:00Z' })], 'M', now)!;
  assert.equal(p.sells, 2);
  assert.equal(p.buys, 1);
  assert.ok(Math.abs(p.sellSharePct! - 66.666) < 0.01);
});

test('pure: verdict names the cause from the numbers, and each threshold flips it', () => {
  const chart = [{ t: 0, close: 1, high: 1, low: 1 }, { t: 3 * DAYMS, close: 0.05, high: 0.05, low: 0.05 }];
  const token = { name: 'X', symbol: 'X', gtScore: 40, gtVerified: false, freezeAuthorityLive: false, mintAuthorityLive: false, holdersCount: 10, twitter: null, website: null, launchpadCompletedAt: null };
  const liquidity = { pool: 'p', poolName: 'X / SOL', dex: 'pumpswap', reserveUsd: 100_000, events: 3, oldest: null, removedUsd: 0, biggestRemoval: { at: '2026-11-03T00:00:00Z', usd: 210_000, tx: 't', sharePct: 210 } };
  const bad = buildVerdict(blank({ token, chart, priceNowUsd: 0.05, liquidity, holders: { top10Pct: 61, lpPct: 10, count: 90, countThen: 100, thenAt: '2026-11-16', trendPct: -10 } }), 0.4);
  assert.match(bad.headline, /Liquidity pulled on 3 Nov: a \$210k removal, 210% of today's \$100k pool/);
  assert.match(bad.headline, /down 95% from its 1 Jan peak and 88% below your average cost/);
  assert.match(bad.findings.find((f) => f.key === 'holders')!.text, /Top 10 holders own 61% \(pool excluded\)/);

  const small = { ...liquidity, biggestRemoval: { ...liquidity.biggestRemoval, usd: THRESHOLDS.removalMinUsd - 1, sharePct: 0.9 } };
  const calm = buildVerdict(blank({ token, chart: [{ t: 0, close: 1, high: 1, low: 1 }, { t: DAYMS, close: 0.9, high: 1, low: 1 }], priceNowUsd: 0.9, liquidity: small }), null);
  assert.equal(calm.findings.find((f) => f.key === 'liquidity')!.tone, 'ok');
  assert.match(calm.headline, /No single cause stands out/);

  const frozen = buildVerdict(blank({ token: { ...token, freezeAuthorityLive: true } }), null);
  assert.equal(frozen.findings[0].key, 'freeze');
  assert.match(frozen.headline, /Freeze authority is live/);
});

test('route rejects a malformed mint, wallet and avg', async () => {
  assert.equal((await fetch(BASE + '/api/bag/not-a-mint')).status, 400);
  assert.equal((await fetch(BASE + '/api/bag/' + ANSEM + '?wallet=zzz')).status, 400);
  assert.equal((await fetch(BASE + '/api/bag/' + ANSEM + '?avg=-1')).status, 400);
});

test('route matches an independent read of the same mint', async () => {
  const res = (await (await fetch(BASE + '/api/bag/' + ANSEM + '?wallet=' + WALLET + '&avg=0.04447')).json()) as any;
  assert.equal(res.state, 'ok');
  assert.deepEqual(res.unavailable, {});

  const info = (await cg('/onchain/networks/solana/tokens/' + ANSEM + '/info')).data.attributes;
  assert.equal(res.token.freezeAuthorityLive, info.freeze_authority.toLowerCase() !== 'no');
  assert.equal(res.token.mintAuthorityLive, info.mint_authority.toLowerCase() !== 'no');

  const pools = (await cg('/onchain/networks/solana/tokens/' + ANSEM + '/pools')).data;
  assert.equal(res.liquidity.pool, pools[0].attributes.address);
  let best = 0;
  let removals = 0;
  let cursor = '';
  do {
    const page = await cg('/onchain/networks/solana/pools/' + pools[0].attributes.address + '/liquidity_events?per_page=20' + (cursor ? '&cursor=' + cursor : ''));
    for (const e of page.data) {
      if (e.attributes.kind !== 'remove') continue;
      removals++;
      best = Math.max(best, Number(e.attributes.volume_in_usd));
    }
    cursor = page.meta?.next_cursor ?? '';
  } while (cursor);
  assert.ok(removals >= 100, 'sample mint needs a long removal history or this proves nothing, got ' + removals);
  assert.ok(Math.abs(res.liquidity.biggestRemoval.usd - best) < 0.01, 'app ' + res.liquidity.biggestRemoval.usd + ' vs independent ' + best);
  assert.equal(res.liquidity.events, removals);

  const holders = (await cg('/onchain/networks/solana/tokens/' + ANSEM + '/top_holders?holders=40')).data.attributes.holders as any[];
  const own = holders.filter((h) => h.label !== 'LP').slice(0, 10).reduce((s, h) => s + Number(h.percentage), 0);
  assert.ok(Math.abs(res.holders.top10Pct - own) < 0.5, 'top10 app ' + res.holders.top10Pct + ' vs ' + own);

  const raw = (await cg('/onchain/networks/solana/tokens/' + ANSEM + '/ohlcv/day?limit=5')).data.attributes.ohlcv_list as number[][];
  const mine = res.chart.find((p: any) => p.t === raw[1][0] * 1000);
  assert.ok(mine, 'candle for ' + raw[1][0] + ' present');
  assert.equal(mine.close, raw[1][4]);

  assert.ok(res.firstBuy && Date.parse(res.firstBuy.at) > Date.parse('2026-10-30'), 'first buy found for the sample wallet');
  assert.ok(res.verdict.findings.some((f: any) => f.key === 'liquidity' && f.text.includes('$105k')), 'verdict quotes the removal');
});
