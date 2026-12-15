
import json, sys, base64, asyncio, subprocess, time, urllib.request, os
import websockets
OUT = '/Users/kamal/Desktop/revenue/solana/writeoff/.progress/shots/'
APP = os.environ.get('QA_APP','https://writeoff-rho.vercel.app')
FIXTURE = r'''
(()=>{
const A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58(s){let n=0n;for(const c of s)n=n*58n+BigInt(A.indexOf(c));const out=[];while(n>0n){out.unshift(Number(n&255n));n>>=8n}for(const c of s){if(c==='1')out.unshift(0);else break}return new Uint8Array(out)}
let listeners={};
const acct=()=>({address:window.__qaAddr,publicKey:b58(window.__qaAddr),chains:['solana:mainnet'],features:['solana:signTransaction'],label:'QA'});
const wallet={version:'1.0.0',name:'QA Fixture',icon:'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=',chains:['solana:mainnet'],get accounts(){return window.__qaAddr&&window.__qaConnected?[acct()]:[]},
features:{
 'standard:connect':{version:'1.0.0',connect:async()=>{window.__qaConnected=true;return{accounts:wallet.accounts}}},
 'standard:disconnect':{version:'1.0.0',disconnect:async()=>{window.__qaConnected=false}},
 'standard:events':{version:'1.0.0',on:(e,f)=>{(listeners[e]=listeners[e]||[]).push(f);return()=>{}}},
 'solana:signTransaction':{version:'1.0.0',supportedTransactionVersions:['legacy',0],signTransaction:async()=>{window.__qaSignAttempts=(window.__qaSignAttempts||0)+1;throw new Error('qa fixture never signs')}}
}};
const reg=(api)=>api.register(wallet);
window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet',{detail:reg}));
window.addEventListener('wallet-standard:app-ready',(e)=>reg(e.detail));
})();
'''
class Tab:
    def __init__(self, ws): self.ws=ws; self.i=0; self.console=[]; self.net=[]; self.pending={}
    async def pump(self):
        async for m in self.ws:
            r=json.loads(m)
            if 'id' in r and r['id'] in self.pending: self.pending[r['id']].set_result(r)
            else:
                mm=r.get('method'); p=r.get('params',{})
                if mm=='Runtime.consoleAPICalled' and p.get('type') in ('error','warning'):
                    self.console.append((p['type'], ' '.join(str(a.get('value',a.get('description',''))) for a in p.get('args',[]))[:300]))
                elif mm=='Runtime.exceptionThrown':
                    self.console.append(('exception', p['exceptionDetails'].get('exception',{}).get('description','')[:300]))
                elif mm=='Log.entryAdded' and p['entry'].get('level') in ('error','warning'):
                    self.console.append(('log-'+p['entry']['level'], p['entry'].get('text','')[:200]+' '+p['entry'].get('url','')[:120]))
                elif mm=='Network.responseReceived':
                    rs=p['response']
                    if rs['status']>=400: self.net.append((rs['status'], rs['url'][:140]))
                elif mm=='Network.loadingFailed':
                    self.net.append(('FAILED', p.get('errorText','')+' '+str(p.get('canceled'))))
    async def cmd(self,m,p={}):
        self.i+=1; i=self.i; f=asyncio.get_event_loop().create_future(); self.pending[i]=f
        await self.ws.send(json.dumps({'id':i,'method':m,'params':p}))
        return await f
    async def ev(self,js):
        r=await self.cmd('Runtime.evaluate',{'expression':js,'returnByValue':True,'awaitPromise':True})
        res=r.get('result',{})
        if 'exceptionDetails' in res: return 'EVALERR '+str(res['exceptionDetails'].get('exception',{}).get('description',''))[:300]
        return res.get('result',{}).get('value')
    async def wait(self,js,t=90):
        for _ in range(t*2):
            v=await self.ev(js)
            if v: return v
            await asyncio.sleep(0.5)
        return None
    async def shot(self,name,full=False):
        p={'format':'png'}
        if full:
            m=await self.ev('({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})')
            p.update({'captureBeyondViewport':True,'clip':{'x':0,'y':0,'width':m['w'],'height':min(m['h'],6000),'scale':1}})
        r=await self.cmd('Page.captureScreenshot',p)
        open(OUT+name+'.png','wb').write(base64.b64decode(r['result']['data']))

async def open_tab(url, W, H, fixture=True):
    N='qa%d'%int(time.time()*1000)
    subprocess.run(['bhn','deepsurge','open','about:blank#'+N],capture_output=True)
    time.sleep(2)
    st=subprocess.run(['bhn','deepsurge','status'],capture_output=True,text=True).stdout
    port=[l.split()[1] for l in st.splitlines() if 'RUNNING' in l][-1]
    tabs=json.load(urllib.request.urlopen('http://127.0.0.1:%s/json/list'%port))
    tid=[t['id'] for t in tabs if N in t.get('url','')][0]
    ws=await websockets.connect('ws://127.0.0.1:%s/devtools/page/%s'%(port,tid),max_size=2**27)
    t=Tab(ws); t.port=port; t.tid=tid
    asyncio.ensure_future(t.pump())
    for d in ('Runtime','Log','Network','Page'): await t.cmd(d+'.enable')
    await t.cmd('Emulation.setDeviceMetricsOverride',{'width':W,'height':H,'deviceScaleFactor':1,'mobile':W<600})
    if fixture: await t.cmd('Page.addScriptToEvaluateOnNewDocument',{'source':FIXTURE})
    await t.cmd('Page.navigate',{'url':url})
    return t
async def close(t):
    await t.ws.close()
    try: urllib.request.urlopen('http://127.0.0.1:%s/json/close/%s'%(t.port,t.tid))
    except Exception as e: pass
