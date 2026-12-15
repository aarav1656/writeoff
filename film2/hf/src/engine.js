
const W=1920,H=1080;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo3=k=>1-Math.pow(1-k,3), eo4=k=>1-Math.pow(1-k,4), ei3=k=>k*k*k, ei4=k=>k*k*k*k;
const eio=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const eoback=k=>{const c1=1.4,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)};
const rng=seed=>{let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const mk=(html,parent)=>{const d=document.createElement('div');d.innerHTML=html.trim();const n=d.firstElementChild;parent.appendChild(n);return n};
const st=(n,o)=>{for(const k in o)n.style[k]=o[k]};
const fmt$=(v,d=2)=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
// bounce fall: returns y offset factor 0..1 (0 = start height, 1 = floor) with decaying bounces
const fall=(k)=>{ if(k<=0) return 0; if(k>=1) return 1;
  const k1=.58; if(k<k1){const u=k/k1; return u*u;}
  const k2=.80; if(k<k2){const u=(k-k1)/(k2-k1); return 1-0.16*(1-Math.pow(2*u-1,2));}
  const u=(k-k2)/(1-k2); return 1-0.05*(1-Math.pow(2*u-1,2)); };
// sentence windows inside a line, by character share
function sent(id,i){ const L=LINES[id], T0=T[id][0], T1=T[id][1]; const parts=L.text.match(/[^.!?:]+[.!?:]?/g).map(s=>s.trim()).filter(Boolean); const tot=parts.reduce((a,s)=>a+s.length,0); let c=0; for(let j=0;j<i;j++)c+=parts[j].length; const a=T0+(T1-T0)*c/tot; const b=T0+(T1-T0)*(c+parts[i].length)/tot; return [a,b]; }
// phrase window by fraction of the line's chars where phrase starts
function at(id,phrase){ const L=LINES[id]; const i=L.text.indexOf(phrase); if(i<0) throw new Error('phrase '+phrase+' not in '+id); const T0=T[id][0], T1=T[id][1]; return T0+(T1-T0)*i/L.text.length; }
// seams: whip left, partial travel with blur, mirrored eases
const SEAM=0.24, TRAVEL=240, BLUR=14;
function seamStyle(node,t,S0,S1,first,last){
  let x=0,b=0;
  if(!first){const u=seg(t,S0,S0+SEAM); const k=1-eo4(u); x+=TRAVEL*k; b=Math.max(b,BLUR*k);}
  if(!last){const u=seg(t,S1-SEAM,S1); const k=ei4(u); x-=TRAVEL*k; b=Math.max(b,BLUR*k);}
  node.style.transform='translate3d('+x.toFixed(2)+'px,0,0)';
  node.style.filter=b>0.2?'blur('+b.toFixed(2)+'px)':'none';
}
const COL={ground:'#0b0d10',panel:'#12151a',raised:'#181c22',border:'#232830',strong:'#2f3640',text:'#e9edf2',sec:'#8a93a0',ter:'#7b8492',loss:'#ff5c61',saved:'#3ecf8e',warn:'#f5a524',link:'#5aa0ff'};

const IMG=(p,sz,x)=>'<img src="assets/'+p+'" width="'+sz+'" height="'+sz+'" style="display:block;flex:none;'+(x||'')+'">';
const TK=(s,sz,x)=>IMG('tokens/'+s+'.png',sz,'border-radius:50%;object-fit:cover;'+(x||''));
const BR=(n,sz,x)=>IMG('brand/'+n,sz,x||'');
const IL='display:inline-block;vertical-align:middle;margin-right:12px;';
const NUM={paid:496.54,exit:77.40,loss:496.54-77.40,bags:21,bagsWord:'TWENTY',sol:0.2093,solUsd:12,tax:297,sells:'2,006'};
