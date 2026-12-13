import json, pathlib, re, urllib.parse, urllib.request

ENV = pathlib.Path('/Users/kamal/Desktop/revenue/solana/.env')
values = {}
for line in ENV.read_text().splitlines():
    match = re.match(r'^([A-Za-z_][A-Za-z0-9_]*)=(.*)$', line)
    if match:
        values[match.group(1)] = match.group(2).strip().strip('"\'')
CG = 'https://pro-api.coingecko.com/api/v3'
RPC = 'https://api.mainnet-beta.solana.com'
USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'

def get(url, headers=None, data=None):
    request = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.status, json.load(response)

def inspect(wallet, expected_mint):
    _, payload = get(f'{CG}/onchain/wallets/{wallet}/pnl?networks=solana&per_page=100', {'x-cg-pro-api-key': values['COINGECKO_API_KEY']})
    pnl = payload['data']['attributes']
    request = {'jsonrpc': '2.0', 'id': 1, 'method': 'getTokenAccountsByOwner', 'params': [wallet, {'programId': TOKEN_PROGRAM}, {'encoding': 'jsonParsed'}]}
    _, chain = get(RPC, {'content-type': 'application/json'}, json.dumps(request).encode())
    holdings = {item['account']['data']['parsed']['info']['mint']: item['account']['data']['parsed']['info']['tokenAmount'] for item in chain['result']['value']}
    row = next(item for item in pnl['token_stats'] if item['address'] == expected_mint)
    amount = holdings[expected_mint]
    assert int(amount['amount']) > 0 and float(row['unrealized_pnl_usd']) < 0
    quote_url = 'https://lite-api.jup.ag/swap/v1/quote?' + urllib.parse.urlencode({'inputMint': expected_mint, 'outputMint': USDC, 'amount': amount['amount'], 'slippageBps': 100})
    _, quote = get(quote_url)
    exit_usd = int(quote['outAmount']) / 1_000_000
    basis_usd = float(row['average_buy_price_usd']) * float(amount['uiAmount'])
    implied_loss = max(0, basis_usd - exit_usd)
    reported_loss = abs(float(row['unrealized_pnl_usd']))
    delta_pct = abs(implied_loss - reported_loss) / max(implied_loss, reported_loss, 0.01) * 100
    return {'wallet': wallet, 'mint': expected_mint, 'symbol': row.get('symbol'), 'held_ui': float(amount['uiAmount']), 'reported_loss_usd': reported_loss, 'balance_basis_usd': basis_usd, 'jupiter_exit_usd': exit_usd, 'quote_implied_loss_usd': implied_loss, 'disagreement_pct': delta_pct, 'routes': len(quote.get('routePlan', [])), 'decision': 'priced' if delta_pct <= 50 else 'unpriced'}

cases = [
    inspect('EvmBwMARfeuVFo6ZHn9Vu8ABJ4yv7Fjn4orJcWfSn7Km', 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm'),
    inspect('2ncgT2w2aFx8dkDNyn51NcnLLMDvW6JVed5nYCp9qKeb', '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv')
]
assert cases[0]['decision'] == 'priced', 'small retail WIF sample failed the 50% agreement gate'
assert cases[1]['decision'] == 'unpriced', 'held PENGU sample with a 100% disagreement passed the gate'
print(json.dumps({'gate_pct': 50, 'cases': cases, 'accepted': [cases[0]['decision']], 'rejected': [cases[1]['decision']]}))
