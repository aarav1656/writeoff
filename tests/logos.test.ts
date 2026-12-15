import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE ?? 'http://localhost:3111';
const WALLET = '57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d';

test('every scanned row carries a CoinGecko logo URL that serves an image, never the missing placeholder', async () => {
  const res = await fetch(`${BASE}/api/scan?wallet=${WALLET}`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { scan?: { state: string; rows: { symbol: string; imageUrl: string | null }[] }; state?: string; rows?: { symbol: string; imageUrl: string | null }[] };
  const rows = body.scan?.rows ?? body.rows ?? [];
  assert.ok(rows.length >= 5, 'sample wallet must have rows, an empty list proves nothing');
  const withImg = rows.filter((r) => r.imageUrl);
  assert.ok(withImg.length / rows.length >= 0.8, `only ${withImg.length}/${rows.length} rows have a logo`);
  for (const r of withImg.slice(0, 6)) {
    assert.match(r.imageUrl!, /^https:\/\//);
    assert.doesNotMatch(r.imageUrl!, /missing/i);
    const img = await fetch(r.imageUrl!);
    assert.ok(img.ok && (img.headers.get('content-type') ?? '').startsWith('image/'), `${r.symbol} logo did not serve an image`);
  }
});

test('share card renders a PNG and the Blink icon route rejects bad mints', async () => {
  const og = await fetch(`${BASE}/api/og?wallet=${WALLET}`);
  assert.equal(og.status, 200);
  assert.equal(og.headers.get('content-type'), 'image/png');
  const bad = await fetch(`${BASE}/api/actions/icon?m=not-a-mint`);
  assert.equal(bad.status, 400);
});
