import { Action, BALANCE_TOLERANCE, DUST_BASIS_USD, RESERVE_MULTIPLE, THIN_EXIT_DISAGREEMENT } from './types';

export function costBasisUsd(held: number, avgCostUsd: number): number {
  return held * avgCostUsd;
}

export function bookableLossUsd(costBasis: number, exitUsd: number): number {
  return Math.max(0, costBasis - exitUsd);
}

export function isThinExit(exitUsd: number, cgValueUsd: number | null): boolean {
  if (cgValueUsd === null) return false;
  const top = Math.max(exitUsd, cgValueUsd);
  if (top <= 0) return false;
  return Math.abs(exitUsd - cgValueUsd) / top > THIN_EXIT_DISAGREEMENT;
}

// CoinGecko balance vs RPC amount. No CoinGecko row means unconfirmed. RPC stays the amount any transaction uses.
export function balanceUnconfirmed(cgBalance: number | null, rpcAmount: number): boolean {
  if (cgBalance === null) return true;
  const top = Math.max(cgBalance, rpcAmount);
  return top > 0 && Math.abs(cgBalance - rpcAmount) / top > BALANCE_TOLERANCE;
}

// Pool reserve below 5x the position's exit value (or no reserve figure) means the exit moves the pool.
export function isThinReserve(reserveUsd: number | null, exitUsd: number): boolean {
  return reserveUsd === null || reserveUsd < RESERVE_MULTIPLE * exitUsd;
}

export function classify(costBasis: number, hasRoute: boolean, exitUsd: number): Action {
  if (costBasis < DUST_BASIS_USD) return 'close_dust';
  return hasRoute && exitUsd > 0 ? 'sell' : 'abandon';
}

export interface TaxPlan {
  offsetUsd: number;
  taxSavedUsd: number;
}

export function taxPlan(selectedLossUsd: number, realizedGainsUsd: number, ratePct: number): TaxPlan {
  const offsetUsd = Math.max(0, Math.min(selectedLossUsd, realizedGainsUsd));
  return { offsetUsd, taxSavedUsd: offsetUsd * (ratePct / 100) };
}
