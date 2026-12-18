import { NextRequest, NextResponse } from 'next/server';
import { fetchFx } from '@/lib/market';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const cur = (req.nextUrl.searchParams.get('cur') ?? 'usd').slice(0, 8);
  try {
    return NextResponse.json(await fetchFx(cur), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' } });
  } catch (e) {
    return NextResponse.json({ state: 'error', error: e instanceof Error ? e.message : 'fx failed' }, { status: 502 });
  }
}
