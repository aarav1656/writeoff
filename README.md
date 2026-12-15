# Writeoff

Your dead memecoins are a deduction. Writeoff finds every losing bag in a Solana wallet, prices it at the exit Jupiter will actually pay today, offsets your realized gains, then sells the bags and closes the emptied token accounts in a single signing session. Rent comes back to the wallet, and a CSV receipt carries every transaction signature.

**Live:** https://writeoff-rho.vercel.app

## What it does

1. **Paste an address or connect Phantom, Solflare or Backpack.** Reading is open to any wallet. Signing needs the wallet you scanned.
2. **The ledger fills in.** Each held position shows the balance on-chain, CoinGecko's average cost, the cost basis, the live Jupiter exit in USDC, and the bookable loss.
3. **Gains fill themselves.** Writeoff reads this year's sells from CoinGecko, prices each against CoinGecko's average cost and prefills your realized gains, editable, with the method printed under the field. Pick your rate and it says in plain words how much the bags you ticked offset and what that saves.
4. **Book it.** One Jupiter swap per sell with the token account closed in the same transaction, burn and close for bags with no route, and batched closes for empty accounts. Approve once, watch every transaction reach finalized, then the wallet is re-read from the chain to confirm the positions are gone.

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

- 100 wallets sampled from live pump.fun trades at finalized slot 481,314,939: 68 priced end to end, 16 stamped as not retail by the PnL gate. Of the 50 losing bags found, 48 (96%) have a Jupiter exit, and the real exit books $52.52 more loss than CoinGecko spot values show. The call and the sample are in `submission/NUMBERS.md`; `submission/wow.mjs` reproduces it.
- The bot wallet `MfDuWe...` reads $3.06B realized in CoinGecko and is stamped. The retail wallet `57CLUh...` returns 18 held losing positions with $1,251.07 of bookable loss across 157 CoinGecko rows.
- 34 sell-and-close, burn-and-close and close-empty transactions built by the app for four sampled retail wallets simulate clean on Solana mainnet (`tests/simulate.mts`, signature verification off, fee payer is the sampled wallet).
- `tests/scan.test.ts` re-reads CoinGecko, the RPC and Jupiter independently and checks every row. Skewing the formula turns it red; restoring it turns it green.
- `tests/no-key-leak.sh` greps every client asset of the deployed build for the CoinGecko key, the RPC key and the signing key. Planting a key in a static file turns it red.

## Who asked for it

Traders describe the need in their own words. On r/CryptoTax an adviser tells a memecoin trader: "If memecoins went to zero and you're still holding them, sell them or burn them this year. Realize the loss." On X, @degenparblo writes after Solana's rent cut: "old accounts auto refund? no how do you get it back? close the empty ones". The twelve named people, fifteen verbatim quotes and the direct alternatives, each read from its live page, live in `gtm/writeoff`.

## Screenshots

![Losing positions with the plan rail: bookable loss, offset against gains, tax saved, rent returned](docs/ledger.png)

![Review before you sign: every sale and account close, untickable per bag](docs/positions.png)

![A bot wallet refused by the retail gate](docs/bot-gate.png)

## How CoinGecko API is used

All calls are made server side with the Pro API key in the `x-cg-pro-api-key` header, from the Next.js route `app/api/scan`. The key never reaches the browser.

- `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100&page=N` supplies each wallet's token list and the average buy price that sets the cost basis. Writeoff pages through up to five pages (500 positions) and reports how many of the wallet's positions it covered.
- `GET /onchain/networks/solana/wallets/{address}/trades?from=&to=&per_page=300` returns every sell since 1 January in 29-day windows, followed by cursor. Realized gain per sell is the sell value minus the amount sold times CoinGecko's average cost for that token, which prefills the gains field. The wallet's lifetime realized PnL is the fallback when no sells come back.
- The same response carries the wallet's realized and unrealized totals, which drive the retail gate.
- `GET /onchain/wallets/{address}/balances?networks=solana` supplies each held token's CoinGecko balance, cross-checked against the on-chain amount (a gap above 0.5% marks the row Balance unconfirmed and the on-chain amount is the one signed) and its `total_reserve_in_usd`, shown as the Pool figure and raising Thin exit when the reserve is under 5x the position's exit value.
- `GET /onchain/simple/networks/solana/token_price/{addresses}` gives the CoinGecko spot value of each held token, compared against the Jupiter exit to raise the Thin exit badge.

Data by CoinGecko, linked in the footer of every page.

## How Solana is used

- **Holdings** come from `getParsedTokenAccountsByOwner` against both the Token program and Token-2022, so pump.fun era tokens on either program are priced.
- **Exits** are Jupiter `/quote` calls for the exact on-chain amount to USDC, then `/swap-instructions`. Writeoff composes those instructions with an SPL `closeAccount` into one versioned v0 transaction with address lookup tables, so selling a bag and reclaiming its rent are atomic.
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
