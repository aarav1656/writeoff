'use client';
import './market.css';
import type { FiatInfo } from '@/lib/market';

export function CurrencySelect({ value, list, onChange }: { value: string; list: FiatInfo[]; onChange: (code: string) => void }) {
  const opts = list.length ? list : [{ code: value, name: value }];
  return (
    <select className="input cur-select" aria-label="Currency" value={value} onChange={(e) => onChange(e.target.value)}>
      {opts.map((f) => (
        <option key={f.code} value={f.code}>{f.code} {f.name}</option>
      ))}
    </select>
  );
}
