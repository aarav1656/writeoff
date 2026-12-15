
(function(){
const S=document.getElementById('sc-a'); const [S0,S1]=SC.a;
const wrap=mk('<div style="position:absolute;inset:0"></div>',S);
const mono="font-family:'IBM Plex Mono',monospace;";
const svgNS='http://www.w3.org/2000/svg';
const svg=document.createElementNS(svgNS,'svg'); svg.setAttribute('width',1920); svg.setAttribute('height',1080); svg.style.cssText='position:absolute;left:0;top:0;overflow:visible'; wrap.appendChild(svg);
const box=(x,y,w,h,extra)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;border-radius:18px;background:#12151a;border:2px solid #232830;'+(extra||'')+'"></div>',wrap);
const txt=(p,x,y,html,css)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;'+(css||'')+'">'+html+'</div>',p);
txt(wrap,96,60,'How it is built','font:600 52px IBM Plex Sans;color:#e9edf2');
// columns
const colB=box(96,170,470,760,'background:#0f1216;'); txt(colB,30,22,'BROWSER','font:500 24px IBM Plex Sans;letter-spacing:.12em;color:#8a93a0');
const page=box(126,250,410,150,'background:#181c22'); txt(page,24,22,'Writeoff app','font:600 34px IBM Plex Sans;color:#e9edf2'); txt(page,24,76,'page.tsx \u00b7 Ledger',mono+'font-size:24px;color:#7b8492');
const wad=box(126,450,410,150,'background:#181c22'); txt(wad,24,22,'Wallet adapter','font:600 34px IBM Plex Sans;color:#e9edf2'); txt(wad,330,18,BR('phantom.svg',58,'border-radius:15px'),'');txt(wad,24,76,'signs every transaction',mono+'font-size:23px;color:#7b8492');
const blk=box(126,740,410,150,'background:#181c22'); txt(blk,24,22,'Any Blink client','font:600 34px IBM Plex Sans;color:#e9edf2'); txt(blk,336,24,BR('x-white.svg',44),'');txt(blk,24,76,'a link that opens as a transaction',mono+'font-size:21px;color:#7b8492;width:360px;line-height:1.3');
const colS=box(690,170,640,760,'background:#0f1216;'); txt(colS,30,22,'NEXT.JS SERVER','font:500 24px IBM Plex Sans;letter-spacing:.12em;color:#8a93a0');txt(colS,400,14,'<div style="display:flex;align-items:center;gap:14px">'+BR('nextjs-white.svg',32)+BR('vercel-white.svg',26)+'</div>','');
const routes=[['/api/scan','read and price a wallet'],['/api/scan/gains','profits since January'],['/api/build','unsigned transactions'],['/api/actions/close-dust','the Blink'],['/api/og','share card image'],['/api/rpc','RPC proxy'],['/api/bag/[mint]','post-mortem for one bag'],['/api/fx','local currency rates']];
const RY=i=>218+i*78;
const rEls=routes.map((r,i)=>{const n=box(720,RY(i),580,68,'background:#181c22'); txt(n,22,4,r[0],mono+'font-size:28px;color:#e9edf2;font-weight:500'); txt(n,22,38,r[1],'font:400 23px IBM Plex Sans;color:#8a93a0'); return n;});
const keys=box(720,846,580,64,'background:rgba(245,165,36,.12);border-color:#f5a524;display:flex;align-items:center;gap:14px;padding-left:20px;box-sizing:border-box'); keys.innerHTML='<svg width="30" height="30" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="#f5a524"/><path d="M8 11V8a4 4 0 018 0v3" stroke="#f5a524" stroke-width="2.6" fill="none"/></svg><span style="font:500 24px IBM Plex Sans;color:#f5a524">API keys live here, never in the browser</span>';
const colX=box(1450,170,374,760,'background:#0f1216;'); txt(colX,30,22,'DATA AND SETTLEMENT','font:500 24px IBM Plex Sans;letter-spacing:.12em;color:#8a93a0');
const ext=[['CoinGecko Pro','16 endpoints: wallets, tokens, pools, rates','coingecko.png','border-radius:50%'],['Helius RPC','Solana token accounts','helius-mark.svg',''],['Jupiter','exit quotes and swaps','jupiter.svg','']];
const EY=[260,480,700];
const eEls=ext.map((e,i)=>{const n=box(1480,EY[i],314,170,'background:#181c22'); txt(n,22,20,BR(e[2],52,e[3]),'');txt(n,88,30,e[0],'font:600 30px IBM Plex Sans;color:#e9edf2'); txt(n,22,92,e[1],'font:400 26px/1.3 IBM Plex Sans;color:#8a93a0;width:272px'); return n;});
const mkp=(d,col)=>{const p=document.createElementNS(svgNS,'path'); p.setAttribute('d',d); p.setAttribute('fill','none'); p.setAttribute('stroke',col||'#2f3640'); p.setAttribute('stroke-width',2.5); p.setAttribute('stroke-opacity',0.55); p.setAttribute('stroke-linecap','round'); svg.appendChild(p); const L=p.getTotalLength(); p.style.strokeDasharray=L+' '+L; p.style.strokeDashoffset=L; return {p,L};};
const bez=(x1,y1,x2,y2)=>'M'+x1+' '+y1+' C'+(x1+90)+' '+y1+' '+(x2-90)+' '+y2+' '+x2+' '+y2;
// routes -> externals (real imports)
const EDGES=[[0,0],[0,1],[0,2],[1,0],[2,2],[2,1],[3,0],[3,1],[3,2],[5,1],[6,0],[7,0]]; // route index -> ext index
const ECOL=['#5aa0ff','#5aa0ff','#5aa0ff'];
const eds=EDGES.map(([r,e])=>({r,e,...mkp(bez(1300,RY(r)+34,1480,EY[e]+85+(r%3-1)*18),ECOL[e])}));
// browser <-> server
const bs=[[page,0],[wad,2]];
const b1=mkp('M536 325 C610 325 620 '+(RY(0)+34)+' 720 '+(RY(0)+34),'#e9edf2');
const b2=mkp('M720 '+(RY(2)+34)+' C620 '+(RY(2)+34)+' 620 525 536 525','#e9edf2');
const b3=mkp('M536 815 C620 815 620 '+(RY(3)+34)+' 720 '+(RY(3)+34),'#e9edf2');
const b4=mkp('M536 565 C640 640 640 '+(RY(5)+34)+' 720 '+(RY(5)+34),'#e9edf2');
const tag=(x,y,txtS,c)=>txt(wrap,x,y,txtS,'font:500 22px IBM Plex Sans;color:'+c+';background:#0b0d10;padding:2px 10px;border-radius:6px');
const unsigned=tag(560,590,'unsigned tx','#e9edf2');
const NR=routes.length;
window.draw_a=function(t){
  seamStyle(wrap,t,S0,S1,false,false);
  const colK=eo4(seg(t,S0+0.1,S0+0.7)); [colB,colS,colX].forEach((c,i)=>{const k=eo4(seg(t,S0+0.1+i*0.12,S0+0.7+i*0.12)); c.style.opacity=k; c.style.transform='translate3d(0,'+((1-k)*40)+'px,0)';});
  [page,wad,blk].forEach((n,i)=>{const k=eo3(seg(t,S0+0.5+i*0.1,S0+1.0+i*0.1)); n.style.opacity=k;});
  const a1=T.a1, a2=T.a2;
  // routes light one by one over a1
  rEls.forEach((n,i)=>{const s0=lerp(a1[0]+0.2,a1[1]-0.2,i/NR); const k=eo3(seg(t,s0,s0+0.35)); n.style.opacity=k; n.style.transform='translate3d('+((1-k)*50)+'px,0,0)'; n.style.borderColor=k>0.9?'#5aa0ff':'#232830';});
  eEls.forEach((n,i)=>{const k=eo3(seg(t,a1[0]+1.0+i*0.5,a1[0]+1.6+i*0.5)); n.style.opacity=k;});
  eds.forEach((e,i)=>{const s0=lerp(a1[0]+0.5,a1[1]+0.3,e.r/NR)+ (e.e*0.15); const k=eio(seg(t,s0,s0+0.8)); e.p.style.strokeDashoffset=e.L*(1-k);});
  const kb=eio(seg(t,a1[0]+0.4,a1[0]+1.2)); b1.p.style.strokeDashoffset=b1.L*(1-kb);
  const kc=eio(seg(t,a1[1]-1.2,a1[1]-0.4)); b3.p.style.strokeDashoffset=b3.L*(1-kc);
  keys.style.opacity=eo3(seg(t,a2[0]+0.1,a2[0]+0.7)); keys.style.transform='translate3d(0,'+((1-eo3(seg(t,a2[0]+0.1,a2[0]+0.7)))*30)+'px,0) scale('+(1+0.03*Math.sin(clamp((t-a2[0]-0.7)/1.2,0,1)*Math.PI))+')';
  const sg=at('a2','Only your wallet');
  const k2=eio(seg(t,sg,sg+0.7)); b2.p.style.strokeDashoffset=b2.L*(1-k2); unsigned.style.opacity=eo3(seg(t,sg+0.4,sg+0.8));
  const k4=eio(seg(t,sg+0.6,sg+1.3)); b4.p.style.strokeDashoffset=b4.L*(1-k4);
  wad.style.borderColor=k2>0.95?'#3ecf8e':'#232830';
};
})();
