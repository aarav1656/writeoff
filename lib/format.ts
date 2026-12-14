export const usd = (n: number, digits = 2) =>
  (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const sol = (lamports: number) => (lamports / 1e9).toFixed(4) + ' SOL';

export function qty(n: number): string {
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (n >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return n.toPrecision(3);
}

export function price(n: number): string {
  if (n >= 1) return usd(n, 2);
  return '$' + n.toPrecision(3);
}

export const short = (s: string, n = 4) => `${s.slice(0, n)}…${s.slice(-n)}`;

export const solscan = (sig: string) => `https://solscan.io/tx/${sig}`;
