// Live checks. Every expected value is read independently from CoinGecko, never from the code under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeEndpoint, summarize, Call } from '../lib/calls';
import { fmtMoney, fmtPrice, localeCurrency, formatters } from '../lib/currency';

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
process.env.COINGECKO_API_KEY = env.COINGECKO_API_KEY;
const BASE = process.env.BASE ?? 'http://localhost:3111';
const ROOT = 'https://pro-api.coingecko.com/api/v3';
const cg = async (path: string) => {
  const r = await fetch(ROOT + path, { headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY } });
  assert.equal(r.status, 200, path);
  return (await r.json()) as any;
};
const WALLET = '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d';

test('endpoint paths drop wallet and mint addresses', () => {
  assert.equal(normalizeEndpoint(`/api/v3/onchain/wallets/${WALLET}/pnl`), '/onchain/wallets/{address}/pnl');
  assert.equal(normalizeEndpoint(`/api/v3/onchain/simple/networks/solana/token_price/${WALLET},EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`), '/onchain/simple/networks/solana/token_price/{addresses}');
  assert.equal(normalizeEndpoint('/api/v3/exchange_rates'), '/exchange_rates');
});

test('money formatting follows the currency, not a dollar sign', () => {
  assert.equal(fmtMoney(234.5, 'EUR'), '€234.50');
  assert.equal(fmtMoney(1234.5, 'EUR'), '€1,235');
  assert.equal(fmtMoney(1234.5, 'JPY'), '¥1,235');
  assert.equal(fmtMoney(-9.5, 'USD'), '-$9.50');
  assert.equal(fmtPrice(0.00000123, 'EUR'), '€0.0₅123');
  assert.equal(fmtMoney(129869.76, 'INR'), '₹129,870');
  assert.equal(fmtMoney(1647.48, 'USD'), '$1,647.48');
  assert.equal(formatters({ currency: 'INR', fxPerUsd: 90, solFiat: null }).usd(2), '₹180.00');
  assert.equal(localeCurrency('en-IN'), 'INR');
  assert.equal(localeCurrency('de-DE'), 'EUR');
  assert.equal(localeCurrency('en'), 'USD');
});

test('summarize counts CoinGecko calls only and de-duplicates a replayed cache entry', () => {
  const c = (host: string, endpoint: string, ms: number, at = 't'): Call => ({ host, endpoint, status: 200, ms, bytes: 100, at });
  const calls = [c('pro-api.coingecko.com', '/a', 10), c('pro-api.coingecko.com', '/a', 30, 't2'), c('pro-api.coingecko.com', '/a', 30, 't2'), c('lite-api.jup.ag', '/q', 5)];
  const s = summarize(calls);
  assert.equal(s.length, 1);
  assert.equal(s[0].count, 2);
});

test('fx: EUR rate, SOL price and market mood match independent CoinGecko reads', async () => {
  const { fetchFx } = await import('../lib/market');
  const [fxr, rates, usdc, sol, fg] = await Promise.all([
    fetchFx('eur'),
    cg('/exchange_rates'),
    cg('/simple/price?ids=usd-coin&vs_currencies=eur'),
    cg('/simple/price?ids=solana&vs_currencies=eur'),
    cg('/global/fear_and_greed_chart?days=7'),
  ]);
  assert.equal(fxr.currency, 'EUR');
  const expected = rates.rates.eur.value / rates.rates.usd.value;
  assert.ok(Math.abs(fxr.fxPerUsd / expected - 1) < 0.002, `fxPerUsd ${fxr.fxPerUsd} vs exchange_rates ${expected}`);
  assert.ok(Math.abs(fxr.fxPerUsd / usdc['usd-coin'].eur - 1) < 0.01, `fxPerUsd ${fxr.fxPerUsd} vs USDC in EUR ${usdc['usd-coin'].eur}`);
  assert.ok(fxr.solFiat !== null && Math.abs(fxr.solFiat / sol.solana.eur - 1) < 0.02);
  const last = fg.fear_and_greed[fg.fear_and_greed.length - 1];
  assert.equal(fxr.fng?.value, last[1]);
  assert.equal(fxr.fng?.label, last[2]);
  assert.ok(fxr.fng!.value >= 0 && fxr.fng!.value <= 100);
  assert.deepEqual([...new Set(fxr.calls.map((x) => x.endpoint))].sort(), ['/exchange_rates', '/global', '/global/fear_and_greed_chart', '/simple/price', '/simple/supported_vs_currencies']);
  assert.ok(fxr.calls.every((x) => x.status === 200 && x.ms > 0));
  assert.ok(fxr.currencies.length > 30 && fxr.currencies.some((f) => f.code === 'INR') && !fxr.currencies.some((f) => f.code === 'XDR'));
  const usd = await fetchFx('usd');
  assert.equal(usd.fxPerUsd, 1);
  const bogus = await fetchFx('zzz');
  assert.equal(bogus.currency, 'USD');
});

test('scan response carries a receipt of the CoinGecko calls it made', async () => {
  const body = (await (await fetch(`${BASE}/api/scan?wallet=${WALLET}`)).json()) as any;
  assert.equal(body.state, 'ok');
  const eps = new Set((body.timings as Call[]).filter((c) => c.host === 'pro-api.coingecko.com').map((c) => c.endpoint));
  for (const e of ['/onchain/wallets/{address}/pnl', '/onchain/wallets/{address}/balances', '/onchain/simple/networks/solana/token_price/{addresses}']) assert.ok(eps.has(e), e);
  assert.ok(JSON.stringify(body.timings).indexOf(env.COINGECKO_API_KEY) === -1);
  const fxApi = (await (await fetch(`${BASE}/api/fx?cur=inr`)).json()) as any;
  assert.equal(fxApi.currency, 'INR');
  assert.ok(fxApi.fxPerUsd > 20 && fxApi.fxPerUsd < 300);
});
