import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { fetchTokenImages } from '@/lib/coingecko';
import { logoDataUri } from '@/lib/logos';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const mints = (req.nextUrl.searchParams.get('m') ?? '').split(',').filter(Boolean).slice(0, 4);
  try {
    mints.forEach((m) => new PublicKey(m));
  } catch {
    return new Response('m must be comma separated Solana mints', { status: 400 });
  }
  const images = mints.length ? await fetchTokenImages(mints) : {};
  const urls = mints.flatMap((m) => (images[m] ? [images[m]] : []));
  const data = (await Promise.all(urls.map(logoDataUri))).filter((d): d is string => d !== null);
  if (!data.length) return new Response('No CoinGecko logo for these mints', { status: 404 });
  const size = data.length === 1 ? 300 : 220;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0b0d10', gap: 28 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 24, width: 520 }}>
          {data.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} width={size} height={size} alt="" style={{ width: size, height: size, borderRadius: size / 2, background: '#181c22' }} />
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#e9edf2', fontSize: 34, fontWeight: 600 }}>
          <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 8, background: '#ff5c61' }} />
          Writeoff
        </div>
      </div>
    ),
    { width: 600, height: 600, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } },
  );
}
