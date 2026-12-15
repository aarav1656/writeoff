import json, sys
import numpy as np
from scipy.signal import butter, sosfilt
sr = 48000
tm = json.load(open(sys.argv[1])); out = sys.argv[2]
total = tm['total'] + 1.0; SC = tm['SC']
n = int(total * sr); t = np.arange(n) / sr
rng = np.random.default_rng(7)
BPM = 92.0; beat = 60 / BPM; bar = 4 * beat
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
chords = [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]]  # Am F C G (low voicings)
sig = np.zeros(n)
# pad: soft detuned sines with slow swell per chord (2 bars each)
for i in range(int(total / (2 * bar)) + 2):
    s0 = i * 2 * bar; ch = chords[i % 4]
    a = int(s0 * sr); b = min(n, int((s0 + 2 * bar + 1.5) * sr))
    if a >= n: break
    tt = t[a:b] - s0
    env = np.minimum(1, tt / 1.6) * np.exp(-np.maximum(0, tt - 2 * bar) * 1.8)
    for m in ch:
        for det in (-0.07, 0.0, 0.07):
            f = hz(m + 12) * 2 ** (det / 12)
            sig[a:b] += env * (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * 0.05
# sub bass root, per bar
bass = np.zeros(n)
for i in range(int(total / bar) + 1):
    s0 = i * bar; root = chords[(i // 2) % 4][0] - 12
    a = int(s0 * sr); b = min(n, int((s0 + bar) * sr))
    if a >= n: break
    tt = t[a:b] - s0
    bass[a:b] += np.sin(2 * np.pi * hz(root) * tt) * np.minimum(1, tt / 0.05) * np.exp(-tt * 0.35) * 0.16
# arpeggio pluck on 8ths
arp = np.zeros(n)
for k in range(int(total / (beat / 2)) + 1):
    s0 = k * beat / 2; ch = chords[(int(s0 // (2 * bar))) % 4]
    m = ch[[0, 1, 2, 1][k % 4]] + 24
    a = int(s0 * sr); b = min(n, a + int(0.5 * sr))
    if a >= n: break
    tt = t[a:b] - s0
    arp[a:b] += (np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(2 * np.pi * 2 * hz(m) * tt)) * np.exp(-tt * 9) * 0.07
# kick on every beat, hat on offbeats
kick = np.zeros(n); hat = np.zeros(n)
for k in range(int(total / beat) + 1):
    s0 = k * beat; a = int(s0 * sr); b = min(n, a + int(0.3 * sr))
    if a >= n: break
    tt = t[a:b] - s0
    kick[a:b] += np.sin(2 * np.pi * (45 * tt + 75 * (1 - np.exp(-tt * 30)) / 30)) * np.exp(-tt * 14) * 0.5
    h0 = int((s0 + beat / 2) * sr); h1 = min(n, h0 + int(0.06 * sr))
    if h0 < n: hat[h0:h1] += rng.standard_normal(h1 - h0) * np.exp(-np.arange(h1 - h0) / sr * 70) * 0.05
sos = butter(2, 6500, 'hp', fs=sr, output='sos'); hat = sosfilt(sos, hat)
def ramp(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; return np.interp(t, xs, ys)
p0, p1 = SC['p'][0], SC['p'][1]
s1 = SC['s'][1]; h1_ = SC['h'][1]; a1 = SC['a'][1]; l1 = SC['live'][1]
pad_g = ramp([(0, 0), (1.5, 1), (total, 1), (total + 1, 1)])
arp_g = ramp([(0, 0), (p1 - 6, 0), (p1 - 1, 0.7), (s1, 1), (h1_, 1), (a1, 0.8), (l1 - 2, 0.35), (SC['c'][0] + 4, 0.9), (total - 6, 0.9), (total - 2, 0)])
kick_g = ramp([(0, 0), (p1 - 4, 0), (p1 - 0.5, 0.8), (s1, 1), (l1 - 2, 0.6), (SC['c'][0] + 3, 1), (total - 5, 1), (total - 2.5, 0)])
hat_g = ramp([(0, 0), (s1 - 5, 0), (s1, 1), (l1, 0.6), (SC['c'][0] + 6, 1), (total - 5, 1), (total - 2.5, 0)])
mix = sig * pad_g + bass * ramp([(0, 0.4), (p1, 0.7), (s1, 1), (total - 3, 1), (total - 1, 0)]) + arp * arp_g + kick * kick_g * 0.8 + hat * hat_g
# gentle fade in and out
mix *= np.minimum(1, t / 1.0) * np.minimum(1, (total - t) / 2.0)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.6
# stereo: delayed copy for width
d = int(0.017 * sr); L = mix.copy(); Rr = np.concatenate([np.zeros(d), mix[:-d]]) * 0.95
st = np.stack([L, Rr], 1)
import wave
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype('<i2').tobytes())
print('music', out, round(total, 1), 's')
