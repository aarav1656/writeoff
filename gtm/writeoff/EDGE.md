# writeoff: tools that put us ahead

swept: 2026-12-15

What shipped recently that teams on the default stack (tax-report software, rent-only closers) are not using. Each entry ends adopted, spiked, rejected with a reason, or candidate.

### CoinGecko Token Balances by Wallet Address, now on Solana
https://docs.coingecko.com/reference/wallet-token-balances
released: 2026-12-01
edge: one call returns every held Solana token with balance, price, USD value and total reserve (liquidity). The spike read it for two sampled wallets and matched the chain on 9 of 9 and 38 of 38 mints with zero balance differences, so holdings and the illiquid-exit flag can come from CoinGecko alone.
competitors: none found, searched "coingecko wallet balances solana tax loss harvest app" on exa, 0 hits
status: spike spikes/cg-wallet-balances

### CoinGecko Token Transfers by Wallet Address, now on Solana
https://docs.coingecko.com/reference/wallet-token-transfers
released: 2026-12-01
edge: the transfers behind each holding give acquisition dates per token, which is what a per-lot, per-year loss schedule needs
competitors: none found, same query set as the balances entry
status: candidate

### CoinGecko PnL and Trades by Wallet Address
https://docs.coingecko.com/changelog
released: 2026-09-23
edge: the per-token average buy price for any wallet in one call, with no history import and no missing-purchase warnings; trades since 1 January give the year's realized gains
competitors: report tools rebuild cost basis from imported history (Koinly, CoinTracker); none found using the wallet PnL endpoint, searched "coingecko onchain wallet pnl tax loss harvesting tool solana" on exa, 0 hits
status: adopted lib/coingecko.ts

### SIMD-0437 incremental rent reduction, step 3 live
https://sol-incinerator.com/blog/solana-rent-reduction-2026
released: 2026-12-09
edge: token-account deposits changed three times this year, so any tool with a hardcoded 0.00203928 SOL figure misreports the rent line; Writeoff reads the live rent-exempt minimum
competitors: rent closers update copy by hand; none found reading getMinimumBalanceForRentExemption at scan time
status: spike spikes/rent-reduction

### Solana Actions and Blinks
https://github.com/solana-developers/solana-actions
released: 2024-06-11
edge: the unsigned close-dust transaction is addressable by URL, so a recipient inspects what will be signed before connecting anything
competitors: Sol Incinerator and SolDuster run closers on their own pages; none found serving a close transaction as an Action, searched "solana blink close empty token accounts action" on exa, 10 hits, all guides and closers
status: adopted app/api/actions

### CoinGecko Megafilter for Coins
https://docs.coingecko.com/changelog
released: 2026-12-01
edge: coin-level screens by market cap and volume on Solana
competitors: none found using it for wallets
status: rejected it filters coins, not a wallet's holdings, so it cannot price a position the wallet already holds

### CoinGecko Top Token Holders with include_pnl_details
https://docs.coingecko.com/changelog
released: 2026-02-25
edge: average buy price per holder of one token
competitors: none found
status: rejected it answers one token for many holders, while Writeoff needs one wallet across many tokens, which the wallet PnL call returns in a single request

### IRS reporting on Form 1099-DA
https://www.irs.gov/filing/digital-assets
released: 2025-01-01
edge: brokers report dispositions from 2025, which raises the number of memecoin traders who must tie sales to basis
competitors: every report tool cites it; none found pairing it with a pre-year-end sale
status: candidate

### Tax-Loss Harvesting with Cryptocurrencies (Cong, Landsman, Maydew, Rabetti)
https://www.nber.org/papers/w30716
released: 2022-12-01
edge: documents that scrutiny moves traders to harvest, the behaviour Writeoff makes a one-session action
competitors: cited by tax blogs; none found building the sale step
status: candidate

## Direct alternatives, read from their live pages on 2026-12-15

| Alternative | What it does, quoted from its page | What Writeoff adds |
|---|---|---|
| Koinly (https://koinly.io/) | "Tax loss harvesting. See the impact of selling your assets, before your tax year ends." | Koinly shows the impact; Writeoff sells the bag at a live Jupiter quote and closes the account |
| CoinTracker (https://www.cointracker.com/) | "We'll alert you when a loss is worth harvesting, so you can act before the year closes." | CoinTracker alerts; Writeoff is where the user acts |
| Awaken (https://awaken.tax/) | "40,000+ people use Awaken to save time & money on their crypto taxes." | A tax-report product built on imported history; Writeoff reads the wallet as it stands today |
| Sol Incinerator (https://sol-incinerator.com/) | "Reclaim does not burn NFTs or tokens." and it closes empty token accounts | rent only; no cost basis, no sale, no loss total |
| Solana Tracker (https://www.solanatracker.io/) | "Track prices, trades and wallet PnL across 50+ DEXes." | data and PnL; no transaction that books the loss |
| Phantom | a third-party read (https://sparesomecrypto.com/phantom-close-token-accounts/, 2026-11-04) says "We couldn't find an official Phantom guide to closing empty fungible-token accounts in bulk." | one-approval batch of sell-and-close |

## Sweep log

- exa "tax loss harvesting dead memecoins solana reddit" -> 10 hits, r/CryptoCurrency and r/CryptoTax threads that led to the Reddit quotes
- exa "koinly solana memecoin missing cost basis spam tokens complaints" -> 10 hits, Koinly help center pages and r/CryptoTax threads
- exa "paper tax-loss harvesting cryptocurrency wash sale evidence" -> 10 hits, NBER w30716, JAE 2023 version, IMF WP 23/143
- exa "reclaim rent sol empty token accounts how much people lost thread" -> 10 hits, Sol Incinerator and SolDuster data posts
- x "tax loss harvest memecoins" -> 5 hits, four of them from tax specialists
- x "reclaim rent solana token accounts" -> 5 hits, mostly rent-tool marketing; user posts kept
- x "forgot I had SOL locked in token accounts" -> 6 hits, two user posts kept
- x "closed my empty token accounts got SOL back" -> 9 hits, one user post kept
- reddit "memecoin tax" thread ids from exa -> 12 ids fetched through Arctic Shift, 7 returned records, 6 quoted
- exa "solana tax loss harvesting tool sell memecoins close accounts one transaction" -> 0 hits, no product combines the sale, the loss total and the account close
- exa "solana blink close empty token accounts action" -> 10 hits, guides and standalone closers, none an Action
- gh "solana-developers/solana-actions" -> 1 repo, created 2024-06-11
- gh "0437" in solana-improvement-documents -> 2 proposals, 0437 incremental rent reduction
- coingecko-changelog "wallet" -> 4 Wallets endpoints now on Solana as of 2026-12-01; balances endpoint spiked
