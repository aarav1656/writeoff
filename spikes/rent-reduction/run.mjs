// Spike: does a hardcoded token-account rent figure survive SIMD-0437 step 3 (epoch 1110, 2026-12-09)?
// Reads the live rent-exempt minimum for a 165-byte token account and the lamports actually held by
// every token account of a wallet, then compares the two with the pre-reduction constant 2,039,280.
// usage: node spikes/rent-reduction/run.mjs <wallet>
const wallet = process.argv[2];
if (!wallet) throw new Error('usage: node spikes/rent-reduction/run.mjs <wallet>');
const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const rpc = async (method, params) => {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(method + ': ' + j.error.message);
  return j.result;
};
const OLD_CONSTANT = 2039280;
const [min, epoch] = await Promise.all([rpc('getMinimumBalanceForRentExemption', [165]), rpc('getEpochInfo', [{ commitment: 'finalized' }])]);
const programs = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const accounts = (await Promise.all(programs.map((programId) => rpc('getTokenAccountsByOwner', [wallet, { programId }, { encoding: 'base64', commitment: 'finalized' }])))).flatMap((r) => r.value);
const held = accounts.map((a) => a.account.lamports);
const total = held.reduce((s, x) => s + x, 0);
console.log(JSON.stringify({
  epoch: epoch.epoch,
  slot: epoch.absoluteSlot,
  minimumFor165Bytes: min,
  preReductionConstant: OLD_CONSTANT,
  tokenAccounts: held.length,
  lamportsHeldInTokenAccounts: total,
  lamportsAtLiveMinimum: held.length * min,
  surplusIfRentRefunded: total - held.length * min,
  hardcodedConstantWouldReport: held.length * OLD_CONSTANT,
  hardcodedConstantError: held.length * OLD_CONSTANT - total,
}, null, 2));
