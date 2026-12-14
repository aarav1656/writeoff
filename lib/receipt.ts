import { Outcome } from './execute';
import { solscan } from './format';

export function receiptCsv(o: Outcome): string {
  const head = ['finished_at', 'wallet', 'label', 'kind', 'mints', 'signature', 'status', 'quoted_exit_usd', 'usdc_received', 'sol_delta', 'finalized_slot', 'solscan'];
  const lines = o.results.map((r) =>
    [
      o.finishedAt,
      o.wallet,
      r.label,
      r.kind,
      r.mints.join(' '),
      r.signature,
      r.status,
      r.quotedOutUsd?.toFixed(6) ?? '',
      r.usdcReceived?.toFixed(6) ?? '',
      r.solDeltaLamports !== undefined ? (r.solDeltaLamports / 1e9).toFixed(9) : '',
      r.slot ?? '',
      solscan(r.signature),
    ]
      .map((c) => `"${String(c).replace(/"/g, '""')}"`)
      .join(','),
  );
  return [head.join(','), ...lines].join('\n') + '\n';
}

export function planCsv(wallet: string, rows: Array<{ symbol: string; mint: string; held: number; avgCostUsd: number; costBasisUsd: number; exitUsd: number; bookableLossUsd: number; action: string; thinExit: boolean }>, asOf: string): string {
  const head = ['as_of', 'wallet', 'symbol', 'mint', 'held', 'coingecko_avg_cost_usd', 'cost_basis_usd', 'jupiter_exit_usd', 'bookable_loss_usd', 'action', 'thin_exit'];
  const lines = rows.map((r) =>
    [asOf, wallet, r.symbol, r.mint, r.held, r.avgCostUsd, r.costBasisUsd.toFixed(6), r.exitUsd.toFixed(6), r.bookableLossUsd.toFixed(6), r.action, r.thinExit]
      .map((c) => `"${String(c).replace(/"/g, '""')}"`)
      .join(','),
  );
  return [head.join(','), ...lines].join('\n') + '\n';
}
