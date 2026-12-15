# Writeoff

Your dead memecoins are a deduction. Writeoff finds every losing bag in a Solana wallet, prices it at the exit Jupiter will actually pay today, offsets your realized gains, then sells the bags and closes the emptied token accounts in a single signing session. The token-account deposit (rent) comes back to the wallet, and a CSV receipt carries every transaction signature.

**Live:** https://writeoff-rho.vercel.app

## What it does

1. **Paste an address or connect Phantom, Solflare or Backpack.** Reading is open to any wallet. Signing needs the wallet you scanned.
2. **The ledger fills in.** Each held position shows the balance on-chain, CoinGecko's average cost, the cost basis, the live Jupiter exit in USDC, and the bookable loss.
3. **Gains fill themselves.** Writeoff reads this year's sells from CoinGecko, prices each against CoinGecko's average cost and prefills your realized gains, editable, with the method printed under the field. Pick your rate and it says in plain words how much the bags you ticked offset and what that saves.
4. **Share it.** `View share card` opens a PNG of the wallet's bookable loss, built from the live scan at `/api/og`, and `Share on X` posts it. The same wallet is also a Solana Action (a Blink): any Action-aware wallet or client can load `/api/actions/close-dust?account=<address>`, show the deposit waiting in empty token accounts and receive an unsigned transaction that closes them.
5. **Book it.** One Jupiter swap per sell with the token account closed in the same transaction, burn and close for bags with no route, and batched closes for empty accounts. Approve once, watch every transaction reach finalized, then the wallet is re-read from the chain to confirm the positions are gone.

The loss formula is fixed and visible on screen:

```
held            = on-chain balance (SPL and Token-2022)
cost basis      = held x CoinGecko average buy price
exit            = Jupiter quote for the full balance to USDC
bookable loss   = cost basis - exit      (rows where it is positive)
```

CoinGecko's own unrealized PnL is never shown as the loss. A row whose CoinGecko spot value and Jupiter exit disagree by more than 50% carries a **Thin exit** badge and starts unticked. Positions under $1 of basis are grouped as dust, and empty token accounts are grouped as reclaimable rent.

Wallets whose aggregate CoinGecko PnL passes $1,000,000 receive a **Not a retail wallet** stamp and no figures.

## Evidence

- 100 wallets sampled from live pump.fun trades at finalized slot 481,748,331, scanned through the live app: 10 hold losing bags, 17 bags in all, and 16 of them (94%) have a Jupiter exit. Priced at the real exit the sample books $320.20 of loss against $95.30 at CoinGecko's listed values. Three fresh samples the same morning pool to 72 of 78 losing bags with a buyer (92%). The calls and the raw runs are in `submission/NUMBERS.md` and `submission/wow-runs/`; `submission/wow.mjs` reproduces them.
- The bot wallet `MfDuWe...` reads $3.05B realized in CoinGecko and is stamped. The retail wallet `57CLUh...` returns 29 held losing positions, 27 with a Jupiter route and $1,647.48 of bookable loss, priced from 173 CoinGecko rows.
- 41 sell-and-close, burn-and-close and close-empty transactions built by the app for the `57CLUh...` wallet simulate clean on Solana mainnet at finalized slot 481,760,073 (`submission/simulate-batch.mjs`, signature verification off, fee payer is the scanned wallet).
- The Blink for the same wallet answers `GET` with its live deposit total and `POST` with an unsigned close transaction that simulates clean at finalized slot 481,760,117.
- `tests/scan.test.ts` re-reads CoinGecko, the RPC and Jupiter independently and checks every row. Skewing the formula turns it red; restoring it turns it green.
- `tests/no-key-leak.sh` greps every client asset of the deployed build for the CoinGecko key, the RPC key and the signing key. Planting a key in a static file turns it red.

## Who asked for it

Traders describe the need in their own words. On r/CryptoTax an adviser tells a memecoin trader: "If memecoins went to zero and you're still holding them, sell them or burn them this year. Realize the loss." On X, @degenparblo writes after Solana's rent cut: "old accounts auto refund? no how do you get it back? close the empty ones". The twelve named people, fifteen verbatim quotes and the direct alternatives, each read from its live page, live in `gtm/writeoff`.

## Screenshots

![Losing positions with the plan rail: bookable loss, gains filled in from CoinGecko, tax saved, deposit returned](docs/ledger.png)

![Review before you sign: every sale and account close, untickable per bag](docs/positions.png)

![A bot wallet refused by the retail gate](docs/bot-gate.png)

![Share card built from the live scan](docs/share-card.png)

![The Blink: a link that opens as a close-accounts transaction](docs/blink.jpg)

![The same ledger at 390 px](docs/mobile-390.png)

## How CoinGecko API is used

Writeoff reads sixteen CoinGecko Pro endpoints, grouped by the job each one does. Every call is made server side with the key in the `x-cg-pro-api-key` header, from the routes `app/api/scan`, `app/api/scan/gains`, `app/api/fx` and `app/api/bag/[mint]`. The key never reaches the browser.

**What the wallet paid, and whether it is retail (1 endpoint)**
- `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100&page=N` returns every token the wallet has traded with its average buy price, which sets the cost basis (held x average cost). Writeoff pages through up to five pages (500 positions) and prints how many of the wallet's positions it covered. The same response carries the realized and unrealized totals that drive the retail gate: an aggregate above $1,000,000 earns a Not a retail wallet stamp and no figures.

**What it holds, and what that is worth on paper (2 endpoints)**
- `GET /onchain/wallets/{address}/balances?networks=solana` supplies each held token's CoinGecko balance, cross-checked against the on-chain amount (a gap above 0.5% marks the row Balance unconfirmed and the on-chain amount is the one signed), and its `total_reserve_in_usd`, shown as the Pool figure and raising Thin exit when the reserve is under 5x the position's exit value.
- `GET /onchain/simple/networks/solana/token_price/{addresses}` gives the CoinGecko spot value of each held token, set against the Jupiter exit to raise the Thin exit badge.

**This year's realized gains (1 endpoint)**
- `GET /onchain/networks/solana/wallets/{address}/trades?from=&to=&per_page=300` returns every sell since 1 January in 29-day windows, followed by cursor. Each sell is priced against CoinGecko's average cost for the token, and the net prefills the gains field with the method printed under it. The same endpoint with `token=` finds the wallet's first buy of a bag for the post-mortem.

**Your own currency (3 endpoints)**
- `GET /exchange_rates` and `GET /simple/supported_vs_currencies` turn every figure into the holder's currency. The cross rate is the target currency's BTC rate over the USD BTC rate, the picker lists the fiat currencies CoinGecko supports, and the default follows the browser locale. Cost, exit, loss, offset and tax saved all convert, and the gains field is entered in that currency.
- `GET /simple/price?ids=solana&vs_currencies={fiat}` prices the returned deposit, so the rail reads `0.2124 SOL ≈ ₹1,099`.

**Market mood (2 endpoints)**
- `GET /global/fear_and_greed_chart?days=7` and `GET /global` put one line of context on the results page: the day's Fear and Greed reading with its seven-day bars, and the 24 hour move in total crypto market cap.

**Why it died (7 endpoints, one drawer per losing bag)**
- `GET /onchain/networks/solana/tokens/{address}/info`: freeze and mint authority, GeckoTerminal score, holder count.
- `GET /onchain/networks/solana/tokens/{address}/pools?include=dex`: the deepest pool and its reserve.
- `GET /onchain/networks/solana/pools/{pool}/liquidity_events?kind=remove`: the largest liquidity removal and its date.
- `GET /onchain/networks/solana/tokens/{address}/ohlcv/day`: the daily price chart drawn against the wallet's average cost.
- `GET /onchain/networks/solana/tokens/{address}/top_holders` and `/holders_chart?days=30`: top 10 concentration with the pool excluded, and the 30 day holder trend.
- `GET /onchain/networks/solana/tokens/{address}/trades`: the sell share of the last 24 hours.
- The drawer states the cause in one sentence computed from those numbers.

**CoinGecko data at work** is a panel under every scan that lists each CoinGecko endpoint the page called, with call count, median and slowest latency, response status and KB read, stamped with the Solana slot. `/api/scan` and `/api/scan/gains` return the timings of the calls they made.

Data by CoinGecko, linked in the footer of every page.

## How Solana is used

- **Holdings** come from `getParsedTokenAccountsByOwner` against both the Token program and Token-2022, so pump.fun era tokens on either program are priced.
- **Exits** are Jupiter `/quote` calls for the exact on-chain amount to USDC, then `/swap-instructions`. Writeoff composes those instructions with an SPL `closeAccount` into one versioned v0 transaction with address lookup tables, so selling a bag and reclaiming its rent are atomic.
- **Blink.** `app/api/actions/close-dust` follows the Solana Actions spec (`actions.json`, `X-Action-Version`, CORS). `GET` returns the action card with the live deposit total, `POST` builds an unsigned versioned transaction that closes up to twelve empty token accounts or burns and closes one dust position, and chains the next batch through `links.next`.
- **No-route bags** use `burnChecked` followed by `closeAccount`. Empty accounts are closed twelve to a transaction.
- **Signing** uses the Wallet Standard through `@solana/wallet-adapter-react` and `signAllTransactions`, one approval for the whole batch.
- **Settlement** is polled over `getSignatureStatuses` until `finalized`. Proceeds and rent are read back from `getTransaction` balances, and the wallet is re-scanned as the post-condition.
- **RPC** calls from the browser go through an allowlisted server proxy, so the RPC key stays server side.

## Setup

```bash
pnpm install
cp .env.example .env        # fill COINGECKO_API_KEY and SOLANA_RPC_URL
pnpm dev                    # http://localhost:3000
```

`.env.example`:

```
COINGECKO_API_KEY=
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

A dedicated RPC key (Helius free tier works) keeps wallet scans fast.

Verify:

```bash
pnpm test                                   # live-read integration test against BASE (default http://localhost:3111)
pnpm exec tsx tests/simulate.mts <wallet> <baseUrl>
pnpm build && tests/no-key-leak.sh
```

## Stack

Next.js app router, TypeScript, `@solana/web3.js`, `@solana/spl-token`, Solana wallet adapter, CoinGecko Pro API, Jupiter swap API.

---

Not tax advice.
