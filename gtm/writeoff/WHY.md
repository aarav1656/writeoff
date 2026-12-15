# writeoff: why we are building it, and why a user picks it

## The one sentence

Writeoff sells the underwater memecoins in a Solana wallet at the price Jupiter will pay today, books the loss against the year's gains, and closes the emptied token accounts in the same transaction, with one approval.

## Who it is for

A retail Solana memecoin trader before 31 December who holds bags that went to zero and gains realized earlier in the year. Named examples are in USERS.md: traders who posted that they found SOL in forgotten accounts, and traders whose tax software contradicts their own loss.

## What they do today, and what breaks

They import every wallet into report software, wait for a number, and the bag stays in the wallet. The report tools rebuild cost basis from imported history, and the threads in DEMAND.md show where that fails: a $0 basis for missing history, a profit on a 20k loss, zero gains on 100,000 transactions. The rent closers return 0.002 SOL per empty account and stop there. The IRS position quoted in DEMAND.md is that a token that still trades is not worthless, so the loss is booked by selling it.

## Why writeoff and not the others

- Koinly and CoinTracker show or alert on the harvest; Writeoff performs it. Quoted from their pages in EDGE.md.
- Sol Incinerator closes accounts that are already empty; Writeoff sells the bag and closes its account in one v0 transaction, so the loss and the deposit land together.
- Solana Tracker supplies wallet PnL data; Writeoff turns it into signed transactions.
- Phantom has no official bulk close for fungible-token accounts, per the third-party read in EDGE.md.

## What makes it ours

CoinGecko's wallet PnL gives each token's average buy price in one call per wallet. The on-chain balance sets the size. A live Jupiter quote sets the exit. The bookable loss is cost basis minus that exit, and every row shows all three. A 100-wallet sample of live pump.fun traders found 48 of 50 losing bags with a Jupiter exit right now. Wallets whose CoinGecko aggregate PnL passes $1,000,000 receive a Not a retail wallet stamp and no figures.

## The bar for "it works"

A stranger pastes an address, reads the loss and the exit for each bag in under ten seconds, approves once, and sees every transaction reach finalized with the wallet re-read from the chain afterwards. The receipt CSV carries each signature.
