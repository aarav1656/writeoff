# Writeoff: submission answers

## Project name
Writeoff

## One-line pitch
Writeoff sells your underwater memecoins at the price Jupiter will really pay, books the loss against your gains, and closes the empty token accounts, with one approval.

## Links
- Live app: https://writeoff-rho.vercel.app
- Code: https://github.com/kamalbuilds/writeoff
- Demo film: submission/demo.mp4 (2 min 35 s)
- Numbers behind the film: submission/NUMBERS.md

## Who asked for it
Traders say it in their own words. On r/CryptoTax an adviser tells a memecoin trader: "If memecoins went to zero and you're still holding them, sell them or burn them this year. Realize the loss." On X, @degenparblo writes after Solana's rent cut: "old accounts auto refund? no how do you get it back? close the empty ones". Writeoff is that advice and that close, in one approval. Twelve named people, fifteen verbatim quotes and the direct alternatives, each read from its live page, are in gtm/writeoff.

## What the project does
Paste any Solana address. Writeoff finds every losing memecoin bag in the wallet, shows what the wallet paid and what Jupiter will pay for the bag this second, and totals the loss you can book before the year closes. Enter this year's realized gains and a tax rate to see the offset and the tax saved. To book it, the wallet owner approves once and Writeoff sends one transaction per bag, each selling the bag and closing its emptied token account so the small deposit returns to the wallet. A CSV receipt lists every transaction signature.

Measured on a fresh sample of 100 pump.fun trader wallets: 36 hold losing bags, 50 bags in all, and 48 of them (96%) have a Jupiter exit right now. Priced at the real exit the sample books $52.53 more loss than CoinGecko's listed values show ($1,331.25 against $1,278.72).

## What role the CoinGecko API plays
CoinGecko is the source of what every wallet paid, and the retail gate.

- `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100&page=N` returns each token's average buy price. Cost basis is that price times the balance the wallet holds on chain. Writeoff pages through up to five pages (500 positions) and reports how many positions it covered.
- The same response carries realized and unrealized totals. A wallet whose aggregate passes $1,000,000 is stamped "Not a retail wallet" and gets no figures; the measured bot wallet reads $3.06B realized.
- `GET /onchain/simple/networks/solana/token_price/{addresses}` gives the CoinGecko spot value of each held token. It is compared with the Jupiter exit, and a gap above 50% raises a Thin exit badge and unticks the row.
- Every call runs server side with the Pro key in `x-cg-pro-api-key`; a leak check greps every client asset of the deployed build for the key and finds none. Data by CoinGecko is linked in the footer of every page.

## How the project uses Solana
- Holdings: `getParsedTokenAccountsByOwner` against the Token program and Token-2022, so pump.fun era tokens on either program are priced.
- Exits: Jupiter `/quote` for the exact on-chain amount to USDC, then `/swap-instructions`. Writeoff composes them with an SPL `closeAccount` into one versioned v0 transaction with address lookup tables, so selling a bag and reclaiming its rent are atomic.
- Bags with no route use `burnChecked` then `closeAccount`; empty accounts are closed twelve to a transaction.
- Signing: Wallet Standard through `@solana/wallet-adapter-react` and `signAllTransactions`, one approval for the whole batch.
- Settlement: `getSignatureStatuses` polled to `finalized`, proceeds and rent read back from `getTransaction` balances, then the wallet is re-read from the chain as the post-condition.
- Evidence: the six transactions built for the film's wallet all simulate clean on Solana mainnet (finalized slot 481,320,445).

## Team X handles
@kamalbuilds

## Feedback on building with the CoinGecko API
What worked: one header for auth, a single wallet endpoint that returns a per-token average buy price, and consistent 200 responses (30 of 30 sampled trader wallets answered on the first call). The on-chain spot price endpoint made a second opinion on every exit cheap to add.

What would make the next app better:
1. **The 100-row page cap.** `per_page` tops out at 100 and the first page of a busy wallet looks complete. `total_tokens` is the only hint that more rows exist, so an app that stops at page one silently misses positions. A `has_more` flag, or a `next_page` value in the response, would make the loop obvious.
2. **Bot and MEV wallets.** Wallets that trade for a living share the endpoint with retail wallets: one sampled wallet reports $3.06B realized across 145 tokens. We gate on an aggregate-PnL threshold we chose ourselves. A wallet-level label or a bot score in the response would let every consumer app draw the same line.
3. **Average-cost basis only.** Every figure is lifetime average cost. Tax losses are per lot and per year, so apps need either per-trade rows (token, side, amount, price, timestamp) or a `from`/`to` window on the PnL endpoint. That one addition turns a loss estimate into a year-end schedule.
4. **Holdings are not in the PnL response.** A position's remaining balance has to be read from the chain, and a token the wallet bought and fully sold still appears. A `still_held` amount per token would remove a round of RPC calls.
5. **Spot value for illiquid tokens.** For thin pump.fun tokens the CoinGecko spot value sits above what Jupiter pays (about 2% in aggregate across our 50-bag sample). A liquidity or price-impact field next to the price would let apps flag exits that cannot be filled at that value.
