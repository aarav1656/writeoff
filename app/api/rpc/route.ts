import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['sendTransaction', 'getSignatureStatuses', 'getTransaction', 'getLatestBlockhash', 'getBlockHeight', 'getAccountInfo', 'getBalance']);

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { jsonrpc?: string; id?: unknown; method?: string; params?: unknown } | null;
  if (!body || typeof body.method !== 'string' || !ALLOWED.has(body.method)) {
    return NextResponse.json({ error: 'method not allowed' }, { status: 400 });
  }
  const upstream = await fetch(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: body.id ?? 1, method: body.method, params: body.params ?? [] }),
    cache: 'no-store',
  });
  return new NextResponse(await upstream.text(), { status: upstream.status, headers: { 'content-type': 'application/json' } });
}
