// Integration test against a running app (default http://localhost:3111) and independent live reads.
// Every expected value is read from the system of record, never from the app under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { bookableLossUsd, taxPlan } from '../lib/formula';

const BASE = process.env.BASE ?? 'http://localhost:3111';
const RETAIL = process.env.RETAIL_WALLET ?? '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d';
const BOT = 'MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa';
const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const scan = async (w: string) => (await fetch(`${BASE}/api/scan?wallet=${w}`)).json() as Promise<any>;

test('pure formula: bookable loss is cost basis minus exit, floored at zero', () => {
  assert.equal(bookableLossUsd(100, 30), 70);
  assert.equal(bookableLossUsd(100, 130), 0);
  assert.deepEqual(taxPlan(500, 300, 20), { offsetUsd: 300, taxSavedUsd: 60 });
});

test('bot wallet is gated, retail wallet is priced', async () => {
  const bot = await scan(BOT);
  assert.equal(bot.state, 'not_retail');
  assert.ok(Math.abs(bot.realizedUsd) > 1_000_000);
  const retail = await scan(RETAIL);
  assert.equal(retail.state, 'ok');
  assert.ok(retail.rows.length > 0, 'retail sample must have rows or this test proves nothing');
});

test('every row matches independent CoinGecko, RPC and Jupiter reads', async () => {
  const res = await scan(RETAIL);
  assert.equal(res.state, 'ok');
  assert.ok(res.rows.length >= 3);

  const avg = new Map<string, number>();
  for (let page = 1; page <= res.provenance.coingeckoPages; page++) {
    const cg = await (
      await fetch(`https://pro-api.coingecko.com/api/v3/onchain/wallets/${RETAIL}/pnl?networks=solana&per_page=100&page=${page}`, { headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY } })
    ).json();
    for (const r of cg.data.attributes.token_stats) avg.set(r.address, Number(r.average_buy_price_usd));
  }

  const conn = new Connection(env.SOLANA_RPC_URL, 'confirmed');
  const held = new Map<string, number>();
  for (const programId of [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]) {
    const r = await conn.getParsedTokenAccountsByOwner(new PublicKey(RETAIL), { programId });
    for (const a of r.value) held.set(a.account.data.parsed.info.mint, Number(a.account.data.parsed.info.tokenAmount.uiAmountString));
  }

  for (const row of res.rows) {
    assert.ok(Math.abs(row.held - (held.get(row.mint) ?? -1)) <= row.held * 1e-9, `${row.symbol} held matches the chain`);
    assert.ok(Math.abs(row.avgCostUsd - (avg.get(row.mint) ?? -1)) <= row.avgCostUsd * 1e-9, `${row.symbol} avg cost matches CoinGecko`);
    assert.ok(Math.abs(row.costBasisUsd - row.held * row.avgCostUsd) < 1e-6, `${row.symbol} basis = held x avg`);
    assert.ok(Math.abs(row.bookableLossUsd - (row.costBasisUsd - row.exitUsd)) < 1e-6, `${row.symbol} loss = basis - exit`);
    assert.ok(row.bookableLossUsd > 0);
    if (row.action === 'sell') {
      const q = await (await fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${row.mint}&outputMint=${USDC}&amount=${row.heldRaw}&slippageBps=100`)).json();
      const exit = Number(q.outAmount) / 1e6;
      assert.ok(Math.abs(exit - row.exitUsd) <= Math.max(0.05 * exit, 0.5), `${row.symbol} exit ${row.exitUsd} vs independent Jupiter quote ${exit}`);
    }
  }
  const sum = res.rows.reduce((s: number, r: any) => s + r.bookableLossUsd, 0);
  assert.ok(Math.abs(sum - res.totalBookableLossUsd) < 1e-6);
});
