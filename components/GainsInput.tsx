'use client';
import { useEffect, useRef, useState } from 'react';
import type { GainsResult } from '@/lib/gains';
import { usd } from '@/lib/format';

export function GainsInput({ wallet, value, onChange }: { wallet: string; value: string; onChange: (v: string) => void }) {
  const [g, setG] = useState<GainsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const edited = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let live = true;
    edited.current = false;
    setG(null);
    setLoading(true);
    fetch(`/api/scan/gains?wallet=${encodeURIComponent(wallet)}`)
      .then((r) => r.json())
      .then((body: GainsResult | { state: 'error' }) => {
        if (!live || body.state === 'error') return;
        setG(body);
        if (!edited.current && body.state !== 'none') onChangeRef.current(String(Math.max(0, Math.round(body.realizedUsd))));
      })
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [wallet]);

  const net = g && g.state !== 'none' ? g.realizedUsd : null;
  return (
    <div>
      <label className="field-label" htmlFor="gains">Realized gains this year</label>
      <div className="money">
        <span>$</span>
        <input
          id="gains"
          className="input"
          inputMode="decimal"
          value={value}
          onChange={(e) => {
            edited.current = true;
            onChange(e.target.value.replace(/[^0-9.]/g, ''));
          }}
          placeholder={loading ? 'Reading your sells' : '0'}
        />
      </div>
      <p className="hint" style={{ marginTop: 6 }} aria-live="polite">
        {loading && 'Reading this year’s sells from CoinGecko…'}
        {g && g.state !== 'none' && (
          <>
            {g.label}. {g.state === 'ytd' ? `${g.costedSells.toLocaleString()} sells counted. ` : ''}
            {net !== null && net < 0 ? `Your sells net to a loss of ${usd(-net)}, so no gains to offset. ` : ''}
            {g.truncated ? 'Very active wallet, the busiest days are partly covered. ' : ''}
            Edit it if your records differ.
          </>
        )}
        {g && g.state === 'none' && 'No trade history found on CoinGecko. Type your gains.'}
        {!loading && !g && 'Type your gains for the year.'}
      </p>
    </div>
  );
}
