// Live wow-number run. Samples fresh pump.fun trader wallets from the chain, scans each through the live app, pools the result.
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url);
const env = Object.fromEntries(fs.readFileSync(new URL('.env', ROOT), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]));
const RPC = env.SOLANA_RPC_URL;
const APP = process.env.APP ?? 'https://writeoff-rho.vercel.app';
const PUMP = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';
const N = Number(process.env.N ?? 60);
const rpc = async (method, params) => (await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;

const slot = await rpc('getSlot', [{ commitment: 'finalized' }]);
const wallets = new Set();
let before;
for (let page = 0; page < 12 && wallets.size < N * 2; page++) {
  const sigs = (await rpc('getSignaturesForAddress', [PUMP, { limit: 1000, commitment: 'finalized', ...(before ? { before } : {}) }])).filter((s) => !s.err);
  before = sigs[sigs.length - 1]?.signature;
  for (let i = 0; i < sigs.length && wallets.size < N * 2; i += 50) {
    const batch = sigs.slice(i, i + 50).map((s, j) => ({ jsonrpc: '2.0', id: j, method: 'getTransaction', params: [s.signature, { maxSupportedTransactionVersion: 0, encoding: 'json' }] }));
    const res = await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(batch) })).json();
    for (const r of res) { const k = r.result?.transaction?.message?.accountKeys?.[0]; if (k) wallets.add(k); }
  }
}
const sample = [...wallets].sort(() => Math.random() - 0.5).slice(0, N);

console.error('sampled', sample.length, 'wallets at finalized slot', slot);

const out = [];
let next = 0;
async function worker() {
  while (next < sample.length) {
    const w = sample[next++];
    try {
      const r = await fetch(APP + '/api/scan?wallet=' + w, { signal: AbortSignal.timeout(60000) });
      const j = await r.json();
      out.push({ wallet: w, http: r.status, state: j.state, rows: j.rows ?? [], realizedUsd: j.realizedUsd, dust: j.dust?.length ?? 0 });
    } catch (e) { out.push({ wallet: w, state: 'error:' + e.message, rows: [] }); }
  }
}
await Promise.all([worker(), worker(), worker()]);

const states = {};
for (const o of out) states[o.state] = (states[o.state] ?? 0) + 1;
const ok = out.filter((o) => o.state === 'ok');
const withLoss = ok.filter((o) => o.rows.length > 0);
const rows = withLoss.flatMap((o) => o.rows);
const sell = rows.filter((r) => r.action === 'sell');
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const basis = sum(rows, (r) => r.costBasisUsd);
const exit = sum(rows, (r) => r.exitUsd);
const cg = sum(rows, (r) => r.cgValueUsd ?? 0);
const result = {
  ranAt: new Date().toISOString(), finalizedSlot: slot, app: APP, sampled: sample.length, states,
  retailWalletsWithLosingBags: withLoss.length, losingBags: rows.length, bagsWithJupiterExit: sell.length,
  shareWithExit: rows.length ? sell.length / rows.length : null,
  costBasisUsd: basis, jupiterExitUsd: exit, coingeckoMarkUsd: cg,
  bookableLossUsd: sum(rows, (r) => r.bookableLossUsd),
  lossAtCoingeckoMarkUsd: basis - cg,
  rowsWithCgMark: rows.filter((r) => r.cgValueUsd != null).length,
  thinExitBags: rows.filter((r) => r.thinExit).length,
  largestWalletBookableLossUsd: Math.max(...withLoss.map((o) => sum(o.rows, (r) => r.bookableLossUsd))),
  medianWalletBookableLossUsd: (() => { const a = withLoss.map((o) => sum(o.rows, (r) => r.bookableLossUsd)).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; })(),
  bagsExitBelowCoingeckoMark: rows.filter((r) => r.exitUsd < (r.cgValueUsd ?? Infinity)).length,
  nonThin: (() => { const r = rows.filter((x) => !x.thinExit && x.cgValueUsd != null); const b = sum(r, (x) => x.costBasisUsd), e = sum(r, (x) => x.exitUsd), c = sum(r, (x) => x.cgValueUsd); return { bags: r.length, costBasisUsd: b, jupiterExitUsd: e, coingeckoMarkUsd: c, lossAtExitUsd: b - e, lossAtCoingeckoMarkUsd: b - c, extraLossAtExitUsd: c - e }; })(),
  bagRows: rows.map((x) => ({ wallet: x.wallet ?? null, costBasisUsd: x.costBasisUsd, exitUsd: x.exitUsd, cgValueUsd: x.cgValueUsd ?? null, thinExit: !!x.thinExit, action: x.action })),
  perWallet: withLoss.map((o) => ({ wallet: o.wallet, bags: o.rows.length, withExit: o.rows.filter((r) => r.action === 'sell').length, bookableLossUsd: sum(o.rows, (r) => r.bookableLossUsd) })),
};
fs.writeFileSync(new URL('submission/wow.json', ROOT), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
