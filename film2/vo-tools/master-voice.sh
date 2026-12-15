#!/usr/bin/env bash
# master-voice.sh IN.wav OUT.wav
# The clarity chain the user approved for narration (2026-10-03): cut low rumble and
# 250 Hz mud, lift 4.2 kHz presence and air, tame sibilance, even out levels, and
# normalise to -16 LUFS / -1.5 dBTP at 48 kHz. Apply it to every final narration clip.
set -euo pipefail
ffmpeg -loglevel error -y -i "$1" -af "highpass=f=80,equalizer=f=250:t=q:w=1.2:g=-2.5,equalizer=f=4200:t=q:w=1.0:g=3.5,equalizer=f=9000:t=h:w=0.7:g=1.5,deesser=i=0.4,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=7" -ar 48000 "$2"
