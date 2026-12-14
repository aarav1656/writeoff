import { NextRequest, NextResponse } from 'next/server';
import { scanWallet } from '@/lib/scan';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get('wallet') ?? '';
  try {
    return NextResponse.json(await scanWallet(wallet));
  } catch (e) {
    const message = e instanceof Error ? e.message : 'scan failed';
    return NextResponse.json({ state: 'error', error: message }, { status: message.includes('valid Solana') ? 400 : 502 });
  }
}
