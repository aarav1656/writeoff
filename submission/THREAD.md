# X thread draft (not posted)

Tags: @coingecko_api @superteam @solana. Attach submission/demo.mp4 to tweet 1.

**1/5**
48 of 50.

We sampled 100 wallets that traded memecoins on pump.fun this morning. 36 hold losing bags: 50 bags in all, 48 still have a buyer on Jupiter right now.

That is a loss you can book before the year closes. Built with @coingecko_api on @solana for @superteam.

**2/5**
Writeoff reads a wallet and prices every losing bag two ways.

What the wallet paid: the average buy price from CoinGecko's onchain wallet PnL endpoint.
What it can sell for: a live Jupiter quote for the exact balance held on chain.

The gap is the bookable loss.

**3/5**
Why not just use a price list? A quoted price is not a sale.

Across the sample, the real Jupiter exit books $52.53 more loss than CoinGecko's spot values show: $1,331.25 against $1,278.72.

Every row on screen is read from the system of record, not estimated.

**4/5**
It also says no.

One sampled address reads $3.06B realized on CoinGecko. That is a trading bot, not a person. Writeoff stamps it "Not a retail wallet" and shows no loss figures.

16 of the 100 wallets got that stamp.

**5/5**
To book the loss the owner approves once. Six transactions for six bags, each one sells through Jupiter and closes the emptied token account so the deposit returns. All six dry run clean on live Solana.

Try it: https://writeoff-rho.vercel.app
Code: https://github.com/kamalbuilds/writeoff
