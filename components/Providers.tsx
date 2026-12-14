'use client';
import { WalletProvider } from '@solana/wallet-adapter-react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WalletProvider wallets={[]} autoConnect>
      {children}
    </WalletProvider>
  );
}
