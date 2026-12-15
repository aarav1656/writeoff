export type Action = 'sell' | 'close_dust' | 'abandon';

export interface Row {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  program: 'spl' | 'token2022';
  account: string;
  rentLamports: number;
  decimals: number;
  held: number;
  heldRaw: string;
  avgCostUsd: number;
  costBasisUsd: number;
  exitUsd: number;
  routes: number;
  priceImpactPct: number | null;
  cgValueUsd: number | null;
  cgBalance: number | null;
  balanceUnconfirmed: boolean;
  poolReserveUsd: number | null;
  bookableLossUsd: number;
  thinExit: boolean;
  action: Action;
}

export interface EmptyAccount {
  account: string;
  mint: string;
  program: 'spl' | 'token2022';
  rentLamports: number;
}

export interface Provenance {
  asOf: string;
  slot: number;
  coingeckoRows: number;
  coingeckoTotalTokens: number;
  coingeckoPages: number;
  heldMints: number;
  quoted: number;
  skippedUnquoted: number;
  nonCanonicalAccounts: number;
  balancesRead: boolean;
  coingeckoBalanceRows: number;
  coingeckoBalanceHoldings: number;
  balanceUnconfirmed: number;
}

export type ScanResult =
  | {
      state: 'ok';
      wallet: string;
      rows: Row[];
      dust: Row[];
      emptyAccounts: EmptyAccount[];
      totalBookableLossUsd: number;
      dustBasisUsd: number;
      reclaimableRentLamports: number;
      provenance: Provenance;
    }
  | {
      state: 'not_retail';
      wallet: string;
      reason: string;
      realizedUsd: number;
      unrealizedUsd: number;
      totalTokens: number;
      thresholdUsd: number;
    }
  | { state: 'empty'; wallet: string; reason: string; provenance: Provenance };

export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const WSOL_MINT = 'So11111111111111111111111111111111111111112';
export const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
export const DUST_BASIS_USD = 1;
export const THIN_EXIT_DISAGREEMENT = 0.5;
export const BALANCE_TOLERANCE = 0.005;
export const RESERVE_MULTIPLE = 5;
export const OUTLIER_USD = 1_000_000;
