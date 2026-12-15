export interface Fx {
  currency: string;
  fxPerUsd: number;
  solFiat: number | null;
}

export const USD_FX: Fx = { currency: 'USD', fxPerUsd: 1, solFiat: null };

const REGION_CURRENCY: Record<string, string> = {
  US: 'USD', GB: 'GBP', IN: 'INR', CA: 'CAD', AU: 'AUD', NZ: 'NZD', JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD', SG: 'SGD',
  NG: 'NGN', PH: 'PHP', BR: 'BRL', MX: 'MXN', AR: 'ARS', CL: 'CLP', TR: 'TRY', ZA: 'ZAR', CH: 'CHF', SE: 'SEK', NO: 'NOK',
  DK: 'DKK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', AE: 'AED', SA: 'SAR', ID: 'IDR', MY: 'MYR', TH: 'THB', VN: 'VND', PK: 'PKR',
  BD: 'BDT', UA: 'UAH', IL: 'ILS', TW: 'TWD', LK: 'LKR', KW: 'KWD', BH: 'BHD', GE: 'GEL', RU: 'RUB',
  DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', PT: 'EUR', IE: 'EUR', AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR',
  LU: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR', HR: 'EUR', CY: 'EUR', MT: 'EUR',
};

export function localeCurrency(locale: string): string {
  const region = locale.split(/[-_]/)[1]?.toUpperCase();
  return (region && REGION_CURRENCY[region]) || 'USD';
}

const nfs = new Map<string, Intl.NumberFormat>();
function nf(cur: string, digits: number): Intl.NumberFormat {
  const key = cur + digits;
  let f = nfs.get(key);
  if (!f) {
    const max = new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits ?? 2;
    const d = Math.min(digits, max ?? 2);
    f = new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, minimumFractionDigits: d, maximumFractionDigits: d });
    nfs.set(key, f);
  }
  return f;
}

export function fmtMoney(amount: number, cur: string, digits = 2): string {
  // wide figures in non-dollar currencies drop the minor unit so a table cell never wraps
  return nf(cur, cur !== 'USD' && Math.abs(amount) >= 1000 ? 0 : digits).format(amount);
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
export function fmtPrice(amount: number, cur: string): string {
  if (amount >= 1) return fmtMoney(amount, cur, 2);
  const sym = nf(cur, 0).formatToParts(0).find((p) => p.type === 'currency')?.value ?? cur;
  if (amount >= 0.0001) return sym + amount.toPrecision(3);
  if (amount <= 0) return sym + '0';
  const zeros = Math.floor(-Math.log10(amount));
  const digits = (amount * Math.pow(10, zeros + 3)).toFixed(0).slice(0, 3);
  return sym + '0.0' + String(zeros).split('').map((d) => SUB[Number(d)]).join('') + digits;
}

export function formatters(fx: Fx) {
  return {
    usd: (n: number, digits = 2) => fmtMoney(n * fx.fxPerUsd, fx.currency, digits),
    fiat: (n: number, digits = 2) => fmtMoney(n, fx.currency, digits),
    price: (n: number) => fmtPrice(n * fx.fxPerUsd, fx.currency),
    symbol: nf(fx.currency, 0).formatToParts(0).find((p) => p.type === 'currency')?.value ?? fx.currency,
  };
}
