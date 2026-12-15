'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Row } from '@/lib/types';
import type { ChartPoint, Postmortem, Tone } from '@/lib/postmortem';
import { price, short } from '@/lib/format';
import { Disc } from './bits';
import './postmortem.css';

type Loaded = (Postmortem & { state: 'ok' }) | { state: 'error'; error: string };

const day = (t: number | string) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function BagChart({ points, avgCostUsd, firstBuyAt, removalAt }: { points: ChartPoint[]; avgCostUsd: number; firstBuyAt: string | null; removalAt: string | null }) {
  const W = 400, H = 140, PX = 4, PT = 12, PB = 20;
  const from = firstBuyAt ? Date.parse(firstBuyAt) - 2 * 86_400_000 : -Infinity;
  const pts = points.filter((p) => p.t >= from && p.close > 0);
  const shown = pts.length >= 2 ? pts : points.filter((p) => p.close > 0);
  if (shown.length < 2) return <p className="muted pm-note">Not enough daily candles to draw a chart.</p>;
  const prices = [...shown.map((p) => p.close), ...(avgCostUsd > 0 ? [avgCostUsd] : [])];
  const lo = Math.log(Math.min(...prices)), hi = Math.log(Math.max(...prices));
  const span = hi - lo || 1;
  const t0 = shown[0].t, t1 = shown[shown.length - 1].t;
  const x = (t: number) => PX + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * PX);
  const y = (p: number) => PT + (1 - (Math.log(p) - lo) / span) * (H - PT - PB);
  const line = shown.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.close).toFixed(1)).join('');
  const peak = shown.reduce((m, p) => (p.close > m.close ? p : m), shown[0]);
  const last = shown[shown.length - 1];
  const buyT = firstBuyAt ? Date.parse(firstBuyAt) : null;
  const remT = removalAt ? Date.parse(removalAt) : null;
  const inside = (t: number | null) => t !== null && t >= t0 && t <= t1;
  return (
    <svg className="pm-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Daily price from ${day(t0)} to ${day(t1)}, log scale, ${price(peak.close)} peak to ${price(last.close)} now`}>
      {avgCostUsd > 0 && (
        <g>
          <line x1={PX} x2={W - PX} y1={y(avgCostUsd)} y2={y(avgCostUsd)} className="pm-cost" />
          <text x={W - PX} y={y(avgCostUsd) - 4} textAnchor="end" className="pm-lbl">your average cost {price(avgCostUsd)}</text>
        </g>
      )}
      {inside(remT) && <line x1={x(remT!)} x2={x(remT!)} y1={PT} y2={H - PB} className="pm-rem" />}
      <path d={line} className="pm-line" />
      <circle cx={x(peak.t)} cy={y(peak.close)} r="3" className="pm-peak" />
      <circle cx={x(last.t)} cy={y(last.close)} r="3.5" className="pm-now" />
      {inside(buyT) && <circle cx={x(buyT!)} cy={y(shown.reduce((m, p) => (Math.abs(p.t - buyT!) < Math.abs(m.t - buyT!) ? p : m), shown[0]).close)} r="4" className="pm-buy" />}
      <text x={PX} y={H - 5} className="pm-lbl">{day(t0)}</text>
      <text x={W - PX} y={H - 5} textAnchor="end" className="pm-lbl">{day(t1)}</text>
    </svg>
  );
}

const TONE: Record<Tone, string> = { bad: 'bad', warn: 'warn', ok: 'ok' };

function Body({ data, row }: { data: Postmortem; row: Row }) {
  const t = data.token;
  const rem0 = data.liquidity?.biggestRemoval ?? null;
  const chartFrom = data.firstBuy ? Date.parse(data.firstBuy.at) - 2 * 86_400_000 : (data.chart?.[0]?.t ?? 0);
  const rem = rem0 && rem0.usd >= 1000 && Date.parse(rem0.at) >= chartFrom ? rem0 : null;
  return (
    <>
      <p className="pm-verdict">{data.verdict.headline}</p>
      <div className="pm-chart-wrap">
        {data.chart ? (
          <BagChart points={data.chart} avgCostUsd={row.avgCostUsd} firstBuyAt={data.firstBuy?.at ?? null} removalAt={rem?.at ?? null} />
        ) : (
          <p className="muted pm-note">Daily candles unavailable: {data.unavailable.chart ?? 'no data'}</p>
        )}
        <div className="pm-key">
          <span><i className="k-line" />Daily close</span>
          <span><i className="k-cost" />Your average cost</span>
          {data.firstBuy && <span><i className="k-buy" />First buy {day(data.firstBuy.at)}</span>}
          {rem && <span><i className="k-rem" />Largest removal {day(rem.at)}</span>}
        </div>
      </div>
      <ul className="pm-list">
        {data.verdict.findings.map((f) => (
          <li key={f.key} className={'pm-f ' + TONE[f.tone]}><span className="pm-dot" aria-hidden /><span>{f.text}</span></li>
        ))}
        {!data.liquidity && data.liquidityNote && <li className="pm-f ok"><span className="pm-dot" aria-hidden /><span>{data.liquidityNote}.</span></li>}
      </ul>
      {t && (
        <div className="pm-facts">
          {t.gtScore !== null && <span className="chip">GeckoTerminal score {Math.round(t.gtScore)}/100{t.gtVerified ? ', verified' : ''}</span>}
          {t.freezeAuthorityLive !== null && <span className={'chip ' + (t.freezeAuthorityLive ? 'loss' : '')}>Freeze authority {t.freezeAuthorityLive ? 'live' : 'renounced'}</span>}
          {t.mintAuthorityLive !== null && <span className={'chip ' + (t.mintAuthorityLive ? 'warn' : '')}>Mint authority {t.mintAuthorityLive ? 'live' : 'renounced'}</span>}
          {t.holdersCount !== null && <span className="chip">{t.holdersCount.toLocaleString('en-US')} holders</span>}
        </div>
      )}
      {Object.keys(data.unavailable).length > 0 && (
        <p className="muted pm-note">Not returned by CoinGecko this time: {Object.keys(data.unavailable).join(', ')}.</p>
      )}
      <p className="pm-prov">
        CoinGecko onchain data read {new Date(data.asOf).toUTCString()}, all figures in USD. Your cost {price(row.avgCostUsd)} is CoinGecko's average buy price for this wallet.
      </p>
    </>
  );
}

function Drawer({ row, wallet, onClose }: { row: Row; wallet: string; onClose: () => void }) {
  const [data, setData] = useState<Loaded | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const load = useCallback(() => {
    setData(null);
    const q = new URLSearchParams({ wallet, avg: String(row.avgCostUsd) });
    fetch(`/api/bag/${row.mint}?${q}`)
      .then((r) => r.json() as Promise<Loaded>)
      .then(setData)
      .catch((e) => setData({ state: 'error', error: e instanceof TypeError ? 'Could not reach Writeoff. Check your connection and retry.' : e instanceof Error ? e.message : 'request failed' }));
  }, [row.mint, row.avgCostUsd, wallet]);
  useEffect(load, [load]);
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(
    <div className="pm-scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="pm-drawer" role="dialog" aria-modal="true" aria-label={`Post-mortem for ${row.symbol}`}>
        <header className="pm-head">
          <div className="pm-title">
            <Disc seed={row.mint} label={row.symbol} size={36} src={row.imageUrl} />
            <div>
              <h2>Why {row.symbol} died</h2>
              <a className="ext mono" style={{ fontSize: 12 }} href={`https://solscan.io/token/${row.mint}`} target="_blank" rel="noreferrer">{short(row.mint)}</a>
            </div>
          </div>
          <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label="Close post-mortem">✕</button>
        </header>
        {!data && <div className="pm-skel" aria-busy="true"><i /><i /><i /><i /></div>}
        {data?.state === 'error' && <p className="notice" role="alert">{data.error} <button className="link" onClick={load}>Retry</button></p>}
        {data?.state === 'ok' && <Body data={data} row={row} />}
      </aside>
    </div>,
    document.body,
  );
}

export function BagPostmortem({ row, wallet }: { row: Row; wallet: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const label = useMemo(() => `Why ${row.symbol} died`, [row.symbol]);
  return (
    <>
      <button type="button" className="pm-open" onClick={() => setOpen(true)} aria-label={label}>Why it died</button>
      {open && <Drawer row={row} wallet={wallet} onClose={close} />}
    </>
  );
}
