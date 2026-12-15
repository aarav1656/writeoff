# Numbers in the demo film

Every figure on screen carries the call that produced it. All reads happened on 2026-12-15 against the live deployment https://writeoff-rho.vercel.app. Dollar figures that come from live quotes move by cents between takes, so the voiceover rounds them and says "about".

## Wow number: 16 of 17 losing bags still have a buyer

Computed live by `submission/wow.mjs` at 2026-12-15T08:59:44Z (finalized Solana slot 481,748,331). The call, exactly as run: `N=100 node submission/wow.mjs` (raw result in `submission/wow.json`).

1. Sample: `getSignaturesForAddress` on the pump.fun program `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P` at finalized commitment, then `getTransaction` for each successful signature; the fee payer of each transaction is a trader wallet. 100 distinct wallets were drawn at random from the most recent trades.
2. Every wallet was scanned through the live app: `GET /api/scan?wallet=<address>`. That route reads CoinGecko `/onchain/wallets/{address}/pnl` for the average buy price, `/onchain/wallets/{address}/balances` for the holdings and pool reserve, `/onchain/simple/networks/solana/token_price/{addresses}` for the CoinGecko spot value, Solana RPC to cross-check the balances, and Jupiter `/quote` for the exit.
3. Result:

| Measure | Value |
|---|---|
| Wallets sampled | 100 |
| Stamped not retail (aggregate PnL above $1,000,000) | 13 |
| Nothing held under water | 28 |
| Priced, none losing | 49 |
| Wallets holding losing bags | 10 |
| Losing bags | 17 |
| Losing bags with a Jupiter exit | 16 (94%) |
| Cost basis (CoinGecko average cost x balance held) | $1,257.16 |
| Jupiter exit for the same balances | $936.97 |
| CoinGecko listed value of the same balances | $1,161.86 |
| Bookable loss at the Jupiter exit | $320.20 |
| Loss if priced at the CoinGecko listed value | $95.30 |
| Extra loss booked at the real exit | $224.90 |

Two more fresh samples of 100 the same morning, run with the same command (raw files in `submission/wow-runs/`):

| Run (UTC) | Slot | Wallets with losing bags | Losing bags | With a Jupiter exit | Thin-exit bags |
|---|---|---|---|---|---|
| 07:57 | 481,731,781 | 14 | 23 | 20 (87%) | 0 |
| 08:52 | 481,746,656 | 18 | 38 | 36 (95%) | 3 |
| 08:59 | 481,748,331 | 10 | 17 | 16 (94%) | 0 |
| Pooled | | 42 | 78 | 72 (92%) | 3 |

In the 08:52 run the 38 bags had CoinGecko listed values summing to $2,602.29 against a $590.38 cost basis, while Jupiter would pay $382.60; three of them were thin-pool bags, which the Thin exit badge flags.

## The protagonist wallet in the film

`57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d`, a heavy pump.fun trader and a published sample wallet in the app. It trades live, so each scene is read at its own moment. The figures on screen, read from the page:

- Row 1 (OTC): paid $496.54 (CoinGecko average cost x balance), Jupiter exit about $77, loss about $419.
- Totals at the take used for the gains scene: bookable loss $1,647.48 over 27 of 29 bags, gains field prefilled with 4194 by `GET /api/scan/gains?wallet=` (CoinGecko `/onchain/networks/solana/wallets/{address}/trades`, sells since 1 January costed at CoinGecko average cost, 1,921 sells counted), offset equal to the loss, tax saved $395.39 at 24%.
- Deposit locked in empty and dust token accounts: 0.17285 SOL in the Blink, 0.2047 SOL in the full plan (which also counts the accounts of the bags it sells).

## Batch dry run (the "41 of 41" card)

`node submission/simulate-batch.mjs 57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d` at 2026-12-15T09:37:11Z, finalized slot 481,760,073. It calls the live app's `POST /api/build` for every row and empty account, then `simulateTransaction` on Solana mainnet (signature verification off, recent blockhash replaced) for each returned transaction. Result: 41 transactions, all with `err = null` (`submission/batch-sim.json`). Nothing was sent.

## Share card and Blink

- Share card: `GET /api/og?wallet=57CLUh...` returns a 1200x630 PNG built from the live scan.
- Blink: `GET /api/actions/close-dust?account=57CLUh...` returned HTTP 200 with `X-Action-Version: 2.4`, title Writeoff, label Close accounts and "Deposit to reclaim: 0.17285 SOL." at 2026-12-15T09:37:17Z. `POST` with the account returned an unsigned transaction ("Close 12 empty accounts"); `simulateTransaction` on mainnet returned `err = null` at finalized slot 481,760,117 (the call is `curl -X POST` with `{"account": "<address>"}`). 0.17285 SOL at CoinGecko's $55.59 per SOL (`/simple/price?ids=solana`, read 2026-12-15T09:37Z) is $9.61.

## Bot gate

`GET /api/scan?wallet=MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa` returned `state: not_retail` with CoinGecko realized profit of about $3.05B (`/onchain/wallets/{address}/pnl`).

## Plan CSV

Downloaded from the page with the Download plan CSV button; the film shows the first rows exactly as the file contains them.
