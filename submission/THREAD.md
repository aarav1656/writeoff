# X thread draft (not posted)

Tags: @coingecko_api @superteam @solana. Attach submission/demo.mp4 to tweet 1.

**1/7**
16 of 17.

We pulled 100 recent memecoin traders on Solana this morning. 10 of them hold losing bags, 17 bags between them, and 16 of those 17 still have a buyer on Jupiter right now.

A bag you can sell is a loss you can book before the year closes. Built with @coingecko_api on @solana for @superteam.

**2/7**
On r/CryptoTax a memecoin trader was told: "If memecoins went to zero and you're still holding them, sell them or burn them this year. Realize the loss."

On X, @degenparblo, after Solana's rent cut: "old accounts auto refund? no how do you get it back? close the empty ones"

**3/7**
Sixteen CoinGecko endpoints do the reading, and the app prints its own receipt.
The wallet: pnl for average cost and the retail gate, balances and token_price for holdings, wallet trades for this year's gains.
Your money: exchange_rates, supported_vs_currencies and simple/price in your own currency. Market mood: fear_and_greed_chart and global.
Why a bag died: token info, pools, liquidity_events, ohlcv, top_holders, holders_chart and token trades, one drawer per losing bag.

**4/7**
Writeoff reads a wallet and prices every losing bag two ways.

What it paid and what it holds: both from CoinGecko's onchain wallet endpoints, with the holdings checked against the chain.
What it can sell for: a live Jupiter quote for the exact balance.

The gap is the loss you can book.

**5/7**
A price list is not a sale. In the same 100 wallets, CoinGecko's listed values put the loss at $95.30. Jupiter's real exits put it at $320.20.

Three samples that morning pooled to 72 of 78 losing bags with a buyer. Every row on screen is read from the system of record.

**6/7**
Gains fill themselves. Writeoff reads this year's sells from CoinGecko, costs each one, and prefills the number. On the demo wallet that was $4,194, an offset of $1,647 and about $395 of tax saved at 24%.

It also says no: 13 of the 100 wallets read as trading bots and got a "Not a retail wallet" stamp instead of a plan.

**7/7**
One approval books the loss. Each bag sells through Jupiter and its token account closes in the same transaction, so the deposit comes back. All 41 transactions for the demo wallet dry-run clean on live Solana.

Every wallet also gets a share card and a Blink that opens as a close-accounts transaction.

Try it: https://writeoff-rho.vercel.app
Code: https://github.com/kamalbuilds/writeoff
