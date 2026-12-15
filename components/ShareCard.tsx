'use client';

import { short, usd } from '@/lib/format';

export function ShareCard({ wallet, amount }: { wallet: string; amount: number }) {
  const origin = typeof window === 'undefined' ? 'https://writeoff-rho.vercel.app' : window.location.origin;
  const resultUrl = `${origin}/?wallet=${encodeURIComponent(wallet)}`;
  const imageUrl = `/api/og?wallet=${encodeURIComponent(wallet)}`;
  const text = `This wallet holds ${usd(amount)} of write-offs before Dec 31`;
  const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(resultUrl)}`;

  return (
    <div className="share-card" aria-label={`Share ${short(wallet)} wallet result`}>
      <img src={imageUrl} alt={`This wallet holds ${usd(amount)} of write-offs before Dec 31. Data by CoinGecko.`} />
      <a className="btn sm" href={shareUrl} target="_blank" rel="noreferrer">Share on X</a>
    </div>
  );
}
