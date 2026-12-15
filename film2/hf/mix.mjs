// narration placed on the film clock + ducked music bed -> assets/mix.wav
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const D = new URL('.', import.meta.url).pathname;
const tm = JSON.parse(fs.readFileSync(D + 'timing.json', 'utf8'));
const files = tm.files; const total = tm.total;
const args = ['-loglevel', 'error', '-y'];
files.forEach((f) => args.push('-i', f.file));
args.push('-i', D + 'assets/bed.wav');
args.push('-i', D + 'assets/sfx.wav');
const parts = files.map((f, i) => `[${i}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${Math.round(f.start * 1000)}:all=1[v${i}]`);
const vin = files.map((_, i) => `[v${i}]`).join('');
const bi = files.length; const si = bi + 1;
const fc = parts.join(';') + `;${vin}amix=inputs=${files.length}:normalize=0:duration=longest,apad=whole_dur=${total.toFixed(3)},atrim=0:${total.toFixed(3)},aformat=channel_layouts=stereo,asplit=2[vo][sc];[${bi}:a]loudnorm=I=-24:TP=-2,aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${total.toFixed(3)}[bed];[bed][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[duck];[${si}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${total.toFixed(3)},volume=0.7[sfx];[vo][duck][sfx]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=48000[m]`;
args.push('-filter_complex', fc, '-map', '[m]', '-ar', '48000', '-c:a', 'pcm_s16le', D + 'assets/mix.wav');
const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
console.log('mix ok', total.toFixed(2));
