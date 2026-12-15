
(function(){
const S=document.getElementById('sc-c'); const [S0,S1]=SC.c;
const mono="font-family:'IBM Plex Mono',monospace;";
const PH=[0,1,2,3].map(()=>mk('<div style="position:absolute;inset:0"></div>',S));
const txt=(p,x,y,html,css)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;'+(css||'')+'">'+html+'</div>',p);
const mark=(sz)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24"><rect width="24" height="24" rx="7" fill="#181c22"/><path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="#e9edf2" stroke-width="2.2" stroke-linecap="round"/></svg>';
// ===== PH1 : three samples of dots
const R=rng(11);
const samples=[{n:23,ok:20,w:14,t:'07:57 UTC'},{n:38,ok:36,w:18,t:'08:52 UTC'},{n:17,ok:16,w:10,t:'08:59 UTC'}];
const title=txt(PH[0],96,70,'Do losing bags still have a buyer?','font:600 56px IBM Plex Sans;color:#e9edf2');
const cols=samples.map((s,i)=>{
  const x=96+i*600;
  const head=txt(PH[0],x,170,'SAMPLE '+(i+1)+' <span style="color:#7b8492">\u00b7 100 wallets \u00b7 '+s.t+'</span>','font:500 24px IBM Plex Sans;letter-spacing:.08em;color:#8a93a0');
  const dots=[]; const perRow=8; const order=[...Array(s.n).keys()].sort(()=>R()-.5); const bad=new Set(order.slice(0,s.n-s.ok));
  for(let j=0;j<s.n;j++){const c=j%perRow,r=Math.floor(j/perRow); const d=mk('<div style="position:absolute;left:'+(x+c*66)+'px;top:'+(230+r*66)+'px;width:48px;height:48px;border-radius:50%;background:#ff5c61;opacity:0"></div>',PH[0]); dots.push({d,good:!bad.has(j),ord:R()});}
  const lab=txt(PH[0],x,230+Math.ceil(s.n/perRow)*66+14,s.n+' losing bags','font:500 28px IBM Plex Mono;color:#8a93a0;opacity:0');
  const res=txt(PH[0],x,230+Math.ceil(s.n/perRow)*66+54,s.ok+' with a buyer','font:600 34px IBM Plex Sans;color:#3ecf8e;opacity:0');
  return {head,dots,lab,res};});
const big=txt(PH[0],96,760,'<span id="c-big" style="'+mono+'font-size:200px;font-weight:500;letter-spacing:-.05em;color:#3ecf8e">0</span><span style="'+mono+'font-size:96px;color:#e9edf2"> of 78</span>','white-space:nowrap;opacity:0');
const bigSub=txt(PH[0],1120,800,'losing bags still had a buyer on Jupiter<br><span style="color:#8a93a0">92% across the three samples</span>','font:500 40px/1.35 IBM Plex Sans;color:#e9edf2;opacity:0');
const bigEl=big.querySelector('#c-big');
// ===== PH2 : bars
txt(PH[1],96,70,'Real exit price vs listed price','font:600 56px IBM Plex Sans;color:#e9edf2');
txt(PH[1],96,160,'Latest sample, 17 losing bags','font:500 30px IBM Plex Sans;color:#8a93a0');
const BX=96,BW=1500;
const b1l=txt(PH[1],BX,280,'Loss if priced at the CoinGecko listed value','font:500 32px IBM Plex Sans;color:#8a93a0');
const b1=mk('<div style="position:absolute;left:'+BX+'px;top:334px;height:90px;width:0;border-radius:12px;background:#8a93a0"></div>',PH[1]);
const b1v=txt(PH[1],BX,334,'$95.30',mono+'font-size:60px;font-weight:500;color:#0b0d10;line-height:90px;padding-left:24px;opacity:0');
const b2l=txt(PH[1],BX,500,'Loss at the real Jupiter exit','font:500 32px IBM Plex Sans;color:#e9edf2');
const b2=mk('<div style="position:absolute;left:'+BX+'px;top:554px;height:90px;width:0;border-radius:12px;background:#ff5c61"></div>',PH[1]);
const b2v=txt(PH[1],BX,554,'$320.20',mono+'font-size:60px;font-weight:500;color:#0b0d10;line-height:90px;padding-left:24px;opacity:0');
const extra=txt(PH[1],BX,730,'<span style="'+mono+'font-size:120px;font-weight:500;color:#3ecf8e;letter-spacing:-.04em">+$224.90</span><span style="font:500 40px IBM Plex Sans;color:#e9edf2;margin-left:28px">more loss to book</span>','opacity:0;white-space:nowrap');
// ===== PH3 : github
txt(PH[2],96,70,'Open source','font:600 56px IBM Plex Sans;color:#e9edf2');
const gh=mk('<div style="position:absolute;left:96px;top:210px;width:1000px;height:620px;border-radius:20px;background:#12151a;border:2px solid #232830"></div>',PH[2]);
txt(gh,40,36,'github.com/kamalbuilds/writeoff','font:600 46px IBM Plex Sans;color:#e9edf2');
txt(gh,40,110,'10 tests check the work against independent reads','font:400 28px IBM Plex Sans;color:#8a93a0');
const tests=['pure formula: bookable loss = cost basis minus exit','bot wallet is gated, retail wallet is priced','every row matches independent CoinGecko, RPC and Jupiter reads','scan balances and reserve join match independent reads','app route matches an independent read of the same wallet','windows never exceed 30 days and cover 1 Jan to now'];
const trs=tests.map((s,i)=>txt(gh,40,184+i*66,'<span style="color:#5aa0ff;margin-right:16px">\u25b8</span>'+s,mono+'font-size:25px;color:#e9edf2;opacity:0'));
const term=mk('<div style="position:absolute;left:1180px;top:210px;width:644px;height:300px;border-radius:20px;background:#0f1216;border:2px solid #232830"></div>',PH[2]);
txt(term,32,32,'$ pnpm install<br>$ cp .env.example .env<br>$ pnpm dev',mono+'font-size:30px;line-height:1.7;color:#e9edf2');
txt(PH[2],1180,550,'One command setup, then the same app runs on your machine.','font:500 34px/1.35 IBM Plex Sans;color:#8a93a0;width:640px');
// ===== PH4 : end card
const wm=txt(PH[3],0,200,'Writeoff','width:1920px;text-align:center;font:600 230px IBM Plex Sans;letter-spacing:-.05em;color:#e9edf2');
const mk4=txt(PH[3],904,60,mark(112),'');
const tag=['Sell the bags.','Book the loss.','Close the accounts.','One approval.'].map((s,i)=>txt(PH[3],0,520+i*74,s,'width:1920px;text-align:center;font:'+(i==3?'600':'500')+' 56px IBM Plex Sans;color:'+(i==3?'#ff5c61':'#e9edf2')+';opacity:0'));
const url=txt(PH[3],0,860,'writeoff-rho.vercel.app<span style="color:#7b8492;margin:0 28px">\u00b7</span>github.com/kamalbuilds/writeoff','width:1920px;text-align:center;font:500 38px IBM Plex Sans;color:#e9edf2;opacity:0');
const att=txt(PH[3],0,930,'Data by CoinGecko \u00b7 Exits quoted by Jupiter \u00b7 Settled on Solana','width:1920px;text-align:center;font:500 26px IBM Plex Sans;letter-spacing:.08em;color:#8a93a0;opacity:0');
window.draw_c=function(t){
  const b12=(T.c2[1]+T.c3[0])/2, b23=(T.c3[1]+T.c4[0])/2, b34=(T.c4[1]+T.c5[0])/2;
  const win=[[S0,b12],[b12,b23],[b23,b34],[b34,S1]];
  PH.forEach((p,i)=>{const [a,b]=win[i]; const on=t>=a-0.001&&t<=b+0.001; p.style.display=on?'block':'none'; if(on) seamStyle(p,t,a,b,false,i===3);});
  // PH1
  const c1=T.c1, c2=T.c2;
  title.style.opacity=eo4(seg(t,S0+0.1,S0+0.6));
  const all=[]; cols.forEach((c,i)=>{c.head.style.opacity=eo3(seg(t,S0+0.3+i*0.15,S0+0.8+i*0.15)); c.dots.forEach(d=>all.push(d));});
  cols.forEach((c,i)=>{const sT=lerp(c1[0]+0.2,c1[1]-0.1,i/3); c.dots.forEach(d=>{const s0=sT+d.ord*(c1[1]-c1[0])/3.2; const k=eo3(seg(t,s0,s0+0.25)); d.d.style.opacity=k; d.d.style.transform='scale('+lerp(0.2,1,k)+')';});
    c.lab.style.opacity=eo3(seg(t,sT+ (c1[1]-c1[0])/3,sT+(c1[1]-c1[0])/3+0.4));
    const rk=at('c2','Of seventy')+0.0; const r0=c2[0]+0.2+i*0.35; c.res.style.opacity=eo3(seg(t,r0,r0+0.4));
    c.dots.forEach(d=>{const k=eo3(seg(t,r0,r0+0.5)); if(d.good){ d.d.style.background=k>0?'rgb('+Math.round(lerp(255,62,k))+','+Math.round(lerp(92,207,k))+','+Math.round(lerp(97,142,k))+')':'#ff5c61'; } else { d.d.style.background=k>0?'rgb('+Math.round(lerp(255,70,k))+','+Math.round(lerp(92,76,k))+','+Math.round(lerp(97,84,k))+')':'#ff5c61'; }});});
  const bk=eo3(seg(t,c2[0]+0.9,c2[0]+1.5)); big.style.opacity=bk; bigSub.style.opacity=eo3(seg(t,c2[0]+1.8,c2[0]+2.4));
  bigEl.textContent=Math.round(72*eo3(seg(t,c2[0]+1.0,c2[0]+2.0)));
  // PH2
  const c3=T.c3; const k1=eio(seg(t,c3[0]+0.4,c3[0]+1.4)); b1.style.width=(BW*95.30/320.20*k1).toFixed(1)+'px'; b1v.style.opacity=k1>0.5?1:0; b1l.style.opacity=eo3(seg(t,c3[0]+0.2,c3[0]+0.6));
  const k2=eio(seg(t,c3[0]+1.5,c3[0]+2.7)); b2.style.width=(BW*k2).toFixed(1)+'px'; b2v.style.opacity=k2>0.5?1:0; b2l.style.opacity=eo3(seg(t,c3[0]+1.3,c3[0]+1.7));
  extra.style.opacity=eo3(seg(t,c3[0]+2.7,c3[0]+3.3)); extra.style.transform='translate3d(0,'+((1-eo3(seg(t,c3[0]+2.7,c3[0]+3.3)))*30)+'px,0)';
  // PH3
  const c4=T.c4; gh.style.opacity=eo4(seg(t,b23+0.2,b23+0.8)); term.style.opacity=eo3(seg(t,b23+0.5,b23+1.1));
  trs.forEach((r,i)=>{const s0=lerp(c4[0]+0.3,c4[1]-0.3,i/6); r.style.opacity=eo3(seg(t,s0,s0+0.35)); r.style.transform='translate3d('+((1-eo3(seg(t,s0,s0+0.35)))*40)+'px,0,0)';});
  // PH4
  const c5=T.c5; const w=eo4(seg(t,b34+0.1,b34+0.7)); wm.style.opacity=w; wm.style.transform='translate3d(0,'+((1-w)*40)+'px,0)'; mk4.style.opacity=w;
  tag.forEach((n,i)=>{const s0=c5[0]+0.4+i*0.5; const k=eo4(seg(t,s0,s0+0.4)); n.style.opacity=k; n.style.transform='translate3d(0,'+((1-k)*30)+'px,0)';});
  url.style.opacity=eo3(seg(t,c5[0]+2.6,c5[0]+3.2)); att.style.opacity=eo3(seg(t,c5[0]+3.0,c5[0]+3.6));
};
})();
