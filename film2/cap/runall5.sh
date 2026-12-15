#!/bin/bash
for s in scan rows pm gains cur bot review share; do
  echo "== $s $(date -u +%H:%M:%S)"
  bh-multi run wofilm "exec(open('/Users/kamal/Desktop/revenue/solana/writeoff/film2/cap/cap5.py').read()); seg_$s()" 2>&1 | grep -v "^ *~" | tail -4
done
echo DONE
