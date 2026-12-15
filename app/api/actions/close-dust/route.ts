import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { buildTransactions } from '@/lib/build';
import { scanWallet } from '@/lib/scan';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Content-Encoding, Accept-Encoding',
  'Access-Control-Expose-Headers': 'X-Action-Version, X-Blockchain-Ids',
  'X-Action-Version': '2.4',
  'X-Blockchain-Ids': 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
};

const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: cors });
const error = (message: string, status: number) => json({ message }, status);

export function OPTIONS() {
  return new NextResponse(null, { headers: cors });
}

export async function GET(req: NextRequest) {
  const account = req.nextUrl.searchParams.get('account') ?? '';
  try {
    new PublicKey(account);
    const result = await scanWallet(account);
    const rent = result.state === 'ok'
      ? [...result.dust, ...result.emptyAccounts].reduce((sum, item) => sum + item.rentLamports, 0) / 1e9
      : 0;
    const hasCloseable = result.state === 'ok' && (result.dust.length + result.emptyAccounts.length > 0);
    return json({
      type: 'action',
      icon: `${req.nextUrl.origin}/icon.svg`,
      title: 'Writeoff',
      description: result.state === 'ok'
        ? `Close empty and dust token accounts. Live rent to reclaim: ${rent.toFixed(5)} SOL.`
        : 'Close empty and dust token accounts and reclaim their rent.',
      label: 'Close accounts',
      disabled: !hasCloseable,
      links: { actions: [{ type: 'transaction', label: 'Close accounts', href: `/api/actions/close-dust?account=${encodeURIComponent(account)}` }] },
    });
  } catch (e) {
    return error(e instanceof Error && e.message.includes('valid Solana') ? e.message : 'Could not read this wallet right now.', 400);
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { account?: string } | null;
  const account = body?.account ?? '';
  try {
    new PublicKey(account);
  } catch {
    return error('account must be a valid Solana public key.', 400);
  }

  const requestedBatch = Number(req.nextUrl.searchParams.get('batch') ?? 0);
  if (!Number.isSafeInteger(requestedBatch) || requestedBatch < 0 || requestedBatch > 200) {
    return error('batch must be an integer from 0 to 200.', 400);
  }

  try {
    const result = await scanWallet(account);
    if (result.state !== 'ok') return error('This wallet has no empty or dust accounts to close.', 409);
    const items = result.dust.map((row) => ({ mint: row.mint, program: row.program, intent: 'burn' as const }));
    const built = await buildTransactions(account, items, result.emptyAccounts);
    const tx = built.txs[requestedBatch];
    if (!tx) return error(requestedBatch === 0 ? 'This wallet has no empty or dust accounts to close.' : 'All close-account batches are complete.', 409);

    const href = `/api/actions/close-dust?account=${encodeURIComponent(account)}&batch=${requestedBatch + 1}`;
    return json({
      type: 'transaction',
      transaction: tx.base64,
      message: `${tx.label}. Review the transaction in your wallet before signing.`,
      links: { next: requestedBatch + 1 < built.txs.length
        ? { type: 'inline', action: {
            type: 'action',
            title: 'Writeoff',
            icon: `${req.nextUrl.origin}/icon.svg`,
            description: 'Continue closing empty and dust token accounts.',
            label: 'Close next batch',
            links: { actions: [{ type: 'transaction', href, label: `Close next batch (${requestedBatch + 2} of ${built.txs.length})` }] },
          } }
        : { type: 'inline', action: {
            type: 'completed',
            title: 'Writeoff',
            icon: `${req.nextUrl.origin}/icon.svg`,
            description: 'All empty and dust account batches are complete.',
            label: 'Done',
          } } },
    });
  } catch {
    return error('Could not build a close-account transaction. Try again after the wallet data refreshes.', 502);
  }
}
