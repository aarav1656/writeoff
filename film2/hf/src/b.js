(function(){
const S=document.getElementById('sc-b'); const [S0,S1]=BB;
const mono="font-family:'IBM Plex Mono',monospace;";
const wrap=mk('<div style="position:absolute;inset:0;background:#0b0d10"></div>',S);
const txt=(p,x,y,html,css)=>mk('<div style="position:absolute;left:'+x+'px;top:'+y+'px;'+(css||'')+'">'+html+'</div>',p);
txt(wrap,150,70,'A link that is a transaction','font:600 52px IBM Plex Sans;color:#e9edf2');
// X post
const post=mk('<div style="position:absolute;left:150;top:170px;width:780px;height:730px;border-radius:20px;background:#000;border:2px solid #2f3336"></div>',wrap); post.style.left='150px';
txt(post,28,26,'<svg width="60" height="60" viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#181c22"/><path d="M6.5 9l4.2 4.2 2.4-2.4L17.5 15.5" fill="none" stroke="#ff5c61" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 17.5h11" stroke="#e9edf2" stroke-width="1.9" stroke-linecap="round"/></svg>','');
txt(post,104,30,'<span style="font:700 28px IBM Plex Sans;color:#e7e9ea">Writeoff</span><span style="font:400 24px IBM Plex Sans;color:#71767b;margin-left:14px">\u00b7 now</span>','');
txt(post,690,34,BR('x-white.svg',40),'');
txt(post,104,76,'Close the empty token accounts and get the deposit back, in one tap.','font:400 28px/1.3 IBM Plex Sans;color:#e7e9ea;width:640px');
const lc=mk('<div style="position:absolute;left:104px;top:190px;width:640px;height:520px;border-radius:18px;border:2px solid #2f3336;overflow:hidden"></div>',post);
txt(lc,0,0,'<div style="width:640px;height:270px;background:radial-gradient(ellipse at 50% 40%,#1a2028 0,#0b0d10 70%);display:flex;align-items:center;justify-content:center"><svg width="150" height="150" viewBox="0 0 24 24"><rect width="24" height="24" rx="7" fill="#181c22"/><path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="#e9edf2" stroke-width="2.2" stroke-linecap="round"/></svg></div>','');
txt(lc,22,288,'writeoff-rho.vercel.app','font:400 22px IBM Plex Sans;color:#71767b');
txt(lc,22,322,'Writeoff','font:700 32px IBM Plex Sans;color:#e7e9ea');
txt(lc,22,368,'Close empty and dust token accounts. Deposit to reclaim: 0.17285 SOL.','font:400 25px/1.3 IBM Plex Sans;color:#c4cad3;width:596px');
const act=txt(lc,22,448,'Close accounts','height:56px;padding:0 34px;border-radius:28px;background:#eff3f4;color:#0f1419;display:flex;align-items:center;font:700 25px IBM Plex Sans');
// Phantom
const PX=1130;
const ph=mk('<div style="position:absolute;left:'+PX+'px;top:260px;width:560px;height:560px;border-radius:26px;background:#181818;border:2px solid #2e2e2e;box-shadow:0 30px 80px rgba(0,0,0,.6)"></div>',wrap);
txt(ph,28,26,BR('phantom.svg',52,'border-radius:14px'),'');
txt(ph,96,34,'Confirm transaction','font:600 32px IBM Plex Sans;color:#fff');
txt(ph,28,100,'<div style="display:flex;align-items:center;gap:12px;background:#222;border-radius:12px;padding:10px 16px;font:500 22px IBM Plex Mono;color:#c9c9c9"><svg width="26" height="26" viewBox="0 0 24 24"><rect width="24" height="24" rx="7" fill="#181c22"/><path d="M5 8l5.2 5.2 3-3L19 16" fill="none" stroke="#ff5c61" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 18.5h14" stroke="#e9edf2" stroke-width="2.2" stroke-linecap="round"/></svg>writeoff-rho.vercel.app</div>','');
txt(ph,28,176,'BALANCE CHANGES','font:500 20px IBM Plex Sans;letter-spacing:.12em;color:#8e8e8e');
txt(ph,28,214,'<div style="display:flex;align-items:center;width:504px;height:70px;background:#222;border-radius:14px;padding:0 18px;box-sizing:border-box;justify-content:space-between"><div style="display:flex;align-items:center;gap:14px">'+TK('SOL',44)+'<span style="font:600 28px IBM Plex Sans;color:#fff">SOL</span></div><span style="font:500 28px IBM Plex Mono;color:#3ecf8e">+0.17285</span></div>','');
txt(ph,28,300,'Closes the empty token accounts and returns their deposit to your wallet.','font:400 22px/1.35 IBM Plex Sans;color:#a8a8a8;width:504px');
txt(ph,28,448,'<div style="width:244px;height:64px;border-radius:32px;background:#2a2a2a;color:#fff;display:flex;align-items:center;justify-content:center;font:600 28px IBM Plex Sans">Cancel</div>','');
const conf=txt(ph,288,448,'Confirm','width:244px;height:64px;border-radius:32px;background:#ab9ff2;color:#181818;display:flex;align-items:center;justify-content:center;font:600 28px IBM Plex Sans');
const arrow=mk('<svg style="position:absolute;left:960px;top:520px" width="150" height="60" viewBox="0 0 150 60"><path d="M6 30h128M110 8l24 22-24 22" stroke="#e9edf2" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',wrap);
txt(wrap,PX,210,'Opens in Phantom','font:500 26px IBM Plex Sans;color:#8a93a0;letter-spacing:.06em');
window.draw_b=function(t){
  seamStyle(wrap,t,S0,S1,false,false);
  const u=t-S0;
  const pk=eo4(seg(u,0.1,0.7)); post.style.opacity=pk; post.style.transform='translate3d(0,'+((1-pk)*50)+'px,0)';
  const lk=eo3(seg(u,0.45,1.0)); lc.style.opacity=lk;
  act.style.background=(seg(u,1.15,1.3)*(1-seg(u,1.3,1.6))>0.2)?'#c9d1d4':'#eff3f4';
  const ak=eio(seg(u,1.2,1.7)); arrow.style.opacity=ak; arrow.style.transform='translate3d('+((1-ak)*-60)+'px,0,0)';
  const fk=eo4(seg(u,1.45,2.05)); ph.style.opacity=fk; ph.style.transform='translate3d('+((1-fk)*140)+'px,0,0)';
  const pr=seg(u,2.5,2.62)*(1-seg(u,2.62,2.9)); conf.style.transform='scale('+(1-0.06*pr)+')'; conf.style.background=pr>0.3?'#c9c0f7':'#ab9ff2';
};
})();
