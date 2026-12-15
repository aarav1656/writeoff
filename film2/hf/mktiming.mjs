// timing.json from per-line clip durations (vo/A|B/clips/<id>.wav), falling back to a word-count estimate
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const D = new URL('.', import.meta.url).pathname;
const script = JSON.parse(fs.readFileSync(D + '../script.json', 'utf8'));
const dur = (l) => {
  for (const d of ['A', 'B']) {
    const f = D + '../vo/' + d + '/clips/' + l.id + '.wav';
    if (fs.existsSync(f)) return { d: +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim(), file: f, real: true };
  }
  return { d: l.cap.split(/\s+/).length / 2.9, real: false };
};
const GAP = +(process.env.GAP || 0.2), SGAP = +(process.env.SGAP || 0.45), LEAD = 0.55, TAIL = +(process.env.TAIL || 1.5);
const HOLD = { l2: 0.5, s3: 2.1 };
const key = { problem: 'p', solution: 's', how: 'h', arch: 'a', live: 'live', close: 'c' };
let t = LEAD; const T = {}; const files = []; let prev = null; let real = 0;
for (const l of script) {
  const x = dur(l); if (x.real) real++;
  if (prev) t += (prev.scene === l.scene ? GAP : SGAP);
  T[l.id] = [t, t + x.d]; if (x.file) files.push({ id: l.id, start: t, file: x.file });
  t += x.d + (HOLD[l.id] || 0); prev = l;
}
const total = t + TAIL;
const SC = {}; const order = ['problem', 'solution', 'how', 'arch', 'live', 'close'];
let startB = 0;
order.forEach((sc, i) => {
  const ids = script.filter((l) => l.scene === sc).map((l) => l.id);
  const last = T[ids[ids.length - 1]][1];
  const nextFirst = order[i + 1] ? T[script.find((l) => l.scene === order[i + 1]).id][0] : null;
  const end = nextFirst === null ? total : (last + nextFirst) / 2;
  SC[key[sc]] = [startB, end]; startB = end;
});
const caps = [];
for (const l of script) {
  const text = l.cap; const [a, b] = T[l.id];
  const sents = text.match(/[^.!?]+[.!?]?/g).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  for (const s of sents) {
    const w = s.split(/\s+/);
    if (w.length <= 9) { chunks.push(s); continue; }
    const parts = s.split(/(?<=,|:)\s+/);
    let cur = '';
    for (const p of parts) { if ((cur + ' ' + p).trim().split(/\s+/).length > 10 && cur) { chunks.push(cur.trim()); cur = p; } else cur = (cur + ' ' + p).trim(); }
    if (cur) chunks.push(cur.trim());
  }
  // split any chunk still over 11 words in half
  const fin = [];
  for (const c of chunks) { const w = c.split(/\s+/); if (w.length > 11) { const h = Math.ceil(w.length / 2); fin.push(w.slice(0, h).join(' '), w.slice(h).join(' ')); } else fin.push(c); }
  const tot = fin.reduce((x, c) => x + c.length, 0); let acc = 0;
  for (const c of fin) { const s0 = a + (b - a) * acc / tot; acc += c.length; const s1 = a + (b - a) * acc / tot; caps.push({ start: s0, end: s1, text: c }); }
}
// captions never overlap: clamp ends to next start
for (let i = 0; i < caps.length - 1; i++) if (caps[i].end > caps[i + 1].start) caps[i].end = caps[i + 1].start;
for (const c of caps) c.end = Math.max(c.end, c.start + 0.3);
// sound events
const lineText = Object.fromEntries(script.map((l) => [l.id, l.cap]));
const atp = (id, phrase) => { const tx = lineText[id]; const i = tx.indexOf(phrase); return T[id][0] + (T[id][1] - T[id][0]) * Math.max(0, i) / tx.length; };
const events = [];
for (const k of ['p', 's', 'h', 'a', 'live']) events.push({ t: SC[k][1] - 0.14, kind: 'whoosh' });
events.push({ t: (T.p1[1] + T.p2[0]) / 2 - 0.14, kind: 'whoosh' }, { t: (T.p2[1] + T.p3[0]) / 2 - 0.14, kind: 'whoosh' });
for (const id of ['h2', 'h3', 'h4', 'hx', 'h5']) if (T[id]) events.push({ t: T[id][0] - 0.4, kind: 'whoosh' });
if (T.c4) events.push({ t: (T.c2[1] + T.c4[0]) / 2 - 0.14, kind: 'whoosh' }, { t: (T.c4[1] + T.c5[0]) / 2 - 0.14, kind: 'whoosh' });
events.push({ t: T.p1[0] + (T.p1[1] - T.p1[0]) * 0.52, kind: 'thud' });
events.push({ t: T.s1[1] - 0.3, kind: 'click' }, { t: atp('p2', 'all with') + 1.0, kind: 'click' }, { t: T.h5[0] + 0.9, kind: 'click' });
fs.writeFileSync(D + 'timing.json', JSON.stringify({ total, T, SC, caps, files, events, realClips: real }, null, 1));
console.log('timing: total', total.toFixed(2), 'real clips', real + '/' + script.length, JSON.stringify(SC));
