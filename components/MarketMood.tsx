'use client';
import './market.css';
import type { Fng, FxResponse } from '@/lib/market';

function Spark({ week }: { week: number[] }) {
  const w = 6, g = 3, h = 20;
  return (
    <svg width={week.length * (w + g)} height={h} viewBox={`0 0 ${week.length * (w + g)} ${h}`} role="img" aria-label={`Fear and greed, last ${week.length} days: ${week.join(', ')}`}>
      {week.map((v, i) => (
        <rect key={i} x={i * (w + g)} y={h - Math.max(2, (v / 100) * h)} width={w} height={Math.max(2, (v / 100) * h)} rx="1.5" fill={i === week.length - 1 ? '#e9edf2' : '#4b5563'} />
      ))}
    </svg>
  );
}

const label = (f: Fng) => f.label.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

export function MarketMood({ fng, market }: { fng: Fng | null; market: FxResponse['market'] }) {
  if (!fng && !market) return null;
  const tone = !fng ? '' : fng.value <= 25 ? 'loss' : fng.value <= 45 ? 'warn' : '';
  return (
    <div className="mood" aria-label="Market mood">
      {fng && (
        <>
          <span className={`chip ${tone}`}>Market mood: {label(fng)}, {fng.value}</span>
          <Spark week={fng.week} />
        </>
      )}
      {market && (
        <span>
          Crypto market cap <b>{market.capChange24hPct >= 0 ? '+' : ''}{market.capChange24hPct.toFixed(1)}%</b> in 24h
        </span>
      )}
    </div>
  );
}
