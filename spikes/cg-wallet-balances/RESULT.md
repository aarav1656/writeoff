# CoinGecko Token Balances by Wallet Address on Solana

Call: `GET /onchain/wallets/{address}/balances?networks=solana` (changelog entry dated 2026-12-01), compared with `getTokenAccountsByOwner` (jsonParsed, finalized) on both token programs. Run 2026-12-15 about 07:54 UTC by `spikes/cg-wallet-balances/run.mjs`.

| Wallet | CoinGecko tokens | On-chain non-zero mints | In both | Balance differences over 0.01% |
|---|---|---|---|---|
| HPHGUYJnZ42QtDLXj58PRHY3fC84bgTeJA6GCF4L7XwT | 9 | 9 | 9 | 0 |
| 57CLUhRaKwFDma8u3h7NRyZXwTzqyTbJSgUPrDzwev1d | 38 | 38 | 38 | 0 |

Row fields: network, address, token_type, name, symbol, decimals, coingecko_coin_id, balance_raw, balance, price_usd, value_usd, h24_price_change_percentage, total_reserve_in_usd. `last_updated_at` for solana was the same minute as the call.

Reading: holdings and a liquidity figure can come from one CoinGecko call. Not exercised: wallets with Token-2022 extensions or more than one page of holdings.
