// Builds index.html from script.json + timing.json + src/*.js
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname;
const script = JSON.parse(fs.readFileSync(D + '../script.json', 'utf8'));
const timing = JSON.parse(fs.readFileSync(D + 'timing.json', 'utf8'));
const LINES = Object.fromEntries(script.map((l) => [l.id, { text: l.cap, scene: l.scene }]));
const { T, SC, total, caps } = timing;
const src = (f) => fs.readFileSync(D + 'src/' + f, 'utf8');
const fontsCss = fs.readFileSync(D + 'fonts.css', 'utf8');
const ZOOM = JSON.parse(fs.readFileSync(D + 'zoom.json', 'utf8'));
const LIDS = Object.keys(ZOOM);
const baseId = (k) => k.split('@')[0];
const LBASE = {}; const lineKeys = [...new Set(LIDS.map(baseId))];
lineKeys.forEach((id, i) => { LBASE[id] = [i === 0 ? SC.live[0] : (T[lineKeys[i - 1]][1] + T[id][0]) / 2, i === lineKeys.length - 1 ? SC.live[1] : (T[id][1] + T[lineKeys[i + 1]][0]) / 2]; });
const LB = LIDS.map((k) => { const [a, b] = LBASE[baseId(k)]; const f = k.includes('@') ? parseFloat(k.split('@')[1]) : 0; return [a + (b - a) * f, b]; });
const BJ = JSON.parse(fs.readFileSync(D + '../batch-sim-fresh.json', 'utf8'));
const BATCH = JSON.stringify({ n: BJ.transactions, slot: BJ.finalizedSlot, ran: BJ.ranAt, rows: BJ.txs.map((t) => ({ l: t.label, k: t.kind })) });
const L7 = [(T.pm ? 0 : 0)];
const XB = [(T.l6[1] + T.l7[0]) / 2, (T.l7[1] + T.l8[0]) / 2];
const BB = [(T.l7[1] + T.l8[0]) / 2 + ((SC.live[1] - (T.l7[1] + T.l8[0]) / 2) / 2), SC.live[1]];
const hasAudio = fs.existsSync(D + 'assets/mix.wav');
const hasLive = fs.existsSync(D + 'assets/live3.mp4');
const scenes = ['p', 's', 'h', 'a', 'c'].filter((k) => SC[k]);
const sceneDivs = scenes.map((k) => `<div id="sc-${k}" class="clip scene" data-start="${SC[k][0].toFixed(3)}" data-duration="${(SC[k][1] - SC[k][0]).toFixed(3)}" data-track-index="2"></div>`).join('\n');
const capDivs = caps.map((c, i) => `<div id="cap${i}" class="clip cap" data-start="${c.start.toFixed(3)}" data-duration="${(c.end - c.start).toFixed(3)}" data-track-index="3"><span>${c.text.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span></div>`).join('\n');
const live = hasLive ? `<video id="live" src="assets/live3.mp4" data-start="${SC.live[0].toFixed(3)}" data-duration="${(SC.live[1] - SC.live[0]).toFixed(3)}" data-track-index="1" muted playsinline></video>` : '';
const audio = hasAudio ? `<audio id="mix" src="assets/mix.wav" data-start="0" data-duration="${total.toFixed(3)}" data-track-index="10" data-volume="1"></audio>` : '';
const tagDiv = hasLive ? `<div id="livetag" class="clip tagc" data-start="${(SC.live[0] + 0.5).toFixed(3)}" data-duration="3.4" data-track-index="4"><span>Live app \u00b7 real wallet \u00b7 writeoff-rho.vercel.app</span></div>` : '';
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1920, height=1080">
<title>Writeoff launch film v3</title>
<script src="gsap.min.js"></script>
<style>
${fontsCss}
html,body{margin:0;background:#0b0d10}
#root{position:relative;width:1920px;height:1080px;overflow:hidden;background:#0b0d10;font-family:'IBM Plex Sans',sans-serif;color:#e9edf2}
.scene{position:absolute;left:0;top:0;width:1920px;height:1080px;background:#0b0d10;overflow:hidden}
#live{position:absolute;left:0;top:0;width:1920px;height:1080px;object-fit:cover}
.cap{position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none}
.tagc{position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none}.tagc span{position:absolute;right:48px;bottom:150px;font:500 26px 'IBM Plex Sans',sans-serif;color:#0b0d10;background:#3ecf8e;padding:8px 20px;border-radius:999px}
.cap span{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);max-width:1560px;text-align:center;font:600 40px/1.25 'IBM Plex Sans',sans-serif;color:#e9edf2;background:rgba(11,13,16,.86);border:1px solid #2f3640;padding:10px 26px 12px;border-radius:14px;white-space:nowrap}
</style></head><body>
<div id="root" data-composition-id="main" data-width="1920" data-height="1080" data-duration="${total.toFixed(3)}">
${live}
${sceneDivs}
<div id="sc-x" class="clip scene" data-start="${XB[0].toFixed(3)}" data-duration="${(XB[1] - XB[0]).toFixed(3)}" data-track-index="6"></div>
<div id="sc-b" class="clip scene" data-start="${BB[0].toFixed(3)}" data-duration="${(BB[1] - BB[0]).toFixed(3)}" data-track-index="7"></div>
${capDivs}
${tagDiv}
${audio}
</div>
<script>
const ENDPOINTS_JSON=${JSON.stringify(JSON.stringify(JSON.parse(fs.readFileSync(D + 'endpoints.json', 'utf8'))))}; const BATCH_JSON=${JSON.stringify(JSON.stringify(JSON.parse(BATCH)))}; const SCX=${JSON.stringify(XB)}; const BB=${JSON.stringify(BB)}; const T=${JSON.stringify(T)}; const SC=${JSON.stringify(SC)}; const TOTAL=${total.toFixed(3)}; const LINES=${JSON.stringify(LINES)}; const SC_FIRST={p:true};
${src('engine.js')}
${scenes.map((k) => src(k + '.js')).join('\n')}
${src('x.js')}
${src('b.js')}
const LIVE=document.getElementById('live'); const ZOOM=${JSON.stringify(ZOOM)}; const LB=${JSON.stringify(LB)}; const LIDS=${JSON.stringify(LIDS)};
function zoomState(t){ let cur=ZOOM[LIDS[0]]; let s=cur[0],tx=-cur[1]*cur[0],ty=-cur[2]*cur[0]; for(let i=1;i<LIDS.length;i++){ const z=ZOOM[LIDS[i]]; const k=eio(seg(t,LB[i][0]-0.25,LB[i][0]+0.55)); const ns=z[0], ntx=-z[1]*z[0], nty=-z[2]*z[0]; s=lerp(s,ns,k); tx=lerp(tx,ntx,k); ty=lerp(ty,nty,k);} return [s,tx,ty]; }
function draw(t){
  ${scenes.map((k) => `if(t>=SC.${k}[0]-0.05&&t<=SC.${k}[1]+0.05&&window.draw_${k})window.draw_${k}(t);`).join('\n  ')}
  if(t>=SCX[0]-0.05&&t<=SCX[1]+0.05&&window.draw_x)window.draw_x(t);
  if(t>=BB[0]-0.05&&t<=BB[1]+0.05&&window.draw_b)window.draw_b(t);
  if(LIVE){ seamStyle(LIVE,t,SC.live[0],SC.live[1],false,false); const z=zoomState(t); LIVE.style.transformOrigin='0 0'; LIVE.style.transform=LIVE.style.transform+' matrix('+z[0].toFixed(4)+',0,0,'+z[0].toFixed(4)+','+z[1].toFixed(2)+','+z[2].toFixed(2)+')'; }
}
window.__timelines=window.__timelines||{};
const tl=gsap.timeline({paused:true});
const proxy={t:0};
tl.to(proxy,{t:TOTAL,duration:TOTAL,ease:'none',onUpdate(){draw(proxy.t)}},0);
draw(0);
window.__timelines['main']=tl;
</script></body></html>`;
fs.writeFileSync(D + 'index.html', html);
console.log('built', scenes.join(','), 'live=' + hasLive, 'audio=' + hasAudio, 'total', total.toFixed(2));
