// Builds the exact signing batch the app would hand to the wallet for one scanned wallet, then simulates every transaction on Solana mainnet.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const { Connection, VersionedTransaction } = require('@solana/web3.js');
const ROOT = new URL('../', import.meta.url);
const env = Object.fromEntries(fs.readFileSync(new URL('.env', ROOT), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]));
const APP = process.env.APP ?? 'https://writeoff-rho.vercel.app';
const wallet = process.argv[2];
const scan = await (await fetch(APP + '/api/scan?wallet=' + wallet)).json();
const items = scan.rows.map((r) => ({ mint: r.mint, program: r.program, intent: r.action === 'sell' ? 'sell' : 'burn' }));
const built = await (await fetch(APP + '/api/build', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ owner: wallet, items, empties: scan.emptyAccounts ?? [] }) })).json();
const conn = new Connection(env.SOLANA_RPC_URL, 'confirmed');
const slot = await conn.getSlot('finalized');
const txs = [];
for (const t of built.txs) {
  const tx = VersionedTransaction.deserialize(Buffer.from(t.base64, 'base64'));
  const s = await conn.simulateTransaction(tx, { sigVerify: false, replaceRecentBlockhash: true });
  txs.push({ label: t.label, kind: t.kind, bytes: tx.serialize().length, err: s.value.err, unitsConsumed: s.value.unitsConsumed });
}
const out = { ranAt: new Date().toISOString(), finalizedSlot: slot, wallet, bags: scan.rows.length, transactions: txs.length, allClean: txs.every((t) => t.err === null), reclaimableRentLamports: scan.reclaimableRentLamports, buildKeys: Object.keys(built), txs };
fs.writeFileSync(new URL('film2/batch-sim-fresh.json', ROOT), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
