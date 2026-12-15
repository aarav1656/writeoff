import { NextRequest, NextResponse } from 'next/server';
import { assertWallet } from '@/lib/scan';
import { ytdGains } from '@/lib/gains';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const wallet = assertWallet(req.nextUrl.searchParams.get('wallet') ?? '');
    return NextResponse.json(await ytdGains(wallet));
  } catch (e) {
    const message = e instanceof Error ? e.message : 'gains failed';
    return NextResponse.json({ state: 'error', error: message }, { status: message.includes('valid Solana') ? 400 : 502 });
  }
}
