
(function(){
const S=document.getElementById('sc-p'); const [S0,S1]=SC.p;
const mark=(sz)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24"><rect width="24" height="24" rx="7" fill="#181c22"/><path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="#e9edf2" stroke-width="2.2" stroke-linecap="round"/></svg>';
let GID=0;
const coinSvg=(sz,label,hue)=>{const g='cg'+(GID++);return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 200 200"><defs><radialGradient id="'+g+'" cx="32%" cy="28%" r="80%"><stop offset="0" stop-color="hsl('+hue+',85%,78%)"/><stop offset=".45" stop-color="hsl('+hue+',70%,52%)"/><stop offset="1" stop-color="hsl('+hue+',65%,30%)"/></radialGradient></defs><circle cx="100" cy="100" r="96" fill="url(#'+g+')"/><circle cx="100" cy="100" r="96" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="3"/><circle cx="100" cy="100" r="76" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4"/>'+(label?'<text x="100" y="118" text-anchor="middle" font-family="IBM Plex Mono" font-weight="500" font-size="54" fill="rgba(20,12,0,.78)">'+label+'</text>':'<path d="M70 120 l22 -26 l16 16 l22 -30" fill="none" stroke="rgba(20,12,0,.6)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>')+'</svg>';};
const PH=[0,1,2].map(i=>mk('<div style="position:absolute;inset:0"></div>',S));
const [ph1,ph2,ph3]=PH;
// chip in phases 1 and 3
const chipHtml='<div style="position:absolute;left:96px;top:70px;display:flex;align-items:center;gap:18px"><div style="width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#7fe0a5,#1f7a4a)"></div><div><div style="font:500 28px IBM Plex Mono;color:#e9edf2">57CLUh\u2026wev1d</div><div style="font:400 21px IBM Plex Sans;color:#8a93a0;margin-top:2px">a real Solana wallet, read from the chain</div></div></div>';
mk(chipHtml,ph1); mk(chipHtml,ph3);
// ---------- PH1 crash
const floorY=880;
mk('<div style="position:absolute;left:96px;top:'+floorY+'px;width:1728px;height:2px;background:#2f3640"></div>',ph1);
const shadow=mk('<div style="position:absolute;left:360px;top:'+(floorY-14)+'px;width:320px;height:28px;border-radius:50%;background:rgba(0,0,0,.6);filter:blur(10px)"></div>',ph1);
const coin=mk('<div style="position:absolute;left:380px;top:0;width:280px;height:280px">'+coinSvg(280,'OTC',42)+'</div>',ph1);
const bag=mk('<div style="position:absolute;left:560px;top:0;font:600 50px IBM Plex Sans;letter-spacing:.14em;color:#0b0d10;background:#e9edf2;padding:10px 26px 12px;border-radius:8px;transform-origin:left center">BAG</div>',ph1);
const card=mk('<div style="position:absolute;left:1010px;top:260px;width:800px;height:560px;border-radius:20px;background:#12151a;border:2px solid #232830"></div>',ph1);
const lbl=(txt,x,y,c)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;font:500 24px IBM Plex Sans;letter-spacing:.08em;color:'+(c||'#8a93a0')+'">'+txt+'</div>',card);
lbl('OTC \u00b7 119,802 TOKENS',40,36);
const paidLbl=lbl('PAID',40,100);
const paidVal=mk('<div style="position:absolute;left:40px;top:128px;font:500 84px IBM Plex Mono;color:#e9edf2;letter-spacing:-.02em">$496.54</div>',card);
const worthLbl=lbl('A BUYER PAYS TODAY',430,100);
const worthVal=mk('<div style="position:absolute;left:430px;top:128px;font:500 84px IBM Plex Mono;color:#e9edf2;letter-spacing:-.02em">$496.54</div>',card);
const track=mk('<div style="position:absolute;left:40px;top:290px;width:720px;height:46px;border-radius:10px;background:rgba(255,92,97,.18);overflow:hidden;border:2px solid #2f3640"></div>',card);
const fill=mk('<div style="position:absolute;left:0;top:0;height:100%;width:100%;background:#e9edf2"></div>',track);
const lossBig=mk('<div style="position:absolute;left:40px;top:360px;font:600 96px IBM Plex Mono;color:#ff5c61;letter-spacing:-.03em;white-space:nowrap">\u2212'+fmt$(NUM.loss)+'</div>',card);
const lossSub=lbl('LOSS A TAX YEAR CAN COUNT',44,478,'#ff5c61');
// ---------- PH2 brand
mk('<div style="position:absolute;left:0;top:0;width:1920px;height:1080px;background:radial-gradient(ellipse at 50% 38%,#151a21 0,#0b0d10 62%)"></div>',ph2);
const wm=mk('<div style="position:absolute;left:0;width:1920px;top:250px;text-align:center;font:600 210px IBM Plex Sans;letter-spacing:-.045em;color:#e9edf2">Writeoff</div>',ph2);
const mk2=mk('<div style="position:absolute;left:904px;top:170px;width:112px;height:112px">'+mark(112)+'</div>',ph2);
mk2.style.top='140px';
const chips=['Sells the bag','Books the loss','Refunds the deposit'].map((s,i)=>mk('<div style="position:absolute;left:'+(300+i*440)+'px;top:640px;width:400px;height:96px;border-radius:48px;border:2px solid #2f3640;background:#12151a;display:flex;align-items:center;justify-content:center;font:500 34px IBM Plex Sans;color:#e9edf2"><span style="color:#8a93a0;font:500 26px IBM Plex Mono;margin-right:16px">0'+(i+1)+'</span>'+s+'</div>',ph2));
const btn=mk('<div style="position:absolute;left:660px;top:820px;width:600px;height:110px;border-radius:20px;background:#e9edf2;color:#0b0d10;display:flex;align-items:center;justify-content:center;font:600 44px IBM Plex Sans;transform-origin:center">One approval</div>',ph2);
// ---------- PH3 grid + calendar + locks
const R3=rng(7);
const gx0=110,gy0=290,cell=140;
const bags=[]; for(let i=0;i<NUM.bags;i++){const c=i%7,r=Math.floor(i/7);const hue=Math.floor(R3()*300+20);
  const n=mk('<div style="position:absolute;left:'+(gx0+c*cell)+'px;top:'+(gy0+r*cell)+'px;width:110px;height:110px"></div>',ph3);
  n.innerHTML='<div class="cn" style="position:absolute;inset:0">'+coinSvg(110,'',hue)+'</div><div class="dn" style="position:absolute;right:-6px;bottom:-6px;width:42px;height:42px;border-radius:50%;background:#ff5c61;display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 5v13M6 13l6 6 6-6" stroke="#0b0d10" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="lk" style="position:absolute;left:-10px;top:-12px;width:46px;height:46px;border-radius:12px;background:#f5a524;display:flex;align-items:center;justify-content:center;opacity:0"><svg width="26" height="26" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="#0b0d10"/><path d="M8 11V8a4 4 0 018 0v3" stroke="#0b0d10" stroke-width="2.6" fill="none"/></svg></div>';
  bags.push({n,c,r,hue,dn:n.querySelector('.dn'),lk:n.querySelector('.lk'),cn:n.querySelector('.cn'),ord:R3()});}
const gridTitle=mk('<div style="position:absolute;left:130px;top:170px;font:500 28px IBM Plex Sans;color:#8a93a0;letter-spacing:.06em">ABOUT '+NUM.bagsWord+' BAGS, EACH WORTH LESS THAN IT COST</div>',ph3);
// calendar
const calX=1130,calY=210,cw=96,ch=90;
const cal=mk('<div style="position:absolute;left:'+calX+'px;top:'+calY+'px;width:710px;height:700px;border-radius:20px;background:#12151a;border:2px solid #232830;overflow:hidden"></div>',ph3);
mk('<div style="position:absolute;left:0;top:0;width:100%;height:96px;background:#181c22;border-bottom:2px solid #232830;font:600 40px IBM Plex Sans;color:#e9edf2;display:flex;align-items:center;padding-left:34px;letter-spacing:.02em">December 2026</div>',cal);
['M','T','W','T','F','S','S'].forEach((d,i)=>mk('<div style="position:absolute;left:'+(24+i*96)+'px;top:112px;width:96px;text-align:center;font:500 22px IBM Plex Mono;color:#7b8492">'+d+'</div>',cal));
const days=[]; // Dec 1 2026 is Tuesday -> column 1 (Mon=0)
for(let d=1;d<=31;d++){const idx=d-1+1;const c=idx%7,r=Math.floor(idx/7);
  const n=mk('<div style="position:absolute;left:'+(24+c*96)+'px;top:'+(150+r*100)+'px;width:96px;height:96px;display:flex;align-items:center;justify-content:center;font:500 36px IBM Plex Mono;color:#e9edf2"><span>'+d+'</span><svg style="position:absolute;inset:0;opacity:0" width="96" height="96" viewBox="0 0 96 96"><path d="M22 70 L74 26" stroke="#ff5c61" stroke-width="6" stroke-linecap="round"/></svg></div>',cal);
  days.push({n,d,x:n.querySelector('svg')});}
const ring=mk('<div style="position:absolute;width:112px;height:112px;border-radius:50%;border:7px solid #ff5c61;opacity:0"></div>',cal);
const d31=days[30].n; ring.style.left=(parseFloat(d31.style.left)-8)+'px'; ring.style.top=(parseFloat(d31.style.top)-8)+'px';
const shut=mk('<div style="position:absolute;left:0;top:-704px;width:100%;height:704px;background:#0b0d10;border-bottom:4px solid #ff5c61;display:flex;align-items:flex-end;justify-content:center"><div style="font:600 64px IBM Plex Sans;letter-spacing:.04em;color:#ff5c61;padding-bottom:70px;text-align:center;line-height:1.1">TAX YEAR<br>CLOSES DEC 31</div></div>',cal);
// locks counter
const cnt=mk('<div style="position:absolute;left:1130px;top:270px;width:690px;opacity:0"><div style="font:500 26px IBM Plex Sans;color:#8a93a0;letter-spacing:.08em">DEPOSITS LOCKED IN THIS WALLET</div><div id="p-lock" style="font:600 150px IBM Plex Mono;color:#f5a524;letter-spacing:-.04em;margin-top:8px">0.0000</div><div style="font:500 44px IBM Plex Mono;color:#e9edf2;margin-top:-8px">SOL <span style="color:#8a93a0;font-weight:400">\u2248 $11 held until each account closes</span></div></div>',ph3);
const lockEl=cnt.querySelector('#p-lock');

function drawP(t){
  const b12=(T.p1[1]+T.p2[0])/2, b23=(T.p2[1]+T.p3[0])/2;
  // phases visibility + whip
  const win=[[S0,b12],[b12,b23],[b23,S1]];
  PH.forEach((p,i)=>{const [a,b]=win[i]; const on=t>=a-0.001&&t<=b+0.001; p.style.display=on?'block':'none'; if(on) seamStyle(p,t,a,b,i===0,false);});
  // ===== PH1
  const s1=sent('p1',0), s2=sent('p1',1), s3=sent('p1',2);
  const hold=seg(t,S0,S0+0.5);
  const kf=seg(t,s2[0]+0.1,s2[0]+(s2[1]-s2[0])*0.6);
  const fy=fall(kf);
  const topY=250, botY=floorY-270;
  const y=lerp(topY,botY,fy) + (kf===0?Math.sin(t*2)*6:0);
  const rot=kf>=1?lerp(0,-14,eo3(seg(t,s3[0],s3[0]+.5))):(kf>0? kf*160:0);
  const dim=seg(t,s2[0]+0.3,s3[0]+0.4);
  coin.style.transform='translate3d(0,'+y.toFixed(1)+'px,0) rotate('+rot.toFixed(1)+'deg) scale('+(0.8+0.2*eo3(hold)).toFixed(3)+')';
  coin.style.filter='grayscale('+(dim*0.85).toFixed(2)+') brightness('+(1-dim*0.35).toFixed(2)+')';
  coin.style.opacity=eo3(hold);
  shadow.style.transform='scale('+lerp(0.45,1,fy).toFixed(3)+',1)'; shadow.style.opacity=lerp(.15,.8,fy);
  const bagK=eo3(seg(t,s3[0]+0.25,s3[0]+0.65));
  bag.style.opacity=bagK; bag.style.transform='translate3d(0,'+(y+120).toFixed(1)+'px,0) rotate('+(lerp(-30,-8,bagK)).toFixed(1)+'deg) scale('+lerp(1.5,1,bagK).toFixed(3)+')';
  const cardK=eo4(seg(t,S0+0.2,S0+0.8));
  card.style.opacity=cardK; card.style.transform='translate3d(0,'+((1-cardK)*40)+'px,0)';
  paidVal.style.opacity=eo3(seg(t,s1[0]+0.2,s1[0]+0.6)); paidLbl.style.opacity=paidVal.style.opacity;
  const vk=eo3(seg(t,s2[0]+0.1,s2[0]+(s2[1]-s2[0])*0.55));
  const val=lerp(NUM.paid,NUM.exit,vk);
  worthVal.textContent=fmt$(val); worthVal.style.opacity=eo3(seg(t,s2[0]-0.1,s2[0]+0.3));worthLbl.style.opacity=worthVal.style.opacity;
  worthVal.style.color=vk>0.98?'#ff5c61':'#e9edf2';
  const pct=val/NUM.paid; fill.style.width=(pct*100).toFixed(2)+'%';
  track.style.opacity=worthVal.style.opacity;
  const lk=eo4(seg(t,s3[0]-0.1,s3[0]+0.5));
  lossBig.style.opacity=lk; lossBig.style.transform='translate3d(0,'+((1-lk)*30)+'px,0)'; lossSub.style.opacity=lk;
  // ===== PH2
  const w=eo4(seg(t,b12+0.05,b12+0.6));
  wm.style.opacity=w; wm.style.transform='translate3d(0,'+((1-w)*50)+'px,0)'; mk2.style.opacity=w;
  const cts=[at('p2','sells bags'),at('p2','books the loss'),at('p2','refunds')];
  chips.forEach((c,i)=>{const k=eo4(seg(t,cts[i],cts[i]+0.4)); c.style.opacity=k; c.style.transform='translate3d(0,'+((1-k)*36)+'px,0)'; c.style.borderColor=k>0.9?'#e9edf2':'#2f3640';});
  const bt=at('p2','all with');
  const bk=eo4(seg(t,bt,bt+0.4)); const press=seg(t,bt+0.9,bt+1.1)*(1-seg(t,bt+1.1,bt+1.4));
  btn.style.opacity=bk; btn.style.transform='translate3d(0,'+((1-bk)*40)+'px,0) scale('+(1-0.05*press)+')';
  // ===== PH3
  const sg=sent('p3',0), sc=sent('p3',1);
  bags.forEach((b,i)=>{ const st0=sg[0]+0.05+ b.ord*(sg[1]-sg[0])*0.6; const k=seg(t,st0,st0+0.55); const f=fall(k); const yy=(1-f)*-700; b.n.style.opacity=k>0?1:0; b.n.style.transform='translate3d(0,'+yy.toFixed(1)+'px,0)'; });
  gridTitle.style.opacity=eo3(seg(t,sg[0],sg[0]+0.5));
  // calendar in on sentence 2, out at p4 start
  const calIn=eo4(seg(t,sc[0]-0.2,sc[0]+0.5));
  const calOut=ei4(seg(t,T.p4[0]-0.35,T.p4[0]+0.05));
  cal.style.opacity=t<T.p4[0]-0.1?calIn:0; cal.style.transform='translate3d('+((1-calIn)*120 - calOut*900)+'px,0,0)';
  const dstart=sc[0]+0.9, dend=sc[1]-0.9;
  days.forEach(o=>{ if(o.d<16||o.d>30){return;} const k=seg(t,lerp(dstart,dend,(o.d-16)/15),lerp(dstart,dend,(o.d-16)/15)+0.14); o.x.style.opacity=k; o.n.firstChild.style.color=k>0.5?'#7b8492':'#e9edf2'; });
  const rk=eo3(seg(t,dend-0.1,dend+0.3)); ring.style.opacity=rk; ring.style.transform='scale('+(1.6-0.6*rk)+')';
  const shK=eo3(seg(t,sc[1]-0.45,sc[1]-0.05)); shut.style.top=(-704+704*shK)+'px';
  // locks
  const lk0=T.p4[0]+0.25, lk1=T.p4[1]-1.0;
  const cK=eo4(seg(t,T.p4[0]-0.1,T.p4[0]+0.5)); cnt.style.opacity=cK; cnt.style.transform='translate3d('+((1-cK)*160)+'px,0,0)';
  let nlock=0; bags.forEach((b,i)=>{ const ts=lerp(lk0,lk1,b.ord); const k=eo3(seg(t,ts,ts+0.18)); b.lk.style.opacity=k; b.lk.style.transform='scale('+lerp(1.7,1,k)+')'; b.dn.style.opacity=1-k; if(k>=1) nlock++; });
  const lv=NUM.sol*eo3(seg(t,lk0,lk1+0.3)); lockEl.textContent=lv.toFixed(4);
}
window.draw_p=drawP;
})();
