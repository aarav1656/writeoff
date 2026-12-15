# Writeoff launch film v3

File: submission/demo-v3.mp4 (H.264 video, AAC audio, 1920x1080 at 30 fps, 2:55 long, 174.7 s).
Audio: Kamal's voice (a VoiceStudio clone) and the music bed, unchanged from v2, same timing. Integrated loudness -16.0 LUFS, loudness range 1.3 LU, true peak -3.4 dBFS (ffmpeg ebur128 on the final file). Burned-in captions throughout.

## What changed from v2: every token, wallet and service wears its real logo

- Tokens: the OTC coin, the nineteen-token bag wall of the wallet 57CLUh...wev1d (OTC, Huss, TrumpWars, fone, OWED, Chadmas, UBM, Squishy, MANIFEST, Moe, JIMMY, EKOS, QGUY, three, TEST, WOJAK, Joby, Doom, wizardcat) and the approval rows use the image_url CoinGecko returns for each mint from /onchain/networks/solana/tokens/multi. Files and mints are in film2/assets/tokens/manifest.json.
- Brand marks: CoinGecko, Jupiter, Solana, Phantom, Helius, Next.js, Vercel, X, GitHub, USDC are in film2/assets/brand/ and appear in the how-it-works pipeline, the architecture diagram, the sample proof scene and the end card.
- Approval moment: a Phantom confirmation frame (Phantom ghost, balance changes with the OTC, USDC and SOL logos) replaces the plain Approve button.
- Proof scene: 78 bag tally across three samples of 100 wallets, with the Jupiter logo on every "with a buyer" result.
- Blink: an X post with the Writeoff link card, then the same link opening as a Phantom transaction.
- Live product section: every segment was recorded again on production after the app shipped real CoinGecko token logos, so the positions table, the review screen, the Why it died drawer and the share card show real logos. Same wallet, same timing windows, same narration. Recorded 2026-12-15 22:12 to 22:35 UTC.
- Figures on screen come from that recording: 18 selected bags, bookable loss about 1,240 USD, tax saved about 297 USD at 24 percent, deposits returned 0.2093 SOL (about 12 USD), realized gains 4,134 USD, 37 CoinGecko calls across 10 endpoints.

## Verification

- ffprobe: 1920x1080, 30 fps, 174.70 s video and audio.
- ffmpeg blackdetect and silencedetect: no black frames, no silence gaps.
- Two fresh demo-judge passes on the cut, each told to fail any placeholder token, letter avatar or generic ball. Both found no letter avatar, emoji or gradient ball and confirmed real images for every token in the live table, the Why OTC died drawer, the review screen, the share card and the motion scenes. Their remaining findings were acted on: the sample proof grid is now a tally of bars with the Jupiter logo on the result line, the 33-transaction list shows each token's real logo and ticker, the share card shot starts on the loaded card, the plan rows read "sells, closes" so they match the rehearsal narration, and the architecture heading and marks were re-spaced. The final render has not been through a third judge pass.
