import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { buildTransactions } from '@/lib/build';
import { scanWallet } from '@/lib/scan';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Content-Encoding, Accept-Encoding',
  'Access-Control-Expose-Headers': 'X-Action-Version, X-Blockchain-Ids',
  'X-Action-Version': '2.4',
  'X-Blockchain-Ids': 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
};

const json = (data: unknown, status = 200, cache?: string) => NextResponse.json(data, { status, headers: cache ? { ...cors, 'Cache-Control': cache } : cors });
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
    const logoMints = result.state === 'ok' ? [...result.dust].filter((r) => r.imageUrl).slice(0, 4).map((r) => r.mint) : [];
    const icon = logoMints.length ? `${req.nextUrl.origin}/api/actions/icon?m=${logoMints.join(',')}` : `${req.nextUrl.origin}/icon.svg`;
    const hasCloseable = result.state === 'ok' && (result.dust.length + result.emptyAccounts.length > 0);
    return json({
      type: 'action',
      icon,
      title: 'Writeoff',
      description: result.state === 'ok'
        ? `Close empty and dust token accounts. Deposit to reclaim: ${rent.toFixed(5)} SOL.`
        : 'Close empty and dust token accounts and reclaim their deposits.',
      label: 'Close accounts',
      disabled: !hasCloseable,
      links: { actions: [{ type: 'transaction', label: 'Close accounts', href: `/api/actions/close-dust?account=${encodeURIComponent(account)}` }] },
    }, 200, 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  } catch (e) {
    if (e instanceof Error && /Invalid public key|valid Solana/.test(e.message)) return error('account must be a valid Solana public key.', 400);
    console.error('close-dust read failed', e instanceof Error ? e.message : e);
    return error('Could not read this wallet right now.', 502);
  }
}

async function buildAction(req: NextRequest, account: string) {
  try {
    new PublicKey(account);
  } catch {
    return error('account must be a valid Solana public key.', 400);
  }

  const stageParam = req.nextUrl.searchParams.get('stage');
  if (stageParam && stageParam !== 'dust' && stageParam !== 'empty') return error('stage must be dust or empty.', 400);
  const cursor = req.nextUrl.searchParams.get('cursor') ?? '';
  if (cursor) {
    try { new PublicKey(cursor); } catch { return error('cursor must be a Solana public key.', 400); }
  }

  try {
    const result = await scanWallet(account);
    if (result.state !== 'ok') return error('This wallet has no empty or dust accounts to close.', 409);
    const stage = stageParam ?? (result.dust.length ? 'dust' : 'empty');
    const dust = [...result.dust].filter((row) => row.mint > cursor).sort((a, b) => a.mint.localeCompare(b.mint));
    const empties = [...result.emptyAccounts].filter((item) => item.account > cursor).sort((a, b) => a.account.localeCompare(b.account));
    const selectedDust = stage === 'dust' ? dust.slice(0, 1) : [];
    const selectedEmpties = stage === 'empty' ? empties.slice(0, 12) : [];
    if (!selectedDust.length && !selectedEmpties.length) return error('All close-account batches are complete.', 409);

    const built = await buildTransactions(account, selectedDust.map((row) => ({ mint: row.mint, program: row.program, intent: 'burn' as const })), selectedEmpties);
    const tx = built.txs[0];
    if (!tx) return error('Could not build a close-account transaction.', 502);
    const hasMoreDust = stage === 'dust' && dust.length > 1;
    const hasEmpties = result.emptyAccounts.length > 0;
    const hasMoreEmpties = stage === 'empty' && empties.length > selectedEmpties.length;
    const nextStage = hasMoreDust ? 'dust' : hasMoreEmpties || (stage === 'dust' && hasEmpties) ? 'empty' : null;
    const nextCursor = hasMoreDust ? selectedDust[0].mint : hasMoreEmpties ? selectedEmpties.at(-1)!.account : '';
    const href = nextStage
      ? `/api/actions/close-dust?account=${encodeURIComponent(account)}&stage=${nextStage}${nextCursor ? `&cursor=${encodeURIComponent(nextCursor)}` : ''}`
      : '';
    return json({
      type: 'transaction',
      transaction: tx.base64,
      message: `${tx.label}. Review the transaction in your wallet before signing.`,
      links: { next: nextStage
        ? { type: 'inline', action: {
            type: 'action',
            title: 'Writeoff',
            icon: `${req.nextUrl.origin}/icon.svg`,
            description: 'Continue closing empty and dust token accounts.',
            label: 'Close next batch',
            links: { actions: [{ type: 'transaction', href, label: 'Close next batch' }] },
          } }
        : { type: 'inline', action: {
            type: 'completed',
            title: 'Writeoff',
            icon: `${req.nextUrl.origin}/icon.svg`,
            description: 'All empty and dust account batches are complete.',
            label: 'Done',
          } } },
    });
  } catch (e) {
    console.error('close-dust build failed', e instanceof Error ? e.message : e);
    return error('Could not build a close-account transaction. Try again after the wallet data refreshes.', 502);
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { account?: string } | null;
  const account = body?.account ?? '';
  let res = await buildAction(req, account);
  if (res.status === 502) res = await buildAction(req, account);
  return res;
}
