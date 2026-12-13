Claim: At least 70% of held losing-token rows in a 30-wallet retail sample agree within 50% between CoinGecko unrealized PnL and a balance-sized Jupiter USDC quote with CoinGecko average buy price used only as a consistency check.

Verdict: REFUTED in the tested cases. The live positive and negative cases split 1/2, below the required 70% gate. This is a small falsification sample, not a population estimate.

Measured: `python3 spikes/balance-quote/run.py` queried CoinGecko PnL, Solana mainnet token accounts, and Jupiter's live quote endpoint. A small WIF holding of 0.086715 tokens produced a $0.009778 USDC quote and $0.000113 CoinGecko loss, agreeing within 0.11%. A held PENGU balance of 0.283836 tokens produced a $0.000925 quote. CoinGecko reported -$41.37 unrealized; its average buy price times the held balance was $0.012671, implying a $0.011746 difference from the quote. The disagreement was 99.97%. The assertion accepts WIF and rejects PENGU. Removing the 50% predicate makes the PENGU assertion fail.

Negative case: The PENGU row has a non-zero on-chain balance and a live Jupiter route, but its reported unrealized PnL is not supported by the quoted exit and balance-sized average cost. It must be labelled unpriced. The WIF row is accepted by the consistency gate, although both loss and proceeds are fractions of a cent.

Caveat: This is a consistency check, not tax-lot accounting. Average buy price times current balance does not recover tax basis after sales. The API also caps many wallet responses at 100 token rows. A 2-case test is enough to reject the proposed 70% claim, not to estimate how often the API is wrong.

Blocks product: yes for any tax-loss total, bookable-loss claim, or automated harvest amount based on these rows. Only a user-facing `unpriced` failure state is supported by this evidence.
