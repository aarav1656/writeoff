import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { scanWallet } from '@/lib/scan';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get('wallet') ?? '';
  let amount = 0;
  let bags = 0;
  try {
    const result = await scanWallet(wallet);
    if (result.state !== 'ok') return NextResponse.json({ error: 'No live wallet result is available.' }, { status: 404 });
    amount = result.totalBookableLossUsd;
    bags = result.rows.length;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Wallet scan failed.' }, { status: 400 });
  }

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: '#0b0d10', color: '#e9edf2', padding: '76px 88px', fontFamily: 'sans-serif',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#8a93a0', fontSize: 22 }}>
          <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 8, background: '#ff5c61' }} />{' WRITE OFF · SOLANA'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', fontSize: 54, lineHeight: 1.2, fontWeight: 600 }}>This wallet holds</div>
          <div style={{ display: 'flex', fontSize: 96, lineHeight: 1.1, fontWeight: 700, color: '#ff5c61' }}>${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style={{ display: 'flex', fontSize: 54, lineHeight: 1.2, fontWeight: 600 }}>of write-offs before Dec 31</div>
          <div style={{ display: 'flex', fontSize: 28, color: '#8a93a0' }}>{`across ${bags} losing bags, including any that need a burn`}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8a93a0', fontSize: 20 }}>
          <span>{`${wallet.slice(0, 6)}…${wallet.slice(-6)}`}</span>
          <span>Live prices · Data by CoinGecko</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'no-store' } },
  );
}
