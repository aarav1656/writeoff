import { VersionedTransaction } from '@solana/web3.js';
import bs58 from 'bs58';
import type { BuiltTx } from './build';
import { Buffer } from 'buffer';
import { Row, EmptyAccount, ScanResult, USDC_MINT } from './types';

export interface TxResult {
  id: string;
  label: string;
  kind: BuiltTx['kind'];
  mints: string[];
  quotedOutUsd: number | null;
  signature: string;
  status: 'finalized' | 'failed' | 'expired';
  error?: string;
  slot?: number;
  usdcReceived?: number;
  solDeltaLamports?: number;
}

export interface Progress {
  phase: 'building' | 'signing' | 'sending' | 'confirming' | 'verifying' | 'done';
  detail: string;
  results: TxResult[];
}

export interface Outcome {
  results: TxResult[];
  failures: Array<{ mint: string; reason: string }>;
  postCondition: { closedAccounts: number; expectedClosed: number; remainingMints: string[] };
  wallet: string;
  finishedAt: string;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const body = await res.json();
  if (body.error) throw new Error(body.error.message ?? JSON.stringify(body.error));
  return body.result as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function awaitFinalized(signature: string, lastValidBlockHeight: number): Promise<{ status: TxResult['status']; error?: string; slot?: number }> {
  const started = Date.now();
  while (Date.now() - started < 150_000) {
    const res = await rpc<{ value: Array<{ confirmationStatus?: string; err: unknown; slot: number } | null> }>('getSignatureStatuses', [[signature], { searchTransactionHistory: true }]);
    const s = res.value[0];
    if (s?.err) return { status: 'failed', error: JSON.stringify(s.err), slot: s.slot };
    if (s?.confirmationStatus === 'finalized') return { status: 'finalized', slot: s.slot };
    const height = await rpc<number>('getBlockHeight', [{ commitment: 'confirmed' }]);
    if (!s && height > lastValidBlockHeight + 10) return { status: 'expired', error: 'blockhash expired before landing' };
    await sleep(1500);
  }
  return { status: 'expired', error: 'not finalized within 150s' };
}

interface ParsedTx {
  meta: {
    err: unknown;
    fee: number;
    preBalances: number[];
    postBalances: number[];
    preTokenBalances: Array<{ owner?: string; mint: string; uiTokenAmount: { uiAmount: number | null } }>;
    postTokenBalances: Array<{ owner?: string; mint: string; uiTokenAmount: { uiAmount: number | null } }>;
  };
  transaction: { message: { accountKeys: Array<{ pubkey: string }> } };
}

async function settlement(signature: string, owner: string) {
  const tx = await rpc<ParsedTx | null>('getTransaction', [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
  if (!tx) return {};
  const idx = tx.transaction.message.accountKeys.findIndex((k) => k.pubkey === owner);
  const usdc = (list: ParsedTx['meta']['preTokenBalances']) => list.filter((b) => b.owner === owner && b.mint === USDC_MINT).reduce((s, b) => s + (b.uiTokenAmount.uiAmount ?? 0), 0);
  return {
    usdcReceived: usdc(tx.meta.postTokenBalances) - usdc(tx.meta.preTokenBalances),
    solDeltaLamports: idx >= 0 ? tx.meta.postBalances[idx] - tx.meta.preBalances[idx] : undefined,
  };
}

export interface ExecuteArgs {
  owner: string;
  rows: Row[];
  empties: EmptyAccount[];
  signAll: (txs: VersionedTransaction[]) => Promise<VersionedTransaction[]>;
  onProgress: (p: Progress) => void;
}

export async function executePlan({ owner, rows, empties, signAll, onProgress }: ExecuteArgs): Promise<Outcome> {
  const results: TxResult[] = [];
  const emit = (phase: Progress['phase'], detail: string) => onProgress({ phase, detail, results: [...results] });

  emit('building', 'Quoting exits and assembling transactions');
  const items = rows.map((r) => ({ mint: r.mint, program: r.program, intent: r.action === 'sell' ? 'sell' : 'burn' }));
  const res = await fetch('/api/build', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ owner, items, empties: empties.map((e) => ({ account: e.account, program: e.program })) }) });
  const built = (await res.json()) as { txs?: BuiltTx[]; failures?: Array<{ mint: string; reason: string }>; lastValidBlockHeight?: number; error?: string };
  if (!built.txs) throw new Error(built.error ?? 'build failed');
  if (!built.txs.length) throw new Error('nothing to sign: ' + (built.failures ?? []).map((f) => f.reason).join('; '));

  emit('signing', `Approve ${built.txs.length} transactions in your wallet`);
  const unsigned = built.txs.map((t) => VersionedTransaction.deserialize(Buffer.from(t.base64, 'base64')));
  const signed = await signAll(unsigned);
  const sigOf = (tx: VersionedTransaction) => bs58.encode(tx.signatures[0]);
  const byId = new Map(built.txs.map((t, i) => [t.id, { meta: t, tx: signed[i] }]));
  const lastValid = built.lastValidBlockHeight ?? Number.MAX_SAFE_INTEGER;
  const done = new Map<string, TxResult>();
  const settle = new Map<string, () => void>();
  const settled = new Map<string, Promise<void>>(built.txs.map((t) => [t.id, new Promise<void>((resolve) => settle.set(t.id, resolve))]));
  const waitFor = async (id: string): Promise<TxResult> => {
    await settled.get(id);
    return done.get(id)!;
  };

  const run = async (id: string): Promise<void> => {
    try {
      await runOne(id);
    } finally {
      settle.get(id)!();
    }
  };
  const runOne = async (id: string): Promise<void> => {
    const { meta, tx } = byId.get(id)!;
    if (meta.after) {
      const dep = await waitFor(meta.after);
      if (dep.status !== 'finalized') {
        const r: TxResult = { id, label: meta.label, kind: meta.kind, mints: meta.mints, quotedOutUsd: null, signature: sigOf(tx), status: 'failed', error: 'skipped: sale did not finalize' };
        done.set(id, r);
        results.push(r);
        return;
      }
    }
    const signature = sigOf(tx);
    let r: TxResult;
    try {
      const sent = await rpc<string>('sendTransaction', [Buffer.from(tx.serialize()).toString('base64'), { encoding: 'base64', skipPreflight: false, preflightCommitment: 'confirmed', maxRetries: 5 }]);
      if (sent !== signature) throw new Error('RPC returned a different signature');
      const fin = await awaitFinalized(signature, lastValid);
      r = { id, label: meta.label, kind: meta.kind, mints: meta.mints, quotedOutUsd: meta.quotedOutUsd ?? null, signature, ...fin };
      if (fin.status === 'finalized') Object.assign(r, await settlement(signature, owner));
    } catch (e) {
      r = { id, label: meta.label, kind: meta.kind, mints: meta.mints, quotedOutUsd: meta.quotedOutUsd ?? null, signature, status: 'failed', error: e instanceof Error ? e.message : 'send failed' };
    }
    done.set(id, r);
    results.push(r);
    emit('confirming', `${results.length} of ${built.txs!.length} transactions settled`);
  };

  emit('sending', 'Broadcasting');
  await Promise.all(built.txs.map((t) => run(t.id)));

  emit('verifying', 'Re-reading the wallet from the chain');
  const after = (await (await fetch(`/api/scan?wallet=${owner}&fresh=1`)).json()) as ScanResult;
  const finalizedKinds = results.filter((r) => r.status === 'finalized');
  const touched = new Set(finalizedKinds.flatMap((r) => r.mints));
  const stillThere = after.state === 'ok' ? [...after.rows, ...after.dust].map((r) => r.mint).filter((m) => touched.has(m)) : [];
  const expectedClosed = built.txs.filter((t) => done.get(t.id)?.status === 'finalized').reduce((s, t) => s + t.accounts.length, 0);
  const remainingEmpty = after.state === 'ok' ? after.emptyAccounts.map((a) => a.account) : [];
  const closedEmpty = empties.filter((e) => !remainingEmpty.includes(e.account)).length;
  const closedAccounts = touched.size - stillThere.length + (finalizedKinds.some((r) => r.kind === 'close_empty') ? closedEmpty : 0);

  const outcome: Outcome = { results, failures: built.failures ?? [], postCondition: { closedAccounts, expectedClosed, remainingMints: stillThere }, wallet: owner, finishedAt: new Date().toISOString() };
  emit('done', 'Finalized and verified');
  return outcome;
}
