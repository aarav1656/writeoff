# run inside bh-multi (browser-harness namespace): exec(open(this).read()); then call seg_*()
import os, json, time, base64, math
exec(open('/Users/kamal/Desktop/revenue/solana/writeoff/.progress/video/v3/lib.py').read())
APP = os.environ.get('CAP_APP') or globals().get('CAP_APP') or 'https://writeoff-rho.vercel.app/'
FR4 = '/Users/kamal/Desktop/revenue/solana/writeoff/.progress/video/frames/'
class Rec4(Rec):
    def __init__(s, name):
        s.dir = FR4 + 'v5-live-' + name + '/'
        os.system('rm -rf ' + s.dir + ' && mkdir -p ' + s.dir)
        s.n = 0; s.clk = 0.0; s.log = []; s.last = None
def usd_fresh():
    fresh(APP); js("localStorage.setItem('writeoff.currency','USD')"); goto_url(APP); wait_for_load(); time.sleep(1.2); setup_view(); js(INJECT)
def ready_scan(addr):
    usd_fresh()
    set_input('#wallet-big', addr)
    time.sleep(0.4)
    js("document.querySelector('.start-form button').click()")
    for _ in range(90):
        if js("(document.body.innerText.includes('Losing positions')&&!document.body.innerText.includes('Reading'))||document.body.innerText.includes('Not a retail')"): break
        time.sleep(0.5)
    for _ in range(90):
        if js("(()=>{const i=document.querySelector('#gains');return !i||i.value!==''||document.body.innerText.includes('Not a retail')})()"): break
        time.sleep(0.5)
    js("""(()=>{const tr=Array.from(document.querySelectorAll('tbody tr')).find(r=>r.innerText.trim().split('\\n')[0]==='bob');const cb=tr&&tr.querySelector('input[type=checkbox]');if(cb&&cb.checked)cb.click()})()""")
    time.sleep(1.2); js("scrollTo(0,0)"); js(INJECT)
def hold(R, secs):
    n = int(secs * FPS)
    c = cur_load()
    for k in range(n):
        try: js("window.__mv(%f,%f)" % (c['x'] + 4 * math.sin(k / 18.0), c['y'] + 3 * math.cos(k / 23.0)))
        except Exception: pass
        R.step()
def seg_scan():
    # home -> paste -> scan -> result, real time slowed where the app is thinking
    usd_fresh(); R = Rec4('scan')
    hold(R, 1.0)
    x, y = center('document.querySelector("#wallet-big")'); mv(R, x, y, 0.8); click(R, x, y)
    set_input('#wallet-big', W_ADDR); R.step(10)
    bx, by = center('document.querySelector(".start-form button")'); mv(R, bx, by, 0.6); click(R, bx, by)
    R.real_wait("document.body.innerText.includes('Losing positions')&&!document.body.innerText.includes('Reading')", 60, 0.3)
    R.real_wait("(()=>{const i=document.querySelector('#gains');return !i||i.value!==''})()", 40, 0.3)
    js("""(()=>{const tr=Array.from(document.querySelectorAll('tbody tr')).find(r=>r.innerText.trim().split('\\n')[0]==='bob');const cb=tr&&tr.querySelector('input[type=checkbox]');if(cb&&cb.checked)cb.click()})()""")
    hold(R, 2.0); R.finish(R.clk)
def seg_pm(sym_index=0):
    ready_scan(W_ADDR); R = Rec4('pm')
    hold(R, 1.0)
    btn = 'document.querySelectorAll(".pm-open")[%d]' % sym_index
    x, y = center(btn); mv(R, x, y, 1.0); click(R, x, y)
    R.real_wait("!!document.querySelector('.pm-verdict')", 45, 0.3)
    hold(R, 1.4)
    js("window.__annAdd(document.querySelector('.pm-verdict'),'The verdict, from CoinGecko onchain data','below')"); hold(R, 2.4); js("window.__annClear()")
    js("window.__annAdd(document.querySelector('.pm-chart-wrap'),'Price from the first buy, with your cost line','below')"); hold(R, 2.4); js("window.__annClear()")
    js("window.__annAdd(document.querySelector('.pm-list'),'Security, liquidity, holders, sell pressure','below')"); hold(R, 2.6); js("window.__annClear()")
    R.finish(R.clk)
def seg_cur(cur='EUR'):
    ready_scan(W_ADDR); R = Rec4('cur')
    hold(R, 0.8)
    x, y = center('document.querySelector("select.cur-select")'); mv(R, x, y, 0.9); click(R, x, y)
    js("(()=>{const s=document.querySelector('select.cur-select');const set=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;set.call(s,%s);s.dispatchEvent(new Event('change',{bubbles:true}))})()" % json.dumps(cur))
    R.real_wait("document.body.innerText.includes('\u20ac')", 20, 0.3)
    hold(R, 1.0)
    js("window.__annAdd(document.querySelector('.mood'),'Market mood, from CoinGecko','below')"); hold(R, 2.2); js("window.__annClear()")
    js("document.querySelector('details.receipt').scrollIntoView({block:'center'})"); R.step(15)
    sx, sy = center('document.querySelector("details.receipt summary")'); mv(R, sx, sy, 0.8); click(R, sx, sy)
    R.step(10)
    scroll_to(R, js('document.documentElement.scrollHeight')-js('innerHeight'), 1.2)
    hold(R, 4.5)
    R.finish(R.clk)

def find_ann(expr, label, pos='below', secs=2.4, R=None):
    js("window.__annAdd(%s,%s,%s)" % (expr, json.dumps(label), json.dumps(pos))); hold(R, secs); js("window.__annClear()")
def seg_rows():
    ready_scan(W_ADDR); R = Rec4('rows')
    hold(R, 0.8)
    tds = 'document.querySelector("tbody tr").querySelectorAll("td")'
    x, y = center(tds + '[3]'); mv(R, x + 20, y, 0.9)
    find_ann(tds + '[3]', 'Paid, from CoinGecko', 'above', 2.4, R)
    x, y = center(tds + '[4]'); mv(R, x + 10, y, 0.7)
    find_ann(tds + '[4]', 'Jupiter pays, right now', 'above', 2.4, R)
    x, y = center(tds + '[6]'); mv(R, x - 20, y, 0.7)
    find_ann(tds + '[6]', 'The gap is the loss', 'above', 2.6, R)
    hold(R, 0.8); R.finish(R.clk)
def seg_gains():
    ready_scan(W_ADDR); R = Rec4('gains')
    hold(R, 0.8)
    scroll_to(R, 230, 0.9)
    x, y = center('document.querySelector("#gains")'); mv(R, x, y, 0.9)
    find_ann('document.querySelector("#gains")', 'Filled in from CoinGecko', 'above', 3.4, R)
    kv = lambda t: 'Array.from(document.querySelectorAll(".kv")).find(e=>e.textContent.startsWith("%s"))' % t
    x, y = center(kv('Offset against gains')); mv(R, x, y, 0.8)
    find_ann(kv('Offset against gains'), 'Losses offset the gains', 'above', 2.6, R)
    x, y = center(kv('Estimated tax saved')); mv(R, x, y, 0.6)
    find_ann(kv('Estimated tax saved'), 'Tax saved', 'above', 3.0, R)
    x, y = center(kv('Deposit returned')); mv(R, x, y, 0.6)
    find_ann(kv('Deposit returned'), 'Deposits come back', 'above', 2.6, R)
    R.finish(R.clk)
def seg_bot():
    usd_fresh(); R = Rec4('bot')
    hold(R, 0.8)
    x, y = center('document.querySelector("#wallet-big")'); mv(R, x, y, 0.8); click(R, x, y)
    set_input('#wallet-big', BOT_ADDR); R.step(10)
    bx, by = center('document.querySelector(".start-form button")'); mv(R, bx, by, 0.6); click(R, bx, by)
    R.real_wait("document.body.innerText.includes('Not a retail')", 60, 0.3)
    hold(R, 1.2)
    js("(()=>{const e=Array.from(document.querySelectorAll('*')).find(x=>x.children.length===0&&/Not a retail/i.test(x.textContent));window.__stamp=e})()")
    find_ann('window.__stamp', 'No retail trader makes this much', 'below', 3.0, R)
    hold(R, 2.0); R.finish(R.clk)
def seg_review():
    ready_scan(W_ADDR); R = Rec4('review')
    hold(R, 0.6)
    bx, by = center('Array.from(document.querySelectorAll("button")).find(b=>/Book|Connect wallet/.test(b.textContent))'); mv(R, bx, by, 0.9)
    js("document.querySelector('dialog').showModal()")
    hold(R, 1.2)
    find_ann('document.querySelector(".dlg-list")', 'Every sale and every deposit, before you sign', 'below', 3.0, R)
    hold(R, 2.4); R.finish(R.clk)
def seg_share():
    ready_scan(W_ADDR); R = Rec4('share')
    hold(R, 0.6)
    bx, by = center('Array.from(document.querySelectorAll("a")).find(b=>/View share card/.test(b.textContent))'); mv(R, bx, by, 0.9); click(R, bx, by)
    js("""(()=>{const w=new URLSearchParams(location.search).get('wallet')||'%s';const o=document.createElement('div');o.id='__share';o.style.cssText='position:fixed;inset:0;background:rgba(5,6,8,.86);z-index:2147482000;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px';o.innerHTML='<img id=__shimg src="/api/og?wallet=%s" style="width:900px;border-radius:14px;border:1px solid #2f3640"><div style="color:#8a93a0;font:500 16px var(--f-sans),sans-serif">The share card, a live PNG from /api/og</div>';document.body.append(o)})()""" % (W_ADDR, W_ADDR))
    R.real_wait("(()=>{const i=document.getElementById('__shimg');return !!i&&i.complete&&i.naturalWidth>0})()", 30, 0.3)
    hold(R, 4.5); R.finish(R.clk)

def probe_nums():
    ready_scan(W_ADDR)
    out = js("""(()=>{const kv=n=>{const e=Array.from(document.querySelectorAll('.kv')).find(x=>x.textContent.startsWith(n));return e?e.querySelector('b').textContent:null};
    const tds=document.querySelector('tbody tr').querySelectorAll('td');
    return JSON.stringify({tax:kv('Estimated tax saved'),dep:kv('Deposit returned'),off:kv('Offset against gains'),sub:(document.querySelector('.rail-sub')||{}).textContent,paid1:tds[3].innerText,exit1:tds[4].innerText,loss1:tds[6].innerText,gains:document.querySelector('#gains').value,hdr:(document.querySelector('.rail')||{}).innerText.slice(0,200),idrow:document.body.innerText.match(/\\d+ tokens held[^\\n]*/)[0],sells:(document.body.innerText.match(/[\\d,]+ sells counted/)||[''])[0],rows:document.querySelectorAll('tbody tr').length})})()""")
    print('PROBE', out)
