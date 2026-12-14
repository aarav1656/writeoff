export const usd = (n: number, digits = 2) =>
  (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const sol = (lamports: number) => (lamports / 1e9).toFixed(4) + ' SOL';

export function qty(n: number): string {
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (n >= 1) return n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return n.toPrecision(3);
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
export function price(n: number): string {
  if (n >= 1) return usd(n, 2);
  if (n >= 0.0001) return '$' + n.toPrecision(3);
  if (n <= 0) return '$0';
  const zeros = Math.floor(-Math.log10(n));
  const digits = (n * Math.pow(10, zeros + 3)).toFixed(0).slice(0, 3);
  return '$0.0' + String(zeros).split('').map((d) => SUB[Number(d)]).join('') + digits;
}

export const short = (s: string, n = 4) => `${s.slice(0, n)}…${s.slice(-n)}`;

export const solscan = (sig: string) => `https://solscan.io/tx/${sig}`;