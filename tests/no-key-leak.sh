#!/usr/bin/env bash
# Asserts the server-side secrets are absent from every client asset in .next/static.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a
HELIUS_KEY="${SOLANA_RPC_URL##*api-key=}"
[ -d .next/static ] || { echo "run next build first"; exit 2; }
files=$(find .next/static -type f | wc -l | tr -d ' ')
# positive control: the scan must be able to find a string that is certainly in the bundle
grep -rqF "/api/scan" .next/static || { echo "control failed: grep cannot see the bundle"; exit 2; }
for name in COINGECKO_API_KEY HELIUS_KEY HOT_WALLET_SECRET; do
  val="${!name}"
  [ -n "$val" ] || { echo "$name empty, skipping is not allowed"; exit 2; }
  if grep -rqF -- "$val" .next/static; then echo "LEAK: $name found in client bundle"; exit 1; fi
done
echo "PASS: 3 secrets absent from $files client files (control string found)"
