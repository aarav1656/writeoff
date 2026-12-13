Claim: 30 distinct wallets from recent WIF pool trades with trade sizes up to $10,000 produce a CoinGecko wallet PnL response, and a measured $1,000,000 wallet-total outlier screen rejects the known bot while retaining the known small retail wallet.

Verdict: CONFIRMED for generating candidate rows and screening the two measured wallet examples. The 30-wallet sample is not a representative retail population.

Measured: `python3 spikes/pnl-coverage/run.py` returned HTTP 200 for 30/30 wallets and 2,054 token rows total. Solana mainnet RPC balance joins found at least one currently held negative-PnL row in 14/30 wallets. Several PnL responses returned 100 rows while `total_tokens` was much larger, including 15,278, 313,414 and 267,284. `python3 spikes/pnl-coverage/run.py --gate-check` returned current data for the known retail wallet 7ShYsk3iXVinGd16KfHZP69iuyHhxi4AmU4EwVJFThy2 (12 rows, $347.42 realized, -$263.46 unrealized, accepted as review) and known bot wallet MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa (100 rows, 145 total, $3.056B realized, -$1.635B unrealized, rejected as unpriced). The negative and positive assertions are in the command and fail if either classification changes.

Negative case: removing the `$1,000,000` outlier predicate makes the bot decision `review`; the live-data assertion `checked['bot']['decision'] == 'unpriced'` fails. Current mainnet values are printed by the command, so the measured predicate result remains inspectable.

Caveat: the wallet-total threshold only distinguishes the measured extremes. It cannot label every bot or validate tax basis. CoinGecko PnL is lifetime average-cost data, and 100-row responses may be truncated. RPC-confirmed holdings are mandatory. Report lifetime unrealized PnL as a candidate signal, never as a tax-year deduction or verified harvest amount.

Blocks product: no, if candidate and quote values stay separately labelled and any wallet over the measured outlier threshold is unpriced. Sale execution still requires the other spikes.
