import { NextRequest, NextResponse } from 'next/server';
import { buildPostmortem, isMint } from '@/lib/postmortem';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, ctx: { params: Promise<{ mint: string }> }) {
  const { mint } = await ctx.params;
  const q = req.nextUrl.searchParams;
  const wallet = q.get('wallet') ?? '';
  const avgRaw = q.get('avg');
  const avg = avgRaw === null ? null : Number(avgRaw);
  if (!isMint(mint)) return NextResponse.json({ state: 'error', error: 'mint is not a valid Solana address' }, { status: 400 });
  if (wallet && !isMint(wallet)) return NextResponse.json({ state: 'error', error: 'wallet is not a valid Solana address' }, { status: 400 });
  if (avg !== null && !(Number.isFinite(avg) && avg >= 0)) return NextResponse.json({ state: 'error', error: 'avg must be a non-negative number' }, { status: 400 });
  try {
    const pm = await buildPostmortem(mint, { wallet: wallet || undefined, avgCostUsd: avg });
    return NextResponse.json({ state: 'ok', ...pm }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600' } });
  } catch (e) {
    return NextResponse.json({ state: 'error', error: e instanceof Error ? e.message : 'postmortem failed' }, { status: 502 });
  }
}
