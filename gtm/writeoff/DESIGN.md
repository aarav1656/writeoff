# writeoff: design

What the user sees and does, screen by screen, and the visual system it uses.

## The core loop

Paste an address or connect Phantom, Solflare or Backpack. The ledger fills in with each held position: balance on chain, CoinGecko average cost, cost basis, live Jupiter exit in USDC, bookable loss. Enter or accept the year's realized gains, pick a rate, and the plan rail states the offset and the tax saved. Approve once and watch each transaction reach finalized.

## Screens

- Ledger: one row per losing bag with the three numbers that make the loss (cost basis, exit, loss) and a tick per row. A Thin exit badge marks a row where CoinGecko spot and the Jupiter exit differ by more than 50%, and that row starts unticked.
- Plan rail: bookable loss, offset against gains, tax saved, rent returned. It stays in view while the ledger scrolls, and docks to the bottom edge on mobile.
- Review before you sign: every sale and every account close as a statement line, untickable per bag, with price impact.
- Not a retail wallet: a stamp with no figures for wallets whose CoinGecko aggregate PnL passes $1,000,000.
- Share card and rent Blink: a URL-addressable card for any scanned wallet, and a close-dust Action that returns an unsigned transaction.
- Receipt: CSV with every transaction signature.

## States (empty, loading, error, success)

- Empty: a wallet with no losing bags says so and shows the rent line for its empty accounts.
- Loading: rows appear as CoinGecko, the chain and Jupiter answer, each with its own source label.
- Error: a failed quote leaves the row visible with its basis and offers burn-and-close.
- Success: each transaction shows its signature and finalized status, then the wallet is re-read and the positions are gone.

## Visual system

A dark wallet-tool: dense ledger rows, mono figures with subscript prices for tiny values, a slot chip showing the finalized slot behind every read, and CoinGecko credited in the footer of every page.
