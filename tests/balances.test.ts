// Live read of CoinGecko wallet balances joined to RPC. Expected values come from independent CoinGecko and RPC reads, never from the code under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RESERVE_MULTIPLE, BALANCE_TOLERANCE } from '../lib/types';
import { balanceUnconfirmed, isThinReserve } from '../lib/formula';

const WALLETS = (process.env.BALANCE_WALLETS ?? '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d,FUFi7WSDyycfJxthQY9ANdSHQZjKkfmtbw6eptWo9f56').split(',');
for (const l of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n')) {
  if (l.includes('=')) process.env[l.split('=')[0]] ??= l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
}
const PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];

async function rpc(method: string, params: unknown[]) {
  const r = await fetch(process.env.SOLANA_RPC_URL!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = (await r.json()) as any;
  if (j.error) throw new Error(method + ': ' + j.error.message);
  return j.result;
}

test('pure rules: 0.5% balance tolerance and 5x reserve rule', () => {
  assert.equal(balanceUnconfirmed(100, 100), false);
  assert.equal(balanceUnconfirmed(100, 100 * (1 + BALANCE_TOLERANCE / 2)), false);
  assert.equal(balanceUnconfirmed(100, 101), true);
  assert.equal(balanceUnconfirmed(null, 100), true);
  assert.equal(isThinReserve(null, 10), true);
  assert.equal(isThinReserve(RESERVE_MULTIPLE * 10 - 1, 10), true);
  assert.equal(isThinReserve(RESERVE_MULTIPLE * 10, 10), false);
});

for (const wallet of WALLETS) {
  test('scan balances and reserve join matches independent reads: ' + wallet.slice(0, 6), async () => {
    const { scanWallet } = await import('../lib/scan');
    const [res, cgRaw, ...chain] = await Promise.all([
      scanWallet(wallet),
      fetch('https://pro-api.coingecko.com/api/v3/onchain/wallets/' + wallet + '/balances?networks=solana', { headers: { 'x-cg-pro-api-key': process.env.COINGECKO_API_KEY! } }).then((r) => r.json() as Promise<any>),
      ...PROGRAMS.map((programId) => rpc('getTokenAccountsByOwner', [wallet, { programId }, { encoding: 'jsonParsed', commitment: 'confirmed' }])),
    ]);
    assert.equal(res.state, 'ok');
    if (res.state !== 'ok') return;
    const cg = new Map<string, any>((cgRaw.data.attributes.balances as any[]).filter((b) => b.token_type !== 'native').map((b) => [b.address, b]));
    const held = new Map<string, number>();
    for (const a of chain.flatMap((c: any) => c.value)) {
      const i = a.account.data.parsed.info;
      held.set(i.mint, (held.get(i.mint) ?? 0) + Number(i.tokenAmount.uiAmountString));
    }
    const all = [...res.rows, ...res.dust];
    assert.ok(res.rows.length >= 3, 'wallet must have priced rows or this proves nothing');
    assert.ok(res.provenance.balancesRead);
    assert.equal(res.provenance.coingeckoBalanceRows, cg.size);
    for (const r of all) {
      const b = cg.get(r.mint);
      assert.ok(b, r.symbol + ' is held on chain and present in CoinGecko balances');
      assert.equal(r.cgBalance, Number(b.balance), r.symbol + ' cgBalance comes from the CoinGecko row for this mint');
      assert.equal(r.poolReserveUsd, b.total_reserve_in_usd == null ? null : Number(b.total_reserve_in_usd), r.symbol + ' reserve comes from the CoinGecko row');
      const rpcAmt = held.get(r.mint)!;
      const expectUnconfirmed = Math.abs(Number(b.balance) - rpcAmt) / Math.max(Number(b.balance), rpcAmt) > 0.005;
      assert.equal(r.balanceUnconfirmed, expectUnconfirmed, r.symbol + ' unconfirmed flag');
      assert.ok(Math.abs(r.held - rpcAmt) <= r.held * 1e-9, r.symbol + ' transaction amount is the RPC amount');
      if (r.routes > 0) {
        const thinByReserve = b.total_reserve_in_usd == null || Number(b.total_reserve_in_usd) < 5 * r.exitUsd;
        if (thinByReserve) assert.ok(r.thinExit, r.symbol + ' reserve under 5x exit must be thin');
      }
    }
    assert.ok(all.some((r) => r.poolReserveUsd !== null), 'at least one reserve figure joined');
  });
}
