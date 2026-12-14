// Funded mainnet gate: sell one real losing bag from the hackathon hot wallet, close the account,
// poll to finalized, assert USDC received and rent returned. Fails closed when the wallet is unfunded.
// Usage: tsx tests/live-sale.mts [baseUrl]
import fs from 'fs';
import { Connection, Keypair, PublicKey, VersionedTransaction } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import bs58 from 'bs58';

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const base = process.argv[2] ?? 'https://writeoff-rho.vercel.app';
const secret = env.HOT_WALLET_SECRET.startsWith('[') ? Uint8Array.from(JSON.parse(env.HOT_WALLET_SECRET)) : bs58.decode(env.HOT_WALLET_SECRET);
const kp = Keypair.fromSecretKey(secret);
const owner = kp.publicKey.toBase58();
const conn = new Connection(env.SOLANA_RPC_URL, 'finalized');
const USDC = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
const stop = (code: number, msg: string): never => {
  console.error(msg);
  process.exit(code);
};

const sol = await conn.getBalance(kp.publicKey, 'finalized');
console.log('hot wallet', owner, 'lamports', sol);
if (sol < 5_000_000) stop(2, 'UNFUNDED: need at least 0.005 SOL plus one held memecoin. Nothing was sent.');

const scan = await (await fetch(`${base}/api/scan?wallet=${owner}`)).json();
if (scan.state !== 'ok') stop(2, 'scan state ' + scan.state + ': ' + (scan.reason ?? ''));
const row = scan.rows.find((r: any) => r.action === 'sell');
if (!row) stop(2, 'NO SELLABLE LOSS: the wallet holds no memecoin with a Jupiter route below its CoinGecko cost. Nothing was sent.');

const usdcAta = getAssociatedTokenAddressSync(USDC, kp.publicKey);
const usdcBal = async () => {
  try {
    return Number((await conn.getTokenAccountBalance(usdcAta, 'finalized')).value.uiAmountString);
  } catch {
    return 0;
  }
};
const before = { usdc: await usdcBal(), lamports: sol };
const items = [{ mint: row.mint, program: row.program, intent: 'sell' }];
const built = await (await fetch(`${base}/api/build`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ owner, items, empties: [] }) })).json();
if (!built.txs?.length) stop(1, 'build failed ' + JSON.stringify(built));

const sigs: string[] = [];
for (const t of built.txs) {
  const tx = VersionedTransaction.deserialize(Buffer.from(t.base64, 'base64'));
  tx.sign([kp]);
  const sig = await conn.sendTransaction(tx, { maxRetries: 5 });
  const res = await conn.confirmTransaction({ signature: sig, blockhash: built.blockhash, lastValidBlockHeight: built.lastValidBlockHeight }, 'finalized');
  if (res.value.err) stop(1, 'transaction failed ' + JSON.stringify(res.value.err));
  sigs.push(sig);
}

const after = { usdc: await usdcBal(), lamports: await conn.getBalance(kp.publicKey, 'finalized') };
const ata = new PublicKey(row.account);
const closed = (await conn.getAccountInfo(ata, 'finalized')) === null;
const quoted = built.txs[0].quotedOutUsd as number;
const result = { owner, sold: row.symbol, mint: row.mint, quotedUsd: quoted, usdcDelta: after.usdc - before.usdc, lamportsDelta: after.lamports - before.lamports, accountClosed: closed, signatures: sigs };
console.log(JSON.stringify(result, null, 1));
if (!closed) stop(1, 'FAIL: token account still open');
if (!(result.usdcDelta >= quoted * 0.9)) stop(1, 'FAIL: USDC received below 90% of the quote');
if (!(result.lamportsDelta > -100_000)) stop(1, 'FAIL: rent was not returned');
fs.appendFileSync(new URL('../.progress/LEDGER.md', import.meta.url), '\n## Funded mainnet sale\n' + JSON.stringify(result) + '\n');
console.log('PASS: sold, USDC received, account closed, rent returned, finalized');
