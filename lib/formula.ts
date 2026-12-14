import { Action, DUST_BASIS_USD, THIN_EXIT_DISAGREEMENT } from './types';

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
