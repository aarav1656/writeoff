import { getJson } from './http';
import { USDC_MINT } from './types';

const ROOT = 'https://lite-api.jup.ag/swap/v1';

export interface Quote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  priceImpactPct: string;
  routePlan: unknown[];
  [k: string]: unknown;
}

export async function quoteToUsdc(mint: string, amountRaw: string, slippageBps = 100): Promise<Quote | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const q = await quoteOnce(mint, amountRaw, slippageBps);
    if (q) return q;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

async function quoteOnce(mint: string, amountRaw: string, slippageBps: number): Promise<Quote | null> {
  const url = `${ROOT}/quote?inputMint=${mint}&outputMint=${USDC_MINT}&amount=${amountRaw}&slippageBps=${slippageBps}`;
  try {
    return await getJson<Quote>(url);
  } catch (e) {
    if (/\b400\b|404|COULD_NOT_FIND_ANY_ROUTE|TOKEN_NOT_TRADABLE|NO_ROUTES/.test(String(e))) return null;
    throw e;
  }
}

export interface SwapInstruction {
  programId: string;
  accounts: Array<{ pubkey: string; isSigner: boolean; isWritable: boolean }>;
  data: string;
}

export interface SwapInstructions {
  computeBudgetInstructions: SwapInstruction[];
  setupInstructions: SwapInstruction[];
  swapInstruction: SwapInstruction;
  cleanupInstruction: SwapInstruction | null;
  otherInstructions: SwapInstruction[];
  addressLookupTableAddresses: string[];
}

export function swapInstructions(quote: Quote, userPublicKey: string): Promise<SwapInstructions> {
  return getJson<SwapInstructions>(`${ROOT}/swap-instructions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ quoteResponse: quote, userPublicKey, wrapAndUnwrapSol: false, dynamicComputeUnitLimit: true, prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 200000, priorityLevel: 'high' } } }),
  });
}
