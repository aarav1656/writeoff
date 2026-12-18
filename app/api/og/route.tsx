import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { scanWallet } from '@/lib/scan';
import { logoDataUri } from '@/lib/logos';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get('wallet') ?? '';
  let amount = 0;
  let bags = 0;
  let logos: { symbol: string; src: string }[] = [];
  try {
    const result = await scanWallet(wallet);
    if (result.state !== 'ok') return NextResponse.json({ error: 'No live wallet result is available.' }, { status: 404 });
    amount = result.totalBookableLossUsd;
    bags = result.rows.length;
    const top = result.rows.filter((r) => r.imageUrl).slice(0, 6);
    const data = await Promise.all(top.map((r) => logoDataUri(r.imageUrl!)));
    logos = top.flatMap((r, i) => (data[i] ? [{ symbol: r.symbol, src: data[i]! }] : []));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Wallet scan failed.' }, { status: 400 });
  }

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: '#0b0d10', color: '#e9edf2', padding: '60px 88px', fontFamily: 'sans-serif',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#8a93a0', fontSize: 22 }}>
          <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 8, background: '#ff5c61' }} />{' WRITE OFF · SOLANA'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', fontSize: 54, lineHeight: 1.2, fontWeight: 600 }}>This wallet holds</div>
          <div style={{ display: 'flex', fontSize: 96, lineHeight: 1.1, fontWeight: 700, color: '#ff5c61' }}>${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style={{ display: 'flex', fontSize: 54, lineHeight: 1.2, fontWeight: 600 }}>of write-offs before Dec 31</div>
          <div style={{ display: 'flex', fontSize: 28, color: '#8a93a0' }}>{`across ${bags} losing bags, including any that need a burn`}</div>
          {logos.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 14 }}>
              {logos.map((l, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={l.symbol + i} src={l.src} width={64} height={64} alt="" style={{ width: 64, height: 64, borderRadius: 32, marginLeft: i ? -14 : 0, border: '4px solid #0b0d10', background: '#181c22' }} />
              ))}
              <div style={{ display: 'flex', marginLeft: 20, fontSize: 26, color: '#8a93a0' }}>{logos.map((l) => l.symbol).join(' · ')}</div>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8a93a0', fontSize: 20 }}>
          <span>{`${wallet.slice(0, 6)}…${wallet.slice(-6)}`}</span>
          <span>Live prices · Data by CoinGecko</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800' } },
  );
}
