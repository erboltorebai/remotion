"""Analysis "listen-check" of the final mixes of "The Invisible Robber".

- duration / format via ffprobe
- loudness + true peak via ffmpeg ebur128
- DC offset, sample clipping
- onset detection on the SFX spot stem, matched against the cue list (EVENTS in timing.ts)
- slow cues by their energy peaks; the score's comic stops (true silence) and sections
"""
import subprocess

import numpy as np
from scipy import ndimage

from common import PUBLIC_AUDIO, SR, STEMS, bp, db, read, secs

F = 1 / 30  # one video frame
EXPECTED = [  # transient spot cues (s); picture events from video/src/robber/timing.ts (EVENTS)
    ("glass door", 0.01), ("door chime f8", 8 * F), ("REC beep f56", 56 * F), ("drop plink f160", 160 * F),
    ("chin plip f192", 192 * F), ("idea ding f300", 300 * F), ("camera clack f530", 530 * F),
    ("SHUTTER+FLASH f610", 610 * F), ("record scratch f746", 746 * F - 0.03), ("bank door f850", 850 * F - 0.25),
    ("door chime f850", 850 * F), ("REC beep f925", 925 * F + 0.01), ("gleam ting f940", 940 * F),
    ("coin jingle f985", 985 * F), ("news jingle f1024", 1024 * F),
    ("knock 1", 37.02), ("knock 2", 37.24), ("knock 3", 37.46), ("VCR clunk f1180", 1180 * F),
    ("slide whistle f1230", 1230 * F), ("JUICE HIT f1317", 1317 * F), ("newspaper f1340", 1340 * F),
    ("chalk tap f1490", 1490 * F), ("spotlight f1628", 1628 * F - 0.03), ("lemon ting f1690", 1690 * F),
]


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "stream=sample_rate,channels,bits_per_raw_sample,codec_name:format=duration",
                          "-of", "default=nw=1", path], capture_output=True, text=True).stdout
    return " ".join(out.split())


def ebur(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = r[r.rindex("Summary:"):]
    i = float(tail.split("I:")[1].split("LUFS")[0])
    lra = float(tail.split("LRA:")[1].split("LU")[0])
    tp = float(tail.split("Peak:")[1].split("dBFS")[0])
    return i, lra, tp


for name in ("mix_music", "mix_nomusic"):
    p = f"{PUBLIC_AUDIO}/{name}.wav"
    x = read(p)
    i, lra, tp = ebur(p)
    print(f"{name}: {probe(p)} samples={len(x)} ({len(x) / SR:.4f} s)")
    print(f"   ebur128: I={i:.1f} LUFS  LRA={lra:.1f} LU  TP={tp:.1f} dBTP  "
          f"DC={x.mean(axis=0).round(6)}  sample peak={db(np.abs(x).max()):.2f} dBFS  "
          f"clipped={(np.abs(x) >= 0.9999).sum()}")

# ------------------------------------------------------------------ onset detection on spots stem
s = read(f"{STEMS}/mix_spots.wav").mean(axis=1)
h = secs(0.005)
nf = len(s) // h
e = db(np.sqrt(np.mean(bp(s, 150, 12000)[:nf * h].reshape(nf, h) ** 2, axis=1)))
bg = np.minimum(ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 40), 60),
                ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 20), 30))  # 300 ms or local 150 ms floor
prev_min = np.min([np.concatenate([np.full(k, e[0]), e[:-k]]) for k in range(1, 5)], axis=0)  # 4 frames before
rise = e - prev_min
cand = np.where((rise > 9) & (e > -62) & (e > bg + 10))[0]
onsets = []
for c in cand:
    if not onsets or c - onsets[-1] > 10:  # 50 ms refractory
        onsets.append(c)
onsets = np.array(onsets) * h / SR
print(f"\ndetected {len(onsets)} onsets in SFX spot stem")
ok = 0
for label, t in EXPECTED:
    d = onsets - t
    j = np.argmin(np.abs(d))
    hit = abs(d[j]) <= 0.03
    ok += hit
    print(f"  {label:18s} expected {t:6.2f}  nearest onset {onsets[j]:6.3f}  ({d[j] * 1000:+5.0f} ms) "
          f"{'OK' if hit else 'MISS'}")
print(f"{ok}/{len(EXPECTED)} transient cues confirmed within 30 ms")

# slow-attack cues: check the time of maximum band energy instead
full = read(f"{STEMS}/mix_spots.wav").mean(axis=1)
for label, t, lo, hi, win in (("invisibility sparkle peak (f482)", 482 * F, 2500, 12000, (15.3, 16.7)),
                              ("flash whine -> peak at flash (f610)", 610 * F, 2000, 9000, (19.6, 20.32)),
                              ("squeeze squish (f214)", 214 * F, 250, 1500, (7.0, 7.7)),
                              ("eject whirr (f616)", 616 * F, 150, 5000, (20.5, 21.4)),
                              ("chalk first squeak (f1430)", 1430 * F, 2000, 4000, (47.6, 47.9))):
    seg = bp(full, lo, hi)[secs(win[0]):secs(win[1])]
    env = ndimage.uniform_filter1d(seg ** 2, secs(0.02))
    tp_ = win[0] + np.argmax(env) / SR
    on = win[0] + np.argmax(env > env.max() * 0.25) / SR
    print(f"  {label:38s} cue {t:6.2f}: energy onset {on:6.3f}, peak {tp_:6.3f}")

# music structure: comic stops are true silence; sections play
m = read(f"{STEMS}/mix_music_ducked.wav")
for label, a, b in (("A cold open", 0.3, 4.9), ("STOP pause f150-206", 5.5, 6.84), ("B kitchen", 7.0, 20.2),
                    ("stop-time flash f610", 20.7, 20.84), ("B polaroid", 20.9, 24.8), ("STOP scratch f746", 24.9, 25.85),
                    ("bwomp shrug f776", 25.88, 26.3), ("C street/bank", 26.7, 33.6), ("STOP news jingle", 34.1, 35.95),
                    ("D police/tape", 36.0, 40.95), ("STOP 'But I wore the juice!'", 41.2, 44.6),
                    ("E scientists/graph", 44.7, 52.1), ("STOP effect name", 52.6, 54.2), ("F lemon resolve", 54.3, 59.2),
                    ("last 50 ms", 59.45, 59.5)):
    print(f"  music {label:28s} {a:5.2f}-{b:5.2f}: rms {db(np.sqrt(np.mean(m[secs(a):secs(b)] ** 2))):7.1f} dBFS")
