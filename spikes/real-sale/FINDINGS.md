Claim: A Jupiter sale from the dedicated hot wallet can finalize on Solana mainnet, return USDC, close the emptied SPL token account, and return its rent to the wallet.

Verdict: UNTESTED. The wallet has no SOL, so a mainnet sale and close-account transaction cannot be submitted. The owner must fund the wallet with approximately 0.05 SOL and a small memecoin position as specified in `.progress/FUNDING.md`.

Measured: Public address `CtQcibdqGSqy39rjpFsYcb7nCANu5TNj4eP8dRPq48p8`; confirmed balance is 0 lamports from `getBalance` against `https://api.mainnet-beta.solana.com`. The local `.env` is mode 0600 and excluded by `.gitignore`. No signing or transaction was attempted.

Negative case: A wallet with zero SOL cannot pay transaction fees or create the sell transaction. The spike must fail closed until funding is observed.

Caveat: A funded balance alone is not success. The eventual command must poll the signature to `finalized`, then verify the post-sale USDC amount, closed token account, and returned rent on-chain.

Blocks product: yes for real sale/execution claims. Continue other safe work only if the product gate is otherwise valid.
