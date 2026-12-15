
(function(){
const ENDPOINTS=JSON.parse(ENDPOINTS_JSON);
const S=document.getElementById('sc-h'); const [S0,S1]=SC.h;
const wrap=mk('<div style="position:absolute;inset:0"></div>',S);
const world=mk('<div style="position:absolute;left:0;top:0;width:'+(1920*6)+'px;height:1080px"></div>',wrap);
const X=i=>1920*i;
const box=(x,y,w,h,extra)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;border-radius:20px;background:#12151a;border:2px solid #232830;'+(extra||'')+'"></div>',world);
const txt=(p,x,y,html,css)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;'+(css||'')+'">'+html+'</div>',p);
const mono="font-family:'IBM Plex Mono',monospace;";
// ---- stepper (fixed)
const steps=['Read','Check','Price','Book','Explain','Approve'];
const stepper=mk('<div style="position:absolute;left:96px;top:60px;display:flex;gap:14px"></div>',wrap);
const stepEls=steps.map((s,i)=>mk('<div style="display:flex;align-items:center;gap:12px;padding:10px 22px;border-radius:999px;border:2px solid #2f3640;font:500 26px IBM Plex Sans;color:#7b8492"><span style="'+mono+'font-size:22px">0'+(i+1)+'</span>'+s+'</div>',stepper));
// ---- stage 0 : read
const A0=X(0);
const addr=box(A0+90,440,680,150);
txt(addr,36,26,'WALLET ADDRESS','font:500 22px IBM Plex Sans;letter-spacing:.1em;color:#8a93a0');
const addrTxt=txt(addr,36,70,'',mono+'font-size:23px;color:#e9edf2;white-space:nowrap');
const FULL='57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d';
txt(world,A0+860,176,'<span style="background:#3ecf8e;color:#0b0d10;border-radius:8px;padding:4px 12px;font:600 24px IBM Plex Sans;margin-right:14px">CG</span>CoinGecko wallet data','font:500 32px IBM Plex Sans;color:#e9edf2');
const feeds=[['What it holds','/onchain/wallets/{address}/balances','OTC  119,802'],['What it paid for each token','/onchain/wallets/{address}/pnl','OTC  bought at $496.54'],['Every trade it made','/onchain/networks/solana/wallets/{address}/trades',NUM.sells+' sells counted']].map((f,i)=>{
  const c=box(A0+860,240+i*200,900,160); txt(c,34,24,f[0],'font:600 38px IBM Plex Sans;color:#e9edf2'); txt(c,34,80,f[1],mono+'font-size:23px;color:#7b8492'); const r=txt(c,34,112,f[2],mono+'font-size:30px;color:#3ecf8e;opacity:0;font-weight:500'); return {c,r};});
const svgNS='http://www.w3.org/2000/svg';
const mkpath=(d,color,w)=>{const s=document.createElementNS(svgNS,'svg'); s.setAttribute('width',1920*6); s.setAttribute('height',1080); s.style.cssText='position:absolute;left:0;top:0;overflow:visible;pointer-events:none'; const p=document.createElementNS(svgNS,'path'); p.setAttribute('d',d); p.setAttribute('fill','none'); p.setAttribute('stroke',color); p.setAttribute('stroke-width',w||4); p.setAttribute('stroke-linecap','round'); s.appendChild(p); world.appendChild(s); const dot=document.createElementNS(svgNS,'circle'); dot.setAttribute('r',10); dot.setAttribute('fill','#e9edf2'); s.appendChild(dot); const L=p.getTotalLength(); p.style.strokeDasharray=L+' '+L; return {p,dot,L};};
const links0=feeds.map((f,i)=>mkpath('M'+(A0+750)+' 515 C'+(A0+810)+' 515 '+(A0+800)+' '+(320+i*200)+' '+(A0+860)+' '+(320+i*200),'#2f3640',4));
// ---- stage 1 : check
const A1=X(1);
txt(world,A1+120,200,'Two independent readers','font:600 56px IBM Plex Sans;color:#e9edf2');
const cg=box(A1+120,340,560,260); txt(cg,34,26,'CoinGecko says','font:500 28px IBM Plex Sans;color:#8a93a0'); txt(cg,34,100,'OTC<br>119,802',mono+'font-size:54px;line-height:1.1;color:#e9edf2');
const sol=box(A1+1160,340,560,260); txt(sol,34,26,'Solana says','font:500 28px IBM Plex Sans;color:#8a93a0'); txt(sol,34,100,'OTC<br>119,802',mono+'font-size:54px;line-height:1.1;color:#e9edf2');
txt(sol,34,214,'token accounts, read from the chain',mono+'font-size:22px;color:#7b8492');
const eq=mk('<div style="position:absolute;left:'+(A1+800)+'px;top:410px;width:260px;height:120px;border-radius:60px;background:#3ecf8e;display:flex;align-items:center;justify-content:center;opacity:0"><svg width="70" height="70" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0b0d10" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>',world);
const eqt=txt(world,A1+700,640,'They match within half a percent. A stale number never becomes a claim.','font:500 34px IBM Plex Sans;color:#e9edf2;text-align:center;width:460px;opacity:0;line-height:1.3');
const l1a=mkpath('M'+(A1+680)+' 470 L'+(A1+800)+' 470','#2f3640',4), l1b=mkpath('M'+(A1+1060)+' 470 L'+(A1+1160)+' 470','#2f3640',4);
// ---- stage 2 : price
const A2=X(2);
txt(world,A2+120,200,'For every losing bag, a live exit quote','font:600 56px IBM Plex Sans;color:#e9edf2');
const bagB=box(A2+120,360,460,220); txt(bagB,34,26,'The bag','font:500 28px IBM Plex Sans;color:#8a93a0'); txt(bagB,34,100,'119,802 OTC',mono+'font-size:46px;color:#e9edf2');
const jup=box(A2+730,330,460,280); txt(jup,34,26,'Jupiter','font:600 44px IBM Plex Sans;color:#e9edf2'); txt(jup,34,90,'an exchange on Solana','font:400 26px IBM Plex Sans;color:#8a93a0'); const jr=txt(jup,34,150,'quote: sell now',mono+'font-size:30px;color:#7b8492');
const outB=box(A2+1340,360,460,220); txt(outB,34,26,'A buyer pays','font:500 28px IBM Plex Sans;color:#8a93a0'); const outV=txt(outB,34,92,'$0.00',mono+'font-size:76px;color:#3ecf8e;font-weight:500;letter-spacing:-.03em');
const l2a=mkpath('M'+(A2+580)+' 470 L'+(A2+730)+' 470','#2f3640',4), l2b=mkpath('M'+(A2+1190)+' 470 L'+(A2+1340)+' 470','#2f3640',4);
// ---- stage 3 : book
const A3=X(3);
txt(world,A3+120,200,'The gap is the loss you can book','font:600 56px IBM Plex Sans;color:#e9edf2');
const eqrow=mk('<div style="position:absolute;left:'+(A3+120)+'px;top:330px;width:1680px;display:flex;align-items:center;gap:48px"></div>',world);
const mkn=(lab,val,col)=>mk('<div style="min-width:420px"><div style="font:500 26px IBM Plex Sans;color:#8a93a0;letter-spacing:.08em;margin-bottom:6px">'+lab+'</div><div style="'+mono+'font-size:104px;font-weight:500;letter-spacing:-.04em;color:'+col+'">'+val+'</div></div>',eqrow);
const nPaid=mkn('YOU PAID','$496.54','#e9edf2'); const op1=mk('<div style="'+mono+'font-size:90px;color:#7b8492">\u2212</div>',eqrow); const nExit=mkn('BUYER PAYS',fmt$(NUM.exit),'#e9edf2'); const op2=mk('<div style="'+mono+'font-size:90px;color:#7b8492">=</div>',eqrow); const nLoss=mkn('LOSS',fmt$(NUM.loss),'#ff5c61');
const barT=box(A3+120,640,1680,70,'border-radius:14px;overflow:hidden;background:rgba(255,92,97,.2)'); const barF=mk('<div style="position:absolute;left:0;top:0;height:100%;width:0;background:#e9edf2"></div>',barT);
txt(world,A3+120,740,'The white part is what you get back. The red part is the loss.','font:500 36px IBM Plex Sans;color:#e9edf2');
// ---- stage 4 : approve
const A4=X(5);
txt(world,A4+120,200,'One approval in your wallet','font:600 56px IBM Plex Sans;color:#e9edf2');
const apb=mk('<div style="position:absolute;left:'+(A4+120)+'px;top:360px;width:520px;height:110px;border-radius:22px;background:#e9edf2;color:#0b0d10;display:flex;align-items:center;justify-content:center;font:600 44px IBM Plex Sans">Approve once</div>',world);
const rowsB=box(A4+760,300,1040,520);
const rowT=['Sell OTC, close its account','Sell LMAOI, close its account','Sell TrumpWars, close its account','Sell ANSEM, close its account','\u2026 and every other bag'];
const rws=rowT.map((r,i)=>{const n=mk('<div style="position:absolute;left:34px;right:34px;top:'+(26+i*96)+'px;height:78px;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #232830;font:500 32px IBM Plex Sans;color:#e9edf2"><span>'+r+'</span><span class="st" style="'+mono+'font-size:26px;color:#3ecf8e;opacity:0">sold \u00b7 closed</span></div>',rowsB); return {n,st:n.querySelector('.st')};});
const depo=txt(world,A4+120,560,'<div style="font:500 26px IBM Plex Sans;color:#8a93a0;letter-spacing:.08em">DEPOSITS BACK IN YOUR WALLET</div><div id="h-dep" style="'+mono+'font-size:92px;font-weight:500;color:#3ecf8e;letter-spacing:-.04em">+0.0000 SOL</div>','opacity:0');
const depEl=depo.querySelector('#h-dep');

// ---- stage 4 : explain (endpoint wall)
const A4e=X(4);
const EP=ENDPOINTS.groups; const wallChips=[]; let nEP=0;
txt(world,A4e+96,150,'<span style="background:#3ecf8e;color:#0b0d10;border-radius:8px;padding:4px 12px;font:600 24px IBM Plex Sans;margin-right:14px">CG</span>Every CoinGecko endpoint the app calls','font:600 46px IBM Plex Sans;color:#e9edf2');
const panelPos=[[A4e+960,230,864],[A4e+960,490,864],[A4e+96,230,840],[A4e+960,690,864]];
const order=[2,0,1,3];
EP.forEach((g,gi)=>{ const pp=panelPos[gi==2?2:(gi==0?0:(gi==1?1:3))]; const h=70+g.items.length*52+16;
  const pn=box(pp[0],pp[1],pp[2],h,'background:#0f1216'); txt(pn,26,18,g.name,'font:500 22px IBM Plex Sans;letter-spacing:.12em;color:#8a93a0');
  g.items.forEach((it,i)=>{ const c=txt(pn,18,62+i*52,it.p,mono+'font-size:24px;color:#e9edf2;background:#181c22;border:2px solid #2f3640;border-radius:10px;padding:7px 14px;white-space:nowrap;opacity:.3;box-sizing:border-box;width:'+(pp[2]-36)+'px'); wallChips.push({c,k:it.k,g:gi,i}); nEP++; }); });
const epCount=txt(world,A4e+96,230+70+7*52+16+40,'<div id="h-epn" style="'+mono+'font-size:130px;font-weight:500;color:#3ecf8e;letter-spacing:-.04em">0</div><div style="font:500 30px IBM Plex Sans;color:#8a93a0;margin-top:-6px">CoinGecko endpoints, one scan and one post-mortem</div>','opacity:0');
const epnEl=epCount.querySelector('#h-epn');
// pan keyframes
const lineIds=['h1','h2','h3','h4','hx','h5'];
const camAt=i=>1920*i;
function cam(t){ let c=0; for(let i=1;i<6;i++){ const s=T[lineIds[i]][0]-0.55; const k=eio(seg(t,s,s+0.85)); c=lerp(c,camAt(i),k);} return c; }
function stage(t){ let k=0; for(let i=1;i<6;i++) if(t>=T[lineIds[i]][0]-0.2) k=i; return k; }
window.draw_h=function(t){
  seamStyle(wrap,t,S0,S1,false,false);
  const c=cam(t); world.style.transform='translate3d('+(-c).toFixed(2)+'px,0,0)';
  const sk=stage(t); stepEls.forEach((e,i)=>{const on=i===sk; e.style.color=on?'#0b0d10':(i<sk?'#e9edf2':'#7b8492'); e.style.background=on?'#e9edf2':'transparent'; e.style.borderColor=on?'#e9edf2':(i<sk?'#8a93a0':'#2f3640');});
  // stage0
  const h1=T.h1; const ty=Math.floor(FULL.length*eo3(seg(t,S0+0.5,S0+1.8))); addrTxt.textContent=FULL.slice(0,ty);
  addr.style.opacity=eo3(seg(t,S0+0.2,S0+0.7));
  const t0=at('h1','CoinGecko,');
  links0.forEach((l,i)=>{const k=eio(seg(t,t0-0.2+i*0.12,t0+0.7+i*0.12)); l.p.style.strokeDashoffset=(l.L*(1-k)); l.p.setAttribute('stroke',k>0.99?'#5aa0ff':'#2f3640'); const pk=seg(t,t0+0.7+i*0.12,t0+1.6+i*0.12); const pt=l.p.getPointAtLength(l.L*clamp(eio(pk),0,1)); l.dot.setAttribute('cx',pt.x); l.dot.setAttribute('cy',pt.y); l.dot.setAttribute('opacity',(pk>0&&pk<1)?1:0);
    const fk=eo3(seg(t,t0+1.5+i*0.12,t0+2.0+i*0.12)); feeds[i].c.style.opacity=eo3(seg(t,t0-0.2+i*0.12,t0+0.4+i*0.12)); feeds[i].c.style.transform='translate3d('+((1-eo3(seg(t,t0-0.2+i*0.12,t0+0.4+i*0.12)))*60)+'px,0,0)'; feeds[i].r.style.opacity=fk; });
  // stage1
  const h2=T.h2; const a=eo4(seg(t,h2[0]-0.1,h2[0]+0.5)); cg.style.opacity=a; sol.style.opacity=eo3(seg(t,h2[0]+0.2,h2[0]+0.8));
  cg.style.transform='translate3d(0,'+((1-a)*40)+'px,0)'; sol.style.transform='translate3d(0,'+((1-eo3(seg(t,h2[0]+0.2,h2[0]+0.8)))*40)+'px,0)';
  [l1a,l1b].forEach((l,i)=>{const k=eio(seg(t,h2[0]+0.9+i*0.2,h2[0]+1.6+i*0.2)); l.p.style.strokeDashoffset=l.L*(1-k); l.dot.setAttribute('opacity',0);});
  const ek=eoback(seg(t,at('h2','double-checks')+0.6,at('h2','double-checks')+1.2)); eq.style.opacity=seg(t,at('h2','double-checks')+0.6,at('h2','double-checks')+0.9); eq.style.transform='scale('+ek+')';
  eqt.style.opacity=eo3(seg(t,at('h2','so a stale')-0.1,at('h2','so a stale')+0.5));
  // stage2
  const h3=T.h3; const b2=eo4(seg(t,h3[0]-0.1,h3[0]+0.5)); bagB.style.opacity=b2; jup.style.opacity=eo3(seg(t,h3[0]+0.3,h3[0]+0.9)); outB.style.opacity=eo3(seg(t,h3[0]+1.2,h3[0]+1.8));
  [bagB,jup,outB].forEach(n=>n.style.transform='translate3d(0,'+((1-eo3(parseFloat(n.style.opacity)||0))*40)+'px,0)');
  [l2a,l2b].forEach((l,i)=>{const k=eio(seg(t,h3[0]+0.8+i*0.5,h3[0]+1.4+i*0.5)); l.p.style.strokeDashoffset=l.L*(1-k); const pk=seg(t,h3[0]+1.2+i*0.5,h3[0]+1.9+i*0.5); const pt=l.p.getPointAtLength(l.L*eio(pk)); l.dot.setAttribute('cx',pt.x); l.dot.setAttribute('cy',pt.y); l.dot.setAttribute('opacity',(pk>0&&pk<1)?1:0);});
  const q=eo3(seg(t,h3[0]+1.6,h3[0]+2.6)); outV.textContent=q>0.02?fmt$(NUM.exit):'$\u2014'; outV.style.transform='scale('+(1+0.08*Math.sin(Math.PI*clamp((q-0.0)*1.0,0,1)))+')'; outV.style.transformOrigin='left center'; jr.textContent=q>0?'quote: sell now':'asking\u2026'; jr.style.color=q>0.99?'#e9edf2':'#7b8492';
  // stage3
  const h4=T.h4; const n1=eo4(seg(t,h4[0]-0.1,h4[0]+0.5)); nPaid.style.opacity=n1; op1.style.opacity=eo3(seg(t,h4[0]+0.4,h4[0]+0.8)); nExit.style.opacity=eo3(seg(t,h4[0]+0.6,h4[0]+1.1)); op2.style.opacity=eo3(seg(t,h4[0]+1.4,h4[0]+1.8)); nLoss.style.opacity=eo3(seg(t,h4[0]+1.6,h4[0]+2.1));
  nLoss.style.transform='scale('+lerp(1.12,1,eo3(seg(t,h4[0]+1.6,h4[0]+2.3)))+')'; nLoss.style.transformOrigin='left center';
  barF.style.width=(NUM.exit/NUM.paid*100*eio(seg(t,h4[0]+1.0,h4[0]+2.2))).toFixed(2)+'%'; barT.style.opacity=eo3(seg(t,h4[0]+0.2,h4[0]+0.7));
  // explain
  const hx=T.hx; epCount.style.opacity=eo3(seg(t,hx[0]+0.2,hx[0]+0.8)); let lit=0;
  wallChips.forEach((w,j)=>{ let s0; if(w.k) s0=at('hx',w.k)+0.15*w.i+(w.g===3?0.9+0.12*w.i:0); else s0=hx[0]+0.1+0.15*(w.g*3+w.i); const k=eo3(seg(t,s0,s0+0.35)); w.c.style.opacity=0.3+0.7*k; w.c.style.transform='translate3d(0,'+((1-k)*14)+'px,0)'; w.c.style.borderColor=k>0.9?(w.k?'#3ecf8e':'#5aa0ff'):'#2f3640'; if(k>0.5)lit++; });
  epnEl.textContent=lit;
  // stage4
  const h5=T.h5; apb.style.opacity=eo4(seg(t,h5[0]-0.1,h5[0]+0.5)); const pr=seg(t,h5[0]+0.9,h5[0]+1.1)*(1-seg(t,h5[0]+1.1,h5[0]+1.4)); apb.style.transform='scale('+(1-0.05*pr)+')';
  rowsB.style.opacity=eo3(seg(t,h5[0]+0.1,h5[0]+0.7));
  rws.forEach((r,i)=>{const k=eo3(seg(t,h5[0]+1.2+i*0.35,h5[0]+1.6+i*0.35)); r.st.style.opacity=k; });
  const dk=seg(t,h5[0]+1.4,h5[1]); depo.style.opacity=eo3(seg(t,h5[0]+1.4,h5[0]+1.9)); depEl.textContent='+'+(NUM.sol*eo3(dk)).toFixed(4)+' SOL';
};
})();
