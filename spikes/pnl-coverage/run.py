import json, pathlib, re, urllib.parse, urllib.request
import sys

ENV = pathlib.Path('/Users/kamal/Desktop/revenue/solana/.env')
values = {}
for line in ENV.read_text().splitlines():
    match = re.match(r'^([A-Za-z_][A-Za-z0-9_]*)=(.*)$', line)
    if match:
        values[match.group(1)] = match.group(2).strip().strip('"\'')
key = values['COINGECKO_API_KEY']
base = 'https://pro-api.coingecko.com/api/v3'
headers = {'x-cg-pro-api-key': key, 'accept': 'application/json'}
OUTLIER_USD = 1_000_000

def is_outlier(attributes):
    return max(abs(float(attributes['total_realized_pnl_usd'])), abs(float(attributes['total_unrealized_pnl_usd']))) > OUTLIER_USD

def get(url, headers=headers):
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=35) as response:
        return response.status, json.load(response)

if '--gate-check' in sys.argv:
    wallets = {'retail': '7ShYsk3iXVinGd16KfHZP69iuyHhxi4AmU4EwVJFThy2', 'bot': 'MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa'}
    checked = {}
    for label, wallet in wallets.items():
        status, payload = get(base + f'/onchain/wallets/{wallet}/pnl?networks=solana&per_page=100')
        attrs = payload['data']['attributes']
        checked[label] = {'status': status, 'rows': len(attrs['token_stats']), 'total_tokens': attrs['total_tokens'], 'realized_usd': float(attrs['total_realized_pnl_usd']), 'unrealized_usd': float(attrs['total_unrealized_pnl_usd']), 'decision': 'unpriced' if is_outlier(attrs) else 'review'}
    assert checked['retail']['decision'] == 'review'
    assert checked['bot']['decision'] == 'unpriced'
    print(json.dumps({'threshold_usd': OUTLIER_USD, 'selected': checked, 'rejected': checked['bot']['decision'], 'accepted': checked['retail']['decision']}))
    raise SystemExit(0)

_, search = get(base + '/onchain/search/pools?query=WIF&network=solana')
pool = search['data'][0]['attributes']['address']
_, trades = get(base + f'/onchain/networks/solana/pools/{pool}/trades')
wallets = []
for trade in trades['data']:
    a = trade['attributes']
    wallet = a.get('tx_from_address')
    if wallet and wallet not in wallets and float(a.get('volume_in_usd') or 0) <= 10000:
        wallets.append(wallet)
    if len(wallets) == 30:
        break
if len(wallets) < 30:
    raise SystemExit(f'Only found {len(wallets)} distinct small-trade wallets')

rpc = 'https://api.mainnet-beta.solana.com'
results = []
for wallet in wallets:
    status, payload = get(base + f'/onchain/wallets/{wallet}/pnl?networks=solana&per_page=100')
    data = payload.get('data', {})
    attrs = data.get('attributes', {})
    rows = attrs.get('token_stats', [])
    negative = [r for r in rows if r.get('unrealized_pnl_usd') is not None and float(r['unrealized_pnl_usd']) < 0]
    suspect = [r for r in negative if r.get('total_buy_usd') is None or abs(float(r['unrealized_pnl_usd'])) > float(r['total_buy_usd'])]
    request = urllib.request.Request(rpc, data=json.dumps({'jsonrpc':'2.0','id':1,'method':'getTokenAccountsByOwner','params':[wallet,{'programId':'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'},{'encoding':'jsonParsed'}]}).encode(), headers={'content-type':'application/json'})
    with urllib.request.urlopen(request, timeout=35) as response:
        rpc_status = response.status
        chain = json.load(response)
    balances = {entry['account']['data']['parsed']['info']['mint']:float(entry['account']['data']['parsed']['info']['tokenAmount']['uiAmount'] or 0) for entry in chain.get('result',{}).get('value',[])}
    held = [r for r in negative if balances.get(r.get('address'),0)>0]
    results.append({'status':status,'wallet':wallet,'rows':len(rows),'total_tokens':attrs.get('total_tokens'),'negative':len(negative),'suspect':len(suspect),'held_losers':len(held),'held':held})

passed = sum(not r['suspect'] for r in results)
print(json.dumps({'pool':pool,'trades_scanned':len(trades['data']),'wallets':len(results),'pnl_200':sum(r['status']==200 for r in results),'wallets_with_rows':sum(r['rows']>0 for r in results),'wallets_with_held_losers':sum(r['held_losers']>0 for r in results),'rows_returned':sum(r['rows'] for r in results),'loss_rows':sum(r['negative'] for r in results),'suspect_loss_rows':sum(r['suspect'] for r in results),'gate_pass_wallets':passed,'gate_pass_rate_pct':round(100*passed/len(results),1),'results':[{k:v for k,v in r.items() if k!='held'} for r in results]},separators=(',',':')))
