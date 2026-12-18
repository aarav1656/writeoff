import { NextRequest, NextResponse } from 'next/server';
import { assertWallet } from '@/lib/scan';
import { ytdGains } from '@/lib/gains';
import { withTrace } from '@/lib/trace';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const wallet = assertWallet(req.nextUrl.searchParams.get('wallet') ?? '');
    const { value, calls } = await withTrace(() => ytdGains(wallet));
    return NextResponse.json({ ...value, timings: calls }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'gains failed';
    return NextResponse.json({ state: 'error', error: message }, { status: message.includes('valid Solana') ? 400 : 502 });
  }
}
