import { NextRequest, NextResponse } from 'next/server';
import { scanWallet } from '@/lib/scan';
import { withTrace } from '@/lib/trace';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get('wallet') ?? '';
  const fresh = req.nextUrl.searchParams.has('fresh');
  try {
    const { value, calls } = await withTrace(() => scanWallet(wallet));
    return NextResponse.json({ ...value, timings: calls }, { headers: { 'Cache-Control': fresh ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'scan failed';
    return NextResponse.json({ state: 'error', error: message }, { status: message.includes('valid Solana') ? 400 : 502 });
  }
}
