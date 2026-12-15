// Assemble the live product section from the real v3 captures, retimed to the narration windows.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const D = new URL('.', import.meta.url).pathname;
const FR = '/Users/kamal/Desktop/revenue/solana/writeoff/.progress/video/frames/';
const timing = JSON.parse(fs.readFileSync(D + 'timing.json', 'utf8'));
const { T, SC } = timing;
const FPS = 30;
const srcs = {};
const load = (name) => {
  if (srcs[name]) return srcs[name];
  const j = JSON.parse(fs.readFileSync(FR + name + '/frames.json', 'utf8'));
  let c = 0; const starts = j.frames.map(([fn, d]) => { const s = c; c += d; return { fn, s }; });
  return (srcs[name] = { dir: FR + name + '/', starts, total: c });
};
const at = (name, t) => {
  const S = load(name); const x = Math.min(Math.max(t, 0), S.total - 1e-6);
  let lo = 0, hi = S.starts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S.starts[m].s <= x) lo = m; else hi = m - 1; }
  return S.dir + S.starts[lo].fn;
};
// per line: parts of [source, from, to, share of the line window]; windows tile the live scene
const PLAN = JSON.parse(fs.readFileSync(D + 'live-plan3.json', 'utf8'));
const ids = Object.keys(PLAN);
const bounds = ids.map((id, i) => [i === 0 ? SC.live[0] : (T[ids[i - 1]][1] + T[id][0]) / 2, i === ids.length - 1 ? SC.live[1] : (T[id][1] + T[ids[i + 1]][0]) / 2]);
const out = D + 'assets/livef3/'; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
let n = 0; const report = [];
ids.forEach((id, i) => {
  const [w0, w1] = bounds[i]; const N = Math.max(1, Math.round((w1 - w0) * FPS));
  const parts = PLAN[id]; const tot = parts.reduce((a, p) => a + (p.share ?? 1), 0);
  let used = 0; const info = [];
  parts.forEach((p, j) => {
    if (p.b === 'END') p = { ...p, b: load(p.src).total - 0.05 };
    const cnt = j === parts.length - 1 ? N - used : Math.round(N * (p.share ?? 1) / tot);
    for (let k = 0; k < cnt; k++) { const u = cnt > 1 ? k / (cnt - 1) : 0; const f = at(p.src, p.a + (p.b - p.a) * u); n++; fs.symlinkSync(f, out + String(n).padStart(5, '0') + '.jpg'); }
    used += cnt; info.push(p.src + ' ' + p.a + '-' + p.b + ' @' + ((p.b - p.a) / (cnt / FPS)).toFixed(2) + 'x');
  });
  report.push(id + ' ' + (w1 - w0).toFixed(2) + 's ' + info.join(' | '));
});
console.log(report.join('\n'));
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', out + '%05d.jpg', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', String(FPS), D + 'assets/live3.mp4'], { encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
console.log('live.mp4 frames', n, 'secs', (n / FPS).toFixed(2), 'scene', (SC.live[1] - SC.live[0]).toFixed(2));
