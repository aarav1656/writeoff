
(function(){
const S=document.getElementById('sc-s'); const [S0,S1]=SC.s;
const mono2="font-family:'IBM Plex Mono',monospace;";
const wrap=mk('<div style="position:absolute;inset:0"></div>',S);
const logo=mk('<div style="position:absolute;left:96px;top:64px;display:flex;align-items:center;gap:18px"><svg width="56" height="56" viewBox="0 0 24 24"><rect width="24" height="24" rx="7" fill="#181c22"/><path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="#e9edf2" stroke-width="2.2" stroke-linecap="round"/></svg><div style="font:600 44px IBM Plex Sans;letter-spacing:-.02em">Writeoff</div></div>',wrap);
const head=mk('<div style="position:absolute;left:96px;top:150px;font:600 64px IBM Plex Sans;letter-spacing:-.02em;color:#e9edf2">Three things. <span style="color:#8a93a0">One approval.</span></div>',wrap);
const CW=540,CH=520,CY=270,XS=[110,690,1270];
const titles=[['01','Sell the bag'],['02','Book the loss'],['03','Close the account']];
const cards=XS.map((x,i)=>{const n=mk('<div style="position:absolute;left:'+x+'px;top:'+CY+'px;width:'+CW+'px;height:'+CH+'px;border-radius:22px;background:#12151a;border:2px solid #232830"></div>',wrap);
  mk('<div style="position:absolute;left:34px;top:30px;font:500 26px IBM Plex Mono;color:#7b8492">'+titles[i][0]+'</div><div style="position:absolute;left:34px;top:68px;font:600 46px IBM Plex Sans;color:#e9edf2">'+titles[i][1]+'</div>',n);
  const ck=mk('<div style="position:absolute;right:30px;top:34px;width:54px;height:54px;border-radius:50%;background:#3ecf8e;display:flex;align-items:center;justify-content:center;opacity:0"><svg width="30" height="30" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0b0d10" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>',n);
  return {n,ck};});
// card 1 visual
const c1=cards[0].n;
const coin1=mk('<div style="position:absolute;left:44px;top:250px;width:150px;height:150px"><svg width="150" height="150" viewBox="0 0 200 200"><defs><radialGradient id="sg1" cx="32%" cy="28%" r="80%"><stop offset="0" stop-color="hsl(42,85%,78%)"/><stop offset=".45" stop-color="hsl(42,70%,52%)"/><stop offset="1" stop-color="hsl(42,65%,30%)"/></radialGradient></defs><circle cx="100" cy="100" r="96" fill="url(#sg1)"/><circle cx="100" cy="100" r="76" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4"/><text x="100" y="118" text-anchor="middle" font-family="IBM Plex Mono" font-weight="500" font-size="54" fill="rgba(20,12,0,.78)">OTC</text></svg></div>',c1);
const arrow1=mk('<svg style="position:absolute;left:210px;top:300px" width="110" height="50" viewBox="0 0 110 50"><path d="M4 25h92M78 8l20 17-20 17" stroke="#e9edf2" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',c1);
const out1=mk('<div style="position:absolute;left:330px;top:262px"><div style="font:600 50px IBM Plex Mono;color:#3ecf8e;letter-spacing:-.03em">+$'+NUM.exit.toFixed(2)+'</div><div style="font:500 24px IBM Plex Sans;color:#8a93a0;margin-top:4px;letter-spacing:.06em">USDC, AT THE REAL EXIT</div></div>',c1);
mk('<div style="position:absolute;left:34px;top:150px;right:30px;font:400 28px/1.35 IBM Plex Sans;color:#8a93a0">Sold to Jupiter at what a buyer pays right now.</div>',c1);
// card 2 visual
const c2=cards[1].n;
const rows=[['Paid','$496.54','#e9edf2'],['Buyer pays',fmt$(NUM.exit),'#e9edf2'],['Loss booked','\u2212'+fmt$(NUM.loss),'#ff5c61']].map((r,i)=>mk('<div style="position:absolute;left:34px;right:34px;top:'+(240+i*86)+'px;height:70px;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #232830;font:500 30px IBM Plex Sans;color:#8a93a0"><span>'+r[0]+'</span><span style="font:600 44px IBM Plex Mono;color:'+r[2]+';letter-spacing:-.02em">'+r[1]+'</span></div>',c2));
mk('<div style="position:absolute;left:34px;top:150px;right:30px;font:400 28px/1.35 IBM Plex Sans;color:#8a93a0">Paid minus exit, written to the plan.</div>',c2);
// card 3 visual
const c3=cards[2].n;
mk('<div style="position:absolute;left:34px;top:150px;right:30px;font:400 28px/1.35 IBM Plex Sans;color:#8a93a0">Empty accounts closed, deposits returned.</div>',c3);
const acct=mk('<div style="position:absolute;left:34px;top:260px;width:300px;height:150px;border-radius:16px;background:#181c22;border:2px solid #2f3640"><div style="position:absolute;left:22px;top:22px;font:500 24px IBM Plex Mono;color:#e9edf2">token account</div><div style="position:absolute;left:22px;top:62px;font:500 22px IBM Plex Mono;color:#7b8492">balance 0</div></div>',c3);
const lock=mk('<div style="position:absolute;right:20px;top:22px;width:56px;height:56px;border-radius:14px;background:#f5a524;display:flex;align-items:center;justify-content:center"><svg width="32" height="32" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="#0b0d10"/><path d="M8 11V8a4 4 0 018 0v3" stroke="#0b0d10" stroke-width="2.6" fill="none"/></svg></div>',acct);
const strike=mk('<div style="position:absolute;left:10px;top:70px;width:280px;height:6px;background:#ff5c61;border-radius:3px;transform-origin:left;transform:scaleX(0)"></div>',acct);
const solc=mk('<div style="position:absolute;left:380px;top:290px;width:90px;height:90px;border-radius:50%;background:linear-gradient(135deg,#9945ff,#14f195);display:flex;align-items:center;justify-content:center;font:600 24px IBM Plex Mono;color:#0b0d10;opacity:0">SOL</div>',c3);
const back=mk('<div style="position:absolute;left:170px;top:456px;font:600 34px IBM Plex Sans;color:#3ecf8e;opacity:0">Deposit back in your wallet</div>',c3);
// approve button
const res=mk('<div style="position:absolute;left:0;top:250px;width:1920px;opacity:0"><div style="text-align:center;font:500 30px IBM Plex Sans;letter-spacing:.14em;color:#8a93a0">THIS WALLET, ONE APPROVAL</div><div style="display:flex;justify-content:center;gap:90px;margin-top:40px"><div style="text-align:center"><div style="font:500 28px IBM Plex Sans;color:#8a93a0;letter-spacing:.08em">TAX SAVED</div><div style="'+mono2+'font-size:170px;font-weight:500;color:#3ecf8e;letter-spacing:-.05em">\u2248 $'+NUM.tax+'</div></div><div style="text-align:center"><div style="font:500 28px IBM Plex Sans;color:#8a93a0;letter-spacing:.08em">DEPOSITS BACK</div><div style="'+mono2+'font-size:170px;font-weight:500;color:#f5a524;letter-spacing:-.05em">\u2248 $'+NUM.solUsd+'</div></div></div></div>',wrap);
const btn=mk('<div style="position:absolute;left:660px;top:830px;width:600px;height:100px;border-radius:20px;background:#e9edf2;color:#0b0d10;display:flex;align-items:center;justify-content:center;font:600 42px IBM Plex Sans">Approve once</div>',wrap);
const ring=mk('<div style="position:absolute;left:660px;top:830px;width:600px;height:100px;border-radius:20px;border:4px solid #e9edf2;opacity:0"></div>',wrap);
window.draw_s=function(t){
  seamStyle(wrap,t,S0,S1,false,false);
  const a=sent('s1',0);
  head.style.opacity=eo4(seg(t,S0+0.15,S0+0.6)); head.style.transform='translate3d(0,'+((1-eo4(seg(t,S0+0.15,S0+0.6)))*30)+'px,0)';
  cards.forEach((c,i)=>{const k=eo4(seg(t,S0+0.35+i*0.22,S0+0.95+i*0.22)); c.n.style.opacity=k; c.n.style.transform='translate3d('+((1-k)*260)+'px,0,0)';});
  const bk=eo4(seg(t,S0+1.1,S0+1.6)); btn.style.opacity=bk; btn.style.transform='translate3d(0,'+((1-bk)*40)+'px,0)';
  const press=seg(t,T.s1[1]-0.5,T.s1[1]-0.3); ring.style.opacity=press*(1-seg(t,T.s1[1]-0.3,T.s1[1]+0.2)); ring.style.transform='scale('+(1+0.25*seg(t,T.s1[1]-0.3,T.s1[1]+0.2))+')';
  btn.style.transform+=' scale('+(1-0.04*press*(1-seg(t,T.s1[1]-0.3,T.s1[1]-0.1)))+')';
  // card 1 + 2 during s2
  const s2=T.s2; const p1=seg(t,s2[0]+0.2,s2[0]+1.3);
  coin1.style.opacity=1; arrow1.style.opacity=0.3+0.7*eo3(seg(t,s2[0]+0.3,s2[0]+0.8)); out1.style.opacity=0.25+0.75*eo3(seg(t,s2[0]+0.9,s2[0]+1.5)); out1.style.transform='translate3d('+((1-eo3(seg(t,s2[0]+0.9,s2[0]+1.5)))*30)+'px,0,0)';
  coin1.style.transform='translate3d('+(eio(seg(t,s2[0]+0.3,s2[0]+1.0))*30)+'px,0,0) scale('+(1-0.25*eio(seg(t,s2[0]+0.9,s2[0]+1.6)))+')';
  rows.forEach((r,i)=>{const st0=at('s2','and books')+ -0.2 + i*0.35; const k=eo3(seg(t,st0,st0+0.4)); r.style.opacity=0.3+0.7*k; r.style.transform='translate3d(0,'+((1-k)*10)+'px,0)';});
  cards[0].ck.style.opacity=eo3(seg(t,at('s2','and books')-0.1,at('s2','and books')+0.3));
  cards[1].ck.style.opacity=eo3(seg(t,T.s2[1]-0.2,T.s2[1]+0.2));
  // card 3 during s3
  const s3=T.s3; const sk=eo4(seg(t,s3[0]+0.2,s3[0]+0.7)); strike.style.transform='scaleX('+sk+')';
  lock.style.opacity=1-eo3(seg(t,s3[0]+0.5,s3[0]+0.9));
  const fk=eio(seg(t,s3[0]+0.9,s3[0]+2.0)); solc.style.opacity=eo3(seg(t,s3[0]+0.8,s3[0]+1.1)); solc.style.transform='translate3d('+(-330*fk)+'px,'+(150*fk)+'px,0) scale('+(1-0.15*fk)+')';
  back.style.opacity=eo3(seg(t,s3[0]+1.6,s3[0]+2.1));
  cards[2].ck.style.opacity=eo3(seg(t,s3[1]-0.2,s3[1]+0.2));
  const rk=eo4(seg(t,s3[1]+0.1,s3[1]+0.8)); res.style.opacity=rk; res.style.transform='translate3d(0,'+((1-rk)*40)+'px,0)';
  const fadeK=eo3(seg(t,s3[1]-0.1,s3[1]+0.5)); cards.forEach(c=>{c.n.style.opacity=1-0.88*fadeK;}); head.style.opacity=1-fadeK; btn.style.opacity=1-fadeK;
};
})();
