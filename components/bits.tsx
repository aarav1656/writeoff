'use client';
import { useState } from 'react';

export function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

export function Disc({ seed, label, size = 32, src }: { seed: string; label: string; size?: number; src?: string | null }) {
  const h = hue(seed);
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="disc disc-img"
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="disc"
      aria-hidden
      style={{ width: size, height: size, background: `hsl(${h} 38% 20%)`, color: `hsl(${h} 75% 78%)`, fontSize: size * 0.4 }}
    >
      {label.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 1).toUpperCase() || '?'}
    </span>
  );
}

export function Avatar({ seed }: { seed: string }) {
  const a = hue(seed);
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  const cells: boolean[] = [];
  let x = h || 1;
  for (let i = 0; i < 15; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    cells.push((x & 7) < 3);
  }
  const rects = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const src = c < 3 ? c : 4 - c;
    if (cells[r * 3 + src]) rects.push(<rect key={r * 5 + c} x={c + 0.5} y={r + 0.5} width="1" height="1" rx="0.2" />);
  }
  return (
    <svg className="avatar" viewBox="0 0 6 6" aria-hidden style={{ background: `hsl(${a} 40% 22%)`, borderRadius: '50%', padding: 0 }}>
      <g fill={`hsl(${a} 70% 72%)`}>{rects}</g>
    </svg>
  );
}

export function CopyButton({ text, label = 'Copy address' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={done ? 'Copied' : label}
      title={done ? 'Copied' : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {done ? (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="#3ecf8e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="5.5" y="5.5" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M10.5 5.5V4a1.5 1.5 0 00-1.5-1.5H4A1.5 1.5 0 002.5 4v5A1.5 1.5 0 004 10.5h1.5" stroke="currentColor" strokeWidth="1.3" /></svg>
      )}
    </button>
  );
}

export function External() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden><path d="M3 1.5h5.5V7M8.5 1.5L1.5 8.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}

export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect width="24" height="24" rx="7" fill="#181c22" />
      <path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 18.5h14" stroke="#e9edf2" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Write-off bar: the whole bar is what was paid, grey is what a buyer pays today, red is the loss. */
export function WriteoffBar({ paid, exit, wide }: { paid: number; exit: number; wide?: boolean }) {
  const pct = paid > 0 ? Math.max(0, Math.min(1, exit / paid)) * 100 : 0;
  return (
    <span className={wide ? 'bar wide' : 'bar'} role="img" aria-label={`Exit is ${pct.toFixed(0)}% of what was paid`}>
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}
