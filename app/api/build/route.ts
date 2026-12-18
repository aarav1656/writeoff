import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { BuildEmpty, BuildItem, buildTransactions } from '@/lib/build';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

const isKey = (s: unknown) => {
  try {
    return typeof s === 'string' && !!new PublicKey(s);
  } catch {
    return false;
  }
};

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { owner?: string; items?: BuildItem[]; empties?: BuildEmpty[] } | null;
  if (!body || !isKey(body.owner)) return NextResponse.json({ error: 'owner must be a Solana address' }, { status: 400 });
  const items = body.items ?? [];
  const empties = body.empties ?? [];
  const valid =
    items.length <= 60 &&
    empties.length <= 600 &&
    items.every((i) => isKey(i.mint) && (i.program === 'spl' || i.program === 'token2022') && (i.intent === 'sell' || i.intent === 'burn')) &&
    empties.every((e) => isKey(e.account) && (e.program === 'spl' || e.program === 'token2022'));
  if (!valid) return NextResponse.json({ error: 'invalid build request' }, { status: 400 });
  try {
    return NextResponse.json(await buildTransactions(body.owner as string, items, empties));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'build failed' }, { status: 502 });
  }
}
