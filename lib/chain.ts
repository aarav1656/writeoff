import { Connection, PublicKey } from '@solana/web3.js';
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token';

export const connection = () => new Connection(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com', 'confirmed');

export interface HeldAccount {
  account: string;
  mint: string;
  program: 'spl' | 'token2022';
  amountRaw: string;
  decimals: number;
  uiAmount: number;
  lamports: number;
  canonical: boolean;
}

export const programId = (p: 'spl' | 'token2022') => (p === 'spl' ? TOKEN_PROGRAM_ID : TOKEN_2022_PROGRAM_ID);

export async function readTokenAccounts(owner: string): Promise<{ accounts: HeldAccount[]; slot: number }> {
  const conn = connection();
  const ownerKey = new PublicKey(owner);
  const programs: Array<'spl' | 'token2022'> = ['spl', 'token2022'];
  const results = await Promise.all(
    programs.map((p) => conn.getParsedTokenAccountsByOwner(ownerKey, { programId: programId(p) })),
  );
  const accounts: HeldAccount[] = [];
  results.forEach((res, i) => {
    for (const item of res.value) {
      const info = item.account.data.parsed.info;
      const mint = new PublicKey(info.mint);
      const ata = getAssociatedTokenAddressSync(mint, ownerKey, true, programId(programs[i]), ASSOCIATED_TOKEN_PROGRAM_ID);
      accounts.push({
        account: item.pubkey.toBase58(),
        mint: info.mint,
        program: programs[i],
        amountRaw: info.tokenAmount.amount,
        decimals: info.tokenAmount.decimals,
        uiAmount: Number(info.tokenAmount.uiAmountString ?? info.tokenAmount.uiAmount ?? 0),
        lamports: item.account.lamports,
        canonical: ata.equals(item.pubkey),
      });
    }
  });
  const slot = Math.max(...results.map((r) => r.context.slot));
  return { accounts, slot };
}
