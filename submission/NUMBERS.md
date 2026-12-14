# Numbers in the demo film

Every figure on screen carries the call that produced it. All reads happened on 2026-12-14 against the live deployment https://writeoff-rho.vercel.app.

## Wow number: 48 of 50 losing bags still have a buyer

Computed live by `submission/wow.mjs` at 2026-12-14T06:51:01.454Z (finalized Solana slot 481,314,939).

Call, exactly as run: `N=100 node submission/wow.mjs` (raw result in `submission/wow.json`).

1. Sample: `getSignaturesForAddress` on the pump.fun program `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P` at finalized commitment, then `getTransaction` for each successful signature; the fee payer of each transaction is a trader wallet. 100 distinct wallets were drawn at random from the most recent trades.
2. Every wallet was scanned through the live app: `GET /api/scan?wallet=<address>`. That route reads CoinGecko `/onchain/wallets/{address}/pnl` for the average buy price, `/onchain/simple/networks/solana/token_price/{addresses}` for the CoinGecko spot value, Solana RPC for the balances actually held, and Jupiter `/quote` for the exit.
3. Pooled result:

| Measure | Value |
|---|---|
| Wallets sampled | 100 |
| Stamped not retail (aggregate PnL above $1,000,000) | 16 |
| Nothing held (no CoinGecko positions) | 16 |
| Priced end to end | 68 |
| Priced wallets that hold losing bags | 36 |
| Losing bags | 50 |
| Losing bags with a Jupiter exit | 48 (96%) |
| Cost basis (CoinGecko average cost x balance held) | $3,903.93 |
| Jupiter exit for the same balances | $2,572.69 |
| CoinGecko spot value of the same balances | $2,625.21 |
| Bookable loss at the Jupiter exit | $1,331.25 |
| Loss if priced at CoinGecko spot value | $1,278.72 |
| Extra loss at the real exit | $52.52 |
| Largest single wallet | $1,030.57 |
| Median wallet | $2.63 |

Re-running draws a fresh sample. An earlier run the same morning (80 wallets, slot 481,313,555, 06:44 UTC) gave 82 of 84 bags with an exit (98%) over 24 wallets, with $8,630.46 bookable at the exit against $8,325.47 at CoinGecko spot.

## The protagonist wallet in the film

`HPHGUYJnZ42QtDLXj58PRHY3fC84bgTeJA6GCF4L7XwT`, one of the sampled wallets. Six losing bags. The film records several live scans of it; the figures on screen are each read from the page at that moment:

- Row 1 (TBB): paid $338.88 (CoinGecko average cost x balance), Jupiter exit about $77.5, loss about $261.4.
- Totals: paid $655.48, exit about $272, bookable loss about $383 (the exit moves a few cents between scans).
- With $2,000 of realized gains at a 24% rate: offset equals the loss, estimated tax saved about $92 (24% of the offset).
- Reclaimable token-account rent: 4,552,600 lamports (0.0046 SOL).

## Batch dry run (the "6 of 6" card)

`node submission/simulate-batch.mjs HPHGUYJnZ42QtDLXj58PRHY3fC84bgTeJA6GCF4L7XwT` at 2026-12-14T07:07:34.763Z, finalized slot 481,320,445. It calls the live app's `POST /api/build` for the six bags, then `simulateTransaction` on Solana mainnet (signature verification off, recent blockhash replaced) for each returned transaction. Result: 6 transactions, all with `err = null` (`submission/batch-sim.json`). Nothing was sent.

## Bot gate

`GET /api/scan?wallet=MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa` returned `state: not_retail` with CoinGecko realized profit of about $3.06B (`/onchain/wallets/{address}/pnl`).

## Plan CSV

Downloaded from the page with the Download plan CSV button; the film shows the rows exactly as the file contains them.
