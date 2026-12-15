import { PublicKey } from '@solana/web3.js';
import { Balances, PnlRow, MAX_PAGES, fetchBalances, fetchPnlPage, fetchTokenImages, fetchTokenPrices } from './coingecko';
import { HeldAccount, readTokenAccounts } from './chain';
import { mapLimit } from './http';
import { quoteToUsdc } from './jupiter';
import { balanceUnconfirmed, bookableLossUsd, classify, costBasisUsd, isThinExit, isThinReserve } from './formula';
import { DUST_BASIS_USD, EmptyAccount, OUTLIER_USD, Provenance, Row, ScanResult, USDC_MINT, USDT_MINT, WSOL_MINT } from './types';

const QUOTE_BUDGET = 40;
const SKIP = new Set([USDC_MINT, USDT_MINT, WSOL_MINT]);

export function assertWallet(wallet: string): string {
  try {
    return new PublicKey(wallet).toBase58();
  } catch {
    throw new Error('not a valid Solana address');
  }
}

export async function scanWallet(input: string): Promise<ScanResult> {
  const wallet = assertWallet(input);
  const first = await fetchPnlPage(wallet, 1);
  const realized = Number(first.total_realized_pnl_usd);
  const unrealized = Number(first.total_unrealized_pnl_usd);
  const absurdBuy = first.token_stats.some((r) => Number(r.total_buy_usd ?? 0) > OUTLIER_USD);
  if (Math.max(Math.abs(realized), Math.abs(unrealized)) > OUTLIER_USD || absurdBuy) {
    return {
      state: 'not_retail',
      wallet,
      reason: 'Aggregate PnL above $1M puts this wallet outside the retail range this tool prices.',
      realizedUsd: realized,
      unrealizedUsd: unrealized,
      totalTokens: first.total_tokens,
      thresholdUsd: OUTLIER_USD,
    };
  }

  const pages = Math.min(MAX_PAGES, Math.ceil(first.total_tokens / first.token_stats.length || 1));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPnlPage(wallet, i + 2)));
  const pnlRows: PnlRow[] = [first, ...rest].flatMap((p) => p.token_stats);

  const [{ accounts, slot }, balances] = await Promise.all([readTokenAccounts(wallet), fetchBalances(wallet).catch((): Balances | null => null)]);
  const cgByMint = new Map((balances?.rows ?? []).map((b) => [b.address, b]));
  const canonical = accounts.filter((a) => a.canonical);
  const heldByMint = new Map<string, HeldAccount>();
  for (const a of canonical) if (BigInt(a.amountRaw) > 0n) heldByMint.set(a.mint, a);
  const emptyAccounts: EmptyAccount[] = accounts
    .filter((a) => BigInt(a.amountRaw) === 0n)
    .map((a) => ({ account: a.account, mint: a.mint, program: a.program, rentLamports: a.lamports }));

  type Cand = { pnl: PnlRow; acct: HeldAccount; avg: number; basis: number };
  const cands: Cand[] = [];
  for (const pnl of pnlRows) {
    const acct = heldByMint.get(pnl.address);
    const avg = Number(pnl.average_buy_price_usd ?? 0);
    if (!acct || SKIP.has(pnl.address) || !(avg > 0)) continue;
    cands.push({ pnl, acct, avg, basis: costBasisUsd(acct.uiAmount, avg) });
  }
  cands.sort((a, b) => b.basis - a.basis);
  const dustC = cands.filter((c) => c.basis < DUST_BASIS_USD);
  const bigC = cands.filter((c) => c.basis >= DUST_BASIS_USD);
  const toQuote = bigC.slice(0, QUOTE_BUDGET);

  const [quotes, prices, images] = await Promise.all([
    mapLimit(toQuote, 5, (c) => quoteToUsdc(c.acct.mint, c.acct.amountRaw)),
    fetchTokenPrices(toQuote.map((c) => c.acct.mint)),
    fetchTokenImages([...toQuote, ...dustC.slice(0, 60)].map((c) => c.acct.mint)),
  ]);

  const build = (c: Cand, exitUsd: number, routes: number, impact: number | null, cgPrice: number | undefined): Row => {
    const cgValue = cgPrice === undefined ? null : cgPrice * c.acct.uiAmount;
    const bal = cgByMint.get(c.acct.mint);
    const cgBalance = bal ? Number(bal.balance) : null;
    const reserve = bal?.total_reserve_in_usd != null && Number.isFinite(Number(bal.total_reserve_in_usd)) ? Number(bal.total_reserve_in_usd) : null;
    return {
      mint: c.acct.mint,
      symbol: c.pnl.symbol,
      name: c.pnl.name,
      imageUrl: images[c.acct.mint] ?? null,
      program: c.acct.program,
      account: c.acct.account,
      rentLamports: c.acct.lamports,
      decimals: c.acct.decimals,
      held: c.acct.uiAmount,
      heldRaw: c.acct.amountRaw,
      avgCostUsd: c.avg,
      costBasisUsd: c.basis,
      exitUsd,
      routes,
      priceImpactPct: impact,
      cgValueUsd: cgValue,
      cgBalance,
      balanceUnconfirmed: balanceUnconfirmed(cgBalance, c.acct.uiAmount),
      poolReserveUsd: reserve,
      bookableLossUsd: bookableLossUsd(c.basis, exitUsd),
      thinExit: routes > 0 && (isThinExit(exitUsd, cgValue) || isThinReserve(reserve, exitUsd)),
      action: classify(c.basis, routes > 0, exitUsd),
    };
  };

  const rows = toQuote
    .map((c, i) => {
      const q = quotes[i];
      return build(c, q ? Number(q.outAmount) / 1e6 : 0, q ? q.routePlan.length : 0, q ? Number(q.priceImpactPct) * 100 : null, prices[c.acct.mint]);
    })
    .filter((r) => r.bookableLossUsd > 0)
    .sort((a, b) => b.bookableLossUsd - a.bookableLossUsd);
  const dust = dustC.map((c) => build(c, 0, 0, null, undefined));

  const provenance: Provenance = {
    asOf: new Date().toISOString(),
    slot,
    coingeckoRows: pnlRows.length,
    coingeckoTotalTokens: first.total_tokens,
    coingeckoPages: pages,
    heldMints: heldByMint.size,
    quoted: toQuote.length,
    skippedUnquoted: bigC.length - toQuote.length,
    nonCanonicalAccounts: accounts.length - canonical.length,
    balancesRead: balances !== null,
    coingeckoBalanceRows: balances?.rows.length ?? 0,
    coingeckoBalanceHoldings: balances?.holdings ?? 0,
    balanceUnconfirmed: [...rows, ...dust].filter((r) => r.balanceUnconfirmed).length,
  };

  if (!rows.length && !dust.length && !emptyAccounts.length) {
    return { state: 'empty', wallet, reason: 'No held positions with a CoinGecko cost basis and a loss were found.', provenance };
  }
  return {
    state: 'ok',
    wallet,
    rows,
    dust,
    emptyAccounts,
    totalBookableLossUsd: rows.reduce((s, r) => s + r.bookableLossUsd, 0),
    dustBasisUsd: dust.reduce((s, r) => s + r.costBasisUsd, 0),
    reclaimableRentLamports:
      emptyAccounts.reduce((s, a) => s + a.rentLamports, 0) +
      [...dust, ...rows].reduce((s, r) => s + r.rentLamports, 0),
    provenance,
  };
}
