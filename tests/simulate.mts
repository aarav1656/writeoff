// Mainnet simulation of the real swap+close transactions, sampled retail wallet as fee payer.
// Usage: tsx tests/simulate.ts <wallet> [baseUrl]
import fs from 'fs';
import { Connection, VersionedTransaction } from '@solana/web3.js';

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const wallet = process.argv[2];
const base = process.argv[3] ?? 'http://localhost:3111';
if (!wallet) throw new Error('wallet argument required');
const conn = new Connection(env.SOLANA_RPC_URL, 'confirmed');

const scan = await (await fetch(`${base}/api/scan?wallet=${wallet}`)).json();
if (scan.state !== 'ok') throw new Error('scan state ' + scan.state);
const sells = scan.rows.filter((r: any) => r.action === 'sell').slice(0, 4);
const burns = [...scan.rows.filter((r: any) => r.action === 'abandon'), ...scan.dust].slice(0, 2);
const items = [
  ...sells.map((r: any) => ({ mint: r.mint, program: r.program, intent: 'sell' })),
  ...burns.map((r: any) => ({ mint: r.mint, program: r.program, intent: 'burn' })),
];
const empties = scan.emptyAccounts.slice(0, 24).map((e: any) => ({ account: e.account, program: e.program }));
const built = await (await fetch(`${base}/api/build`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ owner: wallet, items, empties }) })).json();
if (!built.txs) throw new Error('build failed ' + JSON.stringify(built));

const report: any[] = [];
for (const t of built.txs) {
  const tx = VersionedTransaction.deserialize(Buffer.from(t.base64, 'base64'));
  const sim = await conn.simulateTransaction(tx, { sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed' });
  report.push({ id: t.id, kind: t.kind, bytes: tx.serialize().length, err: sim.value.err, units: sim.value.unitsConsumed, tail: (sim.value.logs ?? []).slice(-3) });
}
console.log(JSON.stringify({ wallet, requested: items.length, failures: built.failures, results: report }, null, 1));
const bad = report.filter((r) => r.err !== null);
if (bad.length || !report.length) {
  console.error('FAIL', bad.length, 'of', report.length);
  process.exit(1);
}
console.log('PASS', report.length, 'transactions simulate clean');
