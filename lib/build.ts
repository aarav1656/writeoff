import {
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  PublicKey,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import { createBurnCheckedInstruction, createCloseAccountInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { connection, programId } from './chain';
import { Quote, SwapInstruction, quoteToUsdc, swapInstructions } from './jupiter';

export type Intent = 'sell' | 'burn';
export interface BuildItem {
  mint: string;
  program: 'spl' | 'token2022';
  intent: Intent;
}
export interface BuildEmpty {
  account: string;
  program: 'spl' | 'token2022';
}
export interface BuiltTx {
  id: string;
  label: string;
  kind: 'sell_close' | 'burn_close' | 'close_empty' | 'close_after_sell';
  base64: string;
  mints: string[];
  accounts: string[];
  quotedOutUsd?: number;
  after?: string;
}
export interface BuildFailure {
  mint: string;
  reason: string;
}

const MAX_TX_BYTES = 1232;
const EMPTY_PER_TX = 12;

const toIx = (i: SwapInstruction) =>
  new TransactionInstruction({
    programId: new PublicKey(i.programId),
    keys: i.accounts.map((a) => ({ pubkey: new PublicKey(a.pubkey), isSigner: a.isSigner, isWritable: a.isWritable })),
    data: Buffer.from(i.data, 'base64'),
  });

async function lookupTables(addresses: string[]): Promise<AddressLookupTableAccount[]> {
  const conn = connection();
  const found = await Promise.all(addresses.map((a) => conn.getAddressLookupTable(new PublicKey(a))));
  return found.map((f) => f.value).filter((v): v is AddressLookupTableAccount => v !== null);
}

async function compile(owner: PublicKey, ixs: TransactionInstruction[], blockhash: string, alts: AddressLookupTableAccount[] = []) {
  const msg = new TransactionMessage({ payerKey: owner, recentBlockhash: blockhash, instructions: ixs }).compileToV0Message(alts);
  return new VersionedTransaction(msg);
}

export async function buildTransactions(ownerStr: string, items: BuildItem[], empties: BuildEmpty[]) {
  const owner = new PublicKey(ownerStr);
  const conn = connection();
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
  const txs: BuiltTx[] = [];
  const failures: BuildFailure[] = [];

  for (const item of items) {
    try {
      const prog = programId(item.program);
      const mint = new PublicKey(item.mint);
      const ata = getAssociatedTokenAddressSync(mint, owner, true, prog);
      const bal = await conn.getTokenAccountBalance(ata, 'confirmed');
      const amount = BigInt(bal.value.amount);
      const close = createCloseAccountInstruction(ata, owner, owner, [], prog);

      if (item.intent === 'burn') {
        const ixs: TransactionInstruction[] = [];
        if (amount > 0n) ixs.push(createBurnCheckedInstruction(ata, mint, owner, amount, bal.value.decimals, [], prog));
        ixs.push(close);
        const tx = await compile(owner, ixs, blockhash);
        txs.push({ id: `burn-${item.mint}`, label: `Close ${item.mint.slice(0, 4)}`, kind: 'burn_close', base64: Buffer.from(tx.serialize()).toString('base64'), mints: [item.mint], accounts: [ata.toBase58()] });
        continue;
      }

      if (amount === 0n) throw new Error('nothing held');
      const quote: Quote | null = await quoteToUsdc(item.mint, amount.toString());
      if (!quote) throw new Error('no Jupiter route to USDC right now');
      const si = await swapInstructions(quote, ownerStr);
      const base = [
        ...si.computeBudgetInstructions.map(toIx),
        ...si.setupInstructions.map(toIx),
        toIx(si.swapInstruction),
        ...(si.cleanupInstruction ? [toIx(si.cleanupInstruction)] : []),
        ...si.otherInstructions.map(toIx),
      ];
      const alts = await lookupTables(si.addressLookupTableAddresses);
      const quotedOutUsd = Number(quote.outAmount) / 1e6;
      const combined = await compile(owner, [...base, close], blockhash, alts);
      if (combined.serialize().length <= MAX_TX_BYTES) {
        txs.push({ id: `sell-${item.mint}`, label: `Sell and close ${item.mint.slice(0, 4)}`, kind: 'sell_close', base64: Buffer.from(combined.serialize()).toString('base64'), mints: [item.mint], accounts: [ata.toBase58()], quotedOutUsd });
      } else {
        const swapOnly = await compile(owner, base, blockhash, alts);
        if (swapOnly.serialize().length > MAX_TX_BYTES) throw new Error('route does not fit one transaction');
        const closeOnly = await compile(owner, [close], blockhash);
        txs.push({ id: `sell-${item.mint}`, label: `Sell ${item.mint.slice(0, 4)}`, kind: 'sell_close', base64: Buffer.from(swapOnly.serialize()).toString('base64'), mints: [item.mint], accounts: [ata.toBase58()], quotedOutUsd });
        txs.push({ id: `close-${item.mint}`, label: `Close ${item.mint.slice(0, 4)}`, kind: 'close_after_sell', base64: Buffer.from(closeOnly.serialize()).toString('base64'), mints: [item.mint], accounts: [ata.toBase58()], after: `sell-${item.mint}` });
      }
    } catch (e) {
      failures.push({ mint: item.mint, reason: e instanceof Error ? e.message : 'build failed' });
    }
  }

  for (let i = 0; i < empties.length; i += EMPTY_PER_TX) {
    const chunk = empties.slice(i, i + EMPTY_PER_TX);
    const ixs = chunk.map((e) => createCloseAccountInstruction(new PublicKey(e.account), owner, owner, [], programId(e.program)));
    const tx = await compile(owner, ixs, blockhash);
    txs.push({ id: `empty-${i / EMPTY_PER_TX}`, label: `Close ${chunk.length} empty accounts`, kind: 'close_empty', base64: Buffer.from(tx.serialize()).toString('base64'), mints: [], accounts: chunk.map((c) => c.account) });
  }

  return { txs, failures, blockhash, lastValidBlockHeight };
}
