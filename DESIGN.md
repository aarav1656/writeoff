# DESIGN.md: Writeoff (app screen, category-convention)

Reference family (measured, design-research/REFS.md): Jupiter portfolio and swap, Solscan account, GOV.UK check-your-answers, OWID selection list.
Not like the sibling: not the editorial paper ledger it replaced; not Jupiter's lime. Primary button is white on near-black, red is data (loss), green is only money saved.

## Direction
Calm dark wallet tool. One column of work (the losing positions) beside one sticky plan rail (loss, offset, tax saved, rent back, the one button). Density 6, motion 3.

## Tokens
- ground #0b0d10, panel #12151a, raised #181c22, border #232830, border-strong #2f3640
- text #e9edf2, secondary #8a93a0, tertiary #7b8492
- loss #ff5c61 (tint rgba(255,92,97,.12)), saved #3ecf8e (tint rgba(62,207,142,.12)), warn #f5a524, link #5aa0ff (explorer links only)
- primary button bg #e9edf2 text #0b0d10; focus ring 2px #e9edf2 offset 2px
- Font: IBM Plex Sans (next/font) 400/500/600, chosen as one family with the Plex Mono used for addresses, tabular-nums on every figure; IBM Plex Mono 13px for addresses only
- Scale 12 / 13 / 14 / 16 / 20 / 28 / 40. Spacing 4/8/12/16/24/32. Radius: panels 14, controls 10, chips 999, rows 0 with 1px dividers
- Rows 56px; table header 40px; rail 360px; container 1200px

## Chrome
Top bar 56px: Writeoff mark + wordmark, "Solana" network chip, tax-year chip ("closes in 18 days"), wallet connect.
Identity row: avatar disc from address hue, truncated address + copy, Watch-only or Connected chip, token and rent facts.

## Signature element
The write-off bar: each position and the plan show paid as a full bar, the Jupiter exit as the filled part, the written-off loss as the red remainder.

## States
Empty (paste or sample wallets), loading skeleton rows, gate (not retail), nothing to book, ready, confirm statement (untick per bag), executing steps, receipt, error with retry.

## Mobile 390
Rail becomes a sticky bottom sheet with the figure and the button; rows become two-line list rows; no horizontal scroll.
