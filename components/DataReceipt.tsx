'use client';
import './market.css';
import { Call, summarize } from '@/lib/calls';

export function DataReceipt({ calls, slot, asOf }: { calls: Call[]; slot?: number; asOf?: string }) {
  const stats = summarize(calls);
  const total = stats.reduce((s, e) => s + e.count, 0);
  if (!total) return null;
  const kb = stats.reduce((s, e) => s + e.bytes, 0) / 1024;
  return (
    <details className="panel receipt">
      <summary>
        <span className="grow">CoinGecko data at work</span>
        <span className="chip">{total} calls, {stats.length} endpoints</span>
        <span className="caret" aria-hidden>›</span>
      </summary>
      <div className="receipt-body">
        <table>
          <thead>
            <tr><th>Endpoint</th><th className="n">Calls</th><th className="n">Median</th><th className="n hide-sm">Slowest</th><th className="n hide-sm">Status</th></tr>
          </thead>
          <tbody>
            {stats.map((e) => (
              <tr key={e.endpoint}>
                <td className="ep">{e.endpoint}</td>
                <td className="n">{e.count}</td>
                <td className="n">{e.medianMs} ms</td>
                <td className="n hide-sm">{e.maxMs} ms</td>
                <td className="n hide-sm">{e.ok === e.count ? '200' : `${e.ok} ok, ${e.count - e.ok} retried`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="receipt-meta">
          <span>{kb.toFixed(0)} KB read</span>
          {slot !== undefined && <span>Solana slot {slot.toLocaleString()}</span>}
          {asOf && <span>Read {new Date(asOf).toUTCString()}</span>}
          <a href="https://www.coingecko.com/en/api?utm_source=writeoff&utm_medium=referral" target="_blank" rel="noreferrer" className="brand"><img src="/brand/coingecko.png" alt="" width={14} height={14} />Data by CoinGecko</a>
        </div>
      </div>
    </details>
  );
}
