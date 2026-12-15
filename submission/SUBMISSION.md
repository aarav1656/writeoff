# Writeoff: submission answers

## Project name
Writeoff

## One-line pitch
Writeoff sells your underwater memecoins at the price Jupiter will really pay, books the loss against your gains, and closes the empty token accounts, with one approval.

## Links
- Live app: https://writeoff-rho.vercel.app
- Code: https://github.com/kamalbuilds/writeoff
- Demo film: submission/demo.mp4 (2 min 48 s)
- Numbers behind the film: submission/NUMBERS.md

## Who asked for it
Traders say it in their own words. On r/CryptoTax an adviser tells a memecoin trader: "If memecoins went to zero and you're still holding them, sell them or burn them this year. Realize the loss." On X, @degenparblo writes after Solana's rent cut: "old accounts auto refund? no how do you get it back? close the empty ones". Writeoff is that advice and that close, in one approval. Twelve named people, fifteen verbatim quotes and the direct alternatives, each read from its live page, are in gtm/writeoff.

## What the project does
Paste any Solana address. Writeoff finds every losing memecoin bag in the wallet, shows what the wallet paid and what Jupiter will pay for the bag this second, and totals the loss you can book before the year closes. The realized gains for the year fill in by themselves from CoinGecko's wallet trades; pick a tax rate and the page says in plain words how much the sale offsets and what it saves. To book it, the wallet owner approves once and Writeoff sends one transaction per bag, each selling the bag and closing its emptied token account so the small deposit returns to the wallet. A CSV receipt lists every transaction signature. Every result also has a share card (a PNG of the wallet's bookable loss) and a Blink, a Solana Action link that opens as a close-accounts transaction in any compatible wallet.

Measured on a fresh sample of 100 recent pump.fun trader wallets: 10 hold losing bags, 17 bags in all, and 16 of them (94%) have a Jupiter exit right now. Priced at the real exit the sample books $320.20 of loss against $95.30 at CoinGecko's listed values. Three fresh samples the same morning pool to 72 of 78 losing bags with a buyer (92%).

## What role the CoinGecko API plays
CoinGecko is the data layer of Writeoff. Sixteen Pro endpoints, all read server side with the key in `x-cg-pro-api-key`, answer six questions about a wallet. Each scan also prints a "CoinGecko data at work" panel with the call count, median and slowest latency and status of every endpoint it used.

**What did the wallet pay, and is it retail? (1)**
- `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100&page=N` returns each token's average buy price. Cost basis is that price times the balance held on chain, paged up to 500 positions with the coverage printed. The same response carries realized and unrealized totals: a wallet above $1,000,000 aggregate is stamped "Not a retail wallet" and gets no figures (the measured bot reads $3.06B realized).

**What does it hold, and what is it worth on paper? (2)**
- `GET /onchain/wallets/{address}/balances?networks=solana` supplies each held token's CoinGecko balance and `total_reserve_in_usd`. The balance is cross-checked against the chain (a gap above 0.5% marks the row Balance unconfirmed and the chain amount is the one signed) and the reserve is shown beside every exit; on the film's wallet 37 balance rows covered 38 holdings with none unconfirmed.
- `GET /onchain/simple/networks/solana/token_price/{addresses}` gives the spot value of each held token. It is set against the Jupiter exit, and a gap above 50% raises a Thin exit badge and unticks the row.

**What are this year's realized gains? (1)**
- `GET /onchain/networks/solana/wallets/{address}/trades?from=&to=&per_page=300` returns every sell since 1 January in 29-day windows. Each sell is priced against CoinGecko's average cost and the net prefills the gains field, with the method printed under it. With `token=` the same endpoint finds the wallet's first buy of a bag.

**What is it in my currency? (3)**
- `GET /exchange_rates` and `GET /simple/supported_vs_currencies` convert every figure, the picker lists the fiat currencies CoinGecko supports, and the default follows the browser locale.
- `GET /simple/price?ids=solana&vs_currencies={fiat}` prices the returned deposit in that currency.

**What is the market doing? (2)**
- `GET /global/fear_and_greed_chart?days=7` and `GET /global` add the day's Fear and Greed reading with its seven-day bars and the 24 hour move in total crypto market cap.

**Why did each bag die? (7)**
- Every losing position opens a "Why it died" drawer built only from CoinGecko onchain data: `/onchain/networks/solana/tokens/{address}/info` (freeze and mint authority, GeckoTerminal score, holders), `/tokens/{address}/pools` (deepest pool and reserve), `/pools/{pool}/liquidity_events?kind=remove` (the largest liquidity removal), `/tokens/{address}/ohlcv/day` (daily price against the wallet's average cost), `/tokens/{address}/top_holders` and `/holders_chart` (top 10 concentration and the 30 day holder trend) and `/tokens/{address}/trades` (the sell share of the last 24 hours). The verdict is one sentence computed from those numbers.

A leak check greps every client asset of the deployed build for the key and finds none. Data by CoinGecko is linked in the footer of every page.

## How the project uses Solana
- Holdings: CoinGecko's wallet balances, cross-checked with `getParsedTokenAccountsByOwner` against the Token program and Token-2022, so pump.fun era tokens on either program are priced.
- Exits: Jupiter `/quote` for the exact on-chain amount to USDC, then `/swap-instructions`. Writeoff composes them with an SPL `closeAccount` into one versioned v0 transaction with address lookup tables, so selling a bag and reclaiming its rent are atomic.
- Bags with no route use `burnChecked` then `closeAccount`; empty accounts are closed twelve to a transaction.
- Signing: Wallet Standard through `@solana/wallet-adapter-react` and `signAllTransactions`, one approval for the whole batch.
- Settlement: `getSignatureStatuses` polled to `finalized`, proceeds and rent read back from `getTransaction` balances, then the wallet is re-read from the chain as the post-condition.
- Blink: `/api/actions/close-dust` implements the Solana Actions spec. `GET` returns the card with the live deposit total, `POST` returns an unsigned versioned transaction that closes up to twelve empty token accounts, and `links.next` chains the following batch.
- Evidence: the 41 transactions built for the film's wallet all simulate clean on Solana mainnet (finalized slot 481,760,073), and the Blink's transaction simulates clean at slot 481,760,117.

## Team X handles
@kamalbuilds

## Feedback on building with the CoinGecko API
What worked: one header for auth, a single wallet endpoint that returns a per-token average buy price, and consistent 200 responses (30 of 30 sampled trader wallets answered on the first call). The on-chain spot price endpoint made a second opinion on every exit cheap to add.

What would make the next app better:
1. **The 100-row page cap.** `per_page` tops out at 100 and the first page of a busy wallet looks complete. `total_tokens` is the only hint that more rows exist, so an app that stops at page one silently misses positions. A `has_more` flag, or a `next_page` value in the response, would make the loop obvious.
2. **Bot and MEV wallets.** Wallets that trade for a living share the endpoint with retail wallets: one sampled wallet reports $3.06B realized across 145 tokens. We gate on an aggregate-PnL threshold we chose ourselves. A wallet-level label or a bot score in the response would let every consumer app draw the same line.
3. **Average-cost basis only.** Every figure is lifetime average cost. Tax losses are per lot and per year, so apps need either per-trade rows (token, side, amount, price, timestamp) or a `from`/`to` window on the PnL endpoint. That one addition turns a loss estimate into a year-end schedule.
4. **The balances endpoint is the right shape.** One call returned 37 balance rows for a 38-holding wallet and matched the chain on every row we compared. A block height or `last_updated` next to each balance would let an app say how fresh the amount is, so it can decide between the CoinGecko figure and an RPC read without guessing.
5. **Spot value for illiquid tokens.** For thin pump.fun tokens the CoinGecko spot value sits above what Jupiter pays: across our 17-bag sample the listed values sum to $1,161.86 against a $936.97 exit. `total_reserve_in_usd` from the balances endpoint is the field that makes that visible, and we flag a thin pool from it; the same field in the price endpoint would save a call.
6. **Trades windows.** `/onchain/networks/solana/wallets/{address}/trades` needs `from` and `to` together and caps a window at 30 days; the `/onchain/wallets/{address}/trades?networks=solana` form returns 404. A wallet with 4,248 trades this year took six parallel windows. A `since` cursor without the window rule would make a year-to-date read one call.
