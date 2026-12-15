// Spike: CoinGecko Token Balances by Wallet Address on Solana (changelog 2026-12-01).
// Can it replace the getParsedTokenAccountsByOwner read for holdings, and does it carry price and liquidity?
// usage: COINGECKO_API_KEY=... SOLANA_RPC_URL=... node spikes/cg-wallet-balances/run.mjs <wallet>
const wallet = process.argv[2];
if (!wallet) throw new Error('usage: node spikes/cg-wallet-balances/run.mjs <wallet>');
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY missing');
const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const rpc = async (method, params) => {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(method + ': ' + j.error.message);
  return j.result;
};
const cgRes = await fetch('https://pro-api.coingecko.com/api/v3/onchain/wallets/' + wallet + '/balances?networks=solana', { headers: { 'x-cg-pro-api-key': KEY } });
if (!cgRes.ok) throw new Error('coingecko balances ' + cgRes.status + ' ' + (await cgRes.text()).slice(0, 200));
const cg = (await cgRes.json()).data.attributes;
const cgSol = cg.balances.filter((b) => b.network === 'solana' && b.token_type !== 'native');
const programs = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const chain = (await Promise.all(programs.map((programId) => rpc('getTokenAccountsByOwner', [wallet, { programId }, { encoding: 'jsonParsed', commitment: 'finalized' }])))).flatMap((r) => r.value);
const held = new Map();
for (const a of chain) {
  const i = a.account.data.parsed.info;
  if (Number(i.tokenAmount.amount) > 0) held.set(i.mint, (held.get(i.mint) || 0) + Number(i.tokenAmount.uiAmountString));
}
let both = 0, balanceMismatch = 0, onlyCg = 0;
for (const b of cgSol) {
  if (!held.has(b.address)) { onlyCg++; continue; }
  both++;
  const rel = Math.abs(Number(b.balance) - held.get(b.address)) / Math.max(held.get(b.address), 1e-12);
  if (rel > 0.0001) balanceMismatch++;
}
const onlyChain = [...held.keys()].filter((m) => !cgSol.some((b) => b.address === m)).length;
console.log(JSON.stringify({
  wallet,
  coingeckoSolanaTokens: cgSol.length,
  onChainNonZeroMints: held.size,
  inBoth: both,
  balanceMismatchOver0_01pct: balanceMismatch,
  onlyInCoingecko: onlyCg,
  onlyOnChain: onlyChain,
  fieldsPerRow: cgSol[0] ? Object.keys(cgSol[0]) : [],
  lastUpdatedAt: cg.networks.map((n) => ({ network: n.network, at: n.last_updated_at })),
}, null, 2));
