
(function(){
const S=document.getElementById('sc-x'); const [S0,S1]=SCX; const B=JSON.parse(BATCH_JSON);
const mono="font-family:'IBM Plex Mono',monospace;";
const wrap=mk('<div style="position:absolute;inset:0;background:#0b0d10"></div>',S);
const txt=(p,x,y,html,css)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;'+(css||'')+'">'+html+'</div>',p);
txt(wrap,96,70,'One approval, '+B.n+' transactions','font:600 56px IBM Plex Sans;color:#e9edf2');
txt(wrap,96,150,'Each one rehearsed on live Solana. Nothing was sent.','font:500 32px IBM Plex Sans;color:#8a93a0');
const cnt=txt(wrap,96,300,'<span id="x-n" style="'+mono+'font-size:300px;font-weight:500;color:#3ecf8e;letter-spacing:-.06em">0</span><span style="'+mono+'font-size:120px;color:#e9edf2"> of '+B.n+'</span>','white-space:nowrap');
const nEl=cnt.querySelector('#x-n');
txt(wrap,96,620,'would go through, no errors','font:500 44px IBM Plex Sans;color:#e9edf2');
txt(wrap,96,700,'Solana slot '+B.slot.toLocaleString('en-US')+' \u00b7 '+B.ran.slice(11,16)+' UTC','font:500 28px IBM Plex Mono;color:#7b8492');
const panel=mk('<div style="position:absolute;left:1020px;top:230px;width:804px;height:640px;border-radius:20px;background:#12151a;border:2px solid #232830;overflow:hidden"></div>',wrap);
const PFX={MukL:'OTC',CUg7:'Huss','31Hz':'TrumpWars',CTPo:'fone',Dpgt:'OWED',C1fJ:'UBM','2GDK':'Squishy',BCdw:'MANIFEST',AEtW:'Moe','38M2':'JIMMY',Cwub:'EKOS'};
const SHOW=11; const rows=[];
for(let i=0;i<SHOW;i++){ const r=B.rows[i]; const pre=r.l.replace('Sell and close ',''); const sym=PFX[pre]; const lab=sym?'<span style="display:flex;align-items:center;gap:14px">'+TK(sym,38)+'Sell '+sym+', close its account</span>':r.l; const n=txt(panel,0,10+i*56,'<div style="display:flex;justify-content:space-between;align-items:center;padding:0 28px;height:56px;border-bottom:2px solid #1d222a"><span style="'+mono+'font-size:22px;color:#e9edf2;display:flex;align-items:center;gap:14px">'+String(i+1).padStart(2,'0')+lab+'</span><span class="ps" style="'+mono+'font-size:22px;font-weight:500;color:#3ecf8e;border:2px solid #3ecf8e;border-radius:6px;padding:2px 12px;opacity:0">PASS</span></div>','width:100%'); rows.push(n.querySelector('.ps')); }
const more=txt(panel,0,10+SHOW*56,'<div style="padding:12px 28px;font:500 24px IBM Plex Sans;color:#8a93a0">+ '+(B.n-SHOW)+' more: the other sales and the empty accounts</div>','width:100%;opacity:0');
window.draw_x=function(t){
  seamStyle(wrap,t,S0,S1,false,false);
  const a=T.l7[0], b=T.l7[1];
  const total=Math.max(1,b-a-1.2);
  const k=eo3(seg(t,a+0.4,a+0.4+total)); nEl.textContent=Math.round(B.n*k);
  rows.forEach((r,i)=>{const s0=a+0.5+i*(total/SHOW)*0.8; r.style.opacity=eo3(seg(t,s0,s0+0.2));});
  more.style.opacity=eo3(seg(t,a+0.5+SHOW*(total/SHOW)*0.8,a+1.2+SHOW*(total/SHOW)*0.8));
};
})();
