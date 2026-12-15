# Writeoff launch film v2

File: submission/demo-v2.mp4 (H.264 video, AAC audio, 1920x1080 at 30 fps, 2:55 long, 174.7 s).
Audio: Kamal's voice (a VoiceStudio clone), generated line by line and read back by Whisper word for word and number for number; music bed ducked under the voice; integrated loudness -16.0 LUFS, loudness range 1.3 LU, true peak -3.4 dBFS (ffmpeg ebur128 on the final file). Burned-in captions throughout.
Outsider gate: a fresh demo-judge agent that did not write the film read the final cut frame by frame against the script and returned PASS.
Sources: scripts, scenes and assembly code are in film2/ (HyperFrames compositions, voice lines, live capture scripts). Pacing was measured against two real launch films before cutting: a fast two-second-shot opening and held product shots.

## What each section shows

- 0:00 to 0:28 Problem. A real wallet paid $496.54 for one memecoin and a buyer pays about $77.80 today; the coin drops and the paid-versus-exit bar empties. About twenty such bags, a calendar striking off the days to December 31, and the small deposits locked in every token account counting up to 0.2132 SOL.
- 0:28 to 0:41 Solution. Writeoff sells each bag at the price a buyer will really pay, books the loss, closes the empty accounts, all with one approval, ending on this wallet's result: about $284 of tax saved and about $12 of deposits back.
- 0:41 to 1:17 How it works. A pan across the pipeline: wallet address, three CoinGecko wallet endpoints (balances, PnL, trades), the Solana cross-check, the Jupiter exit quote, the loss equation, then every CoinGecko endpoint the app calls, grouped by purpose (16 in all), and the single approval that sells every bag and closes every account.
- 1:17 to 1:27 Architecture. The Next.js server routes (scan, scan/gains, build, actions/close-dust, og, rpc, bag/[mint], fx), the three services behind them (CoinGecko Pro, Helius RPC, Jupiter), API keys held server side, the wallet adapter signing in the browser, and the Blink client calling the same builder.
- 1:27 to 2:34 Live product, recorded on production with one wallet: the scan, paid versus exit per bag, the Why it died drawer (price since the first buy with the cost line, liquidity pulled, holders, sell pressure), gains filled in from CoinGecko, tax saved and deposits returned, the currency switch with the market mood chip, the CoinGecko data receipt (36 calls across 9 endpoints), the bot gate, the review screen before signing, 33 of 33 transactions simulated clean on mainnet at finalized slot 481,949,641, the share card and the Blink.
- 2:34 to 2:55 Proof and close. Three fresh samples of one hundred recent memecoin traders: 72 of 78 losing bags still had a buyer on Jupiter; the open-source repository with 21 tests that check the work against independent reads; the result card (about $284 tax saved, about $12 deposits back); end card with writeoff-rho.vercel.app, github.com/kamalbuilds/writeoff and Data by CoinGecko.

Every figure on screen comes from a live read taken during the capture session on 2026-12-15 (20:32 to 21:03 UTC); voiceover figures are rounded and spoken as words.
