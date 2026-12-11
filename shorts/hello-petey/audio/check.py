"""Analysis "listen-check" of the final mixes of "Hello, Petey". Exits non-zero if a hard check fails.

- format / exact length via ffprobe + soundfile; loudness + true peak via ffmpeg ebur128; DC, clipping
- the voice is gain-only: final mix - gain * voice == the background mix.py added (to 24-bit precision)
- onset detection on the SFX spot stem, matched against the picture EVENTS (timing.ts); word-tied hits must land
  0-3 frames before their word (words.json)
- the score's dead stop at notGod (f822): true silence in the music, and how quiet the whole mix is there
- per-section loudness: music stem (as ducked in the mix), background vs voice, full mix
"""
import os
import subprocess
import sys

import numpy as np
from scipy import ndimage

from common import (
    BUILD, EVENTS, N, PUBLIC_AUDIO, SR, STEMS, VOICE_OFFSET_S, WORDS, bp, db, fr, integrated_lufs, loudness_curve,
    read, secs,
)

FAIL = []
F = 1 / 30


def word(w, after=0.0):
    return next(s for x, s, e in WORDS if x.strip(".,?!").lower() == w.lower() and s >= after)


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "stream=sample_rate,channels,bits_per_raw_sample,codec_name:format=duration",
                          "-of", "default=nw=1", path], capture_output=True, text=True).stdout
    return " ".join(out.split())


def ebur(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = r[r.rindex("Summary:"):]
    return (float(tail.split("I:")[1].split("LUFS")[0]), float(tail.split("LRA:")[1].split("LU")[0]),
            float(tail.split("Peak:")[1].split("dBFS")[0]))


def check(ok, msg):
    print(("  ok   " if ok else "  FAIL ") + msg)
    if not ok:
        FAIL.append(msg)


# ------------------------------------------------------------------ format, loudness, voice integrity
voice48 = read(f"{BUILD}/voice48.wav")
voice = np.zeros(N)
i0 = secs(VOICE_OFFSET_S)
voice[i0:i0 + min(len(voice48), N - i0)] = voice48[:N - i0]
mixes = {}
for name in ("mix_music", "mix_nomusic"):
    p = f"{PUBLIC_AUDIO}/{name}.wav"
    x = read(p)
    mixes[name] = x
    i, lra, tp = ebur(p)
    print(f"{name}: {probe(p)}")
    check(x.shape == (3_048_000, 2), f"exactly 3,048,000 stereo samples at 48 kHz ({x.shape})")
    check(tp <= -1.0, f"true peak {tp:.1f} dBTP <= -1.0")
    print(f"       integrated {i:.1f} LUFS (target -14), LRA {lra:.1f} LU, DC {x.mean(axis=0).round(6)}, "
          f"sample peak {db(np.abs(x).max()):.2f} dBFS, clipped {(np.abs(x) >= 0.9999).sum()}")
    g = float(open(f"{BUILD}/{name}_voice_gain.txt").read())
    bg = read(f"{BUILD}/{name}_bg.wav")
    res = x - voice[:, None] * 10 ** (g / 20) - bg
    check(np.abs(res).max() < 2e-6, f"voice is gain-only ({g:+.2f} dB, starts at {VOICE_OFFSET_S} s): "
          f"residual {db(np.abs(res).max()):.0f} dBFS")
    vtp = db(np.abs(voice).max()) + g
    if i < -14.5:
        print(f"       NOTE: -14 LUFS is not reachable with an unprocessed voice: its own peak (now {vtp:.2f} dBFS) "
              f"caps the master gain. Limited -14 LUFS alternates: audio/build/alt_minus14/")
    check(i >= -16.5, f"integrated loudness {i:.1f} LUFS is at the voice-peak cap (>= -16.5)")

# ------------------------------------------------------------------ hits vs picture events and words
# (label, expected onset s, word it must precede or None)
EXP = [
    ("spot thunk lady f66", fr(66), None), ("name whoosh peak f196", None, None),
    ("heavenly AAAH 'God' f282", word("God") - F, "God"), ("spot thunk grandpa f430", fr(430), None),
    ("WILD cheer f484", word("wild") - F, "wild"), ("opera click f576", fr(576), None),
    ("glint ting f622", fr(622), None), ("marker squeak f630", fr(630), None),
    ("1986 STAMP f668", word("1986") - F, "1986"), ("latches f676", fr(676), None),
    ("scanner power f700", fr(700), None), ("headphones f772", fr(772), None),
    ("highlighter f925", fr(925), None), ("highlighter f945", fr(945), None), ("highlighter f965", fr(965), None),
    ("squelch 'Hello' f1004", word("Hello") - 2.5 * F, "Hello"), ("VHS clack f1148", word("played") - F, "played"),
    ("TV pop f1206", word("Millions") - F, "Millions"), ("TV pop x4 f1220", fr(1220), None),
    ("TV pop x16 f1236", fr(1236), None), ("cameras f1262", fr(1262), None),
    ("COMIC HIT 'real' f1364", word("real") - F, "real"), ("BANKRUPT stamp f1433", word("bankrupt") - F, "bankrupt"),
    ("clunk f1441", fr(1441) + 0.01, None), ("clunk f1449", fr(1449) + 0.01, None), ("clunk f1457", fr(1457) + 0.01, None),
    ("spotlight 'then' f1476", word("then", 49.0) - F, "then"), ("CALL NOW ding f1560", fr(1560), None),
    ("squelch last 'Hello' f1784", word("Hello", 59.0) - 2.5 * F, "Hello"), ("final ting", 61.8, None),
]
EXP = [e for e in EXP if e[1] is not None]
s = read(f"{STEMS}/mix_spots.wav").mean(axis=1)
h = secs(0.005)
nf = len(s) // h
e = db(np.sqrt(np.mean(bp(s, 150, 12000)[:nf * h].reshape(nf, h) ** 2, axis=1)))
bgf = ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 20), 30)
prev_min = np.min([np.concatenate([np.full(k, e[0]), e[:-k]]) for k in range(1, 5)], axis=0)
cand = np.where((e - prev_min > 9) & (e > -70) & (e > bgf + 8))[0]
onsets = []
for c in cand:
    if not onsets or c - onsets[-1] > 10:
        onsets.append(c)
onsets = np.array(onsets) * h / SR
print(f"\nSFX spot onsets: {len(onsets)} detected")
ok = 0
for label, t, w in EXP:
    d = onsets - t
    j = np.argmin(np.abs(d))
    hit = abs(d[j]) <= 0.03
    ok += hit
    extra = ""
    if w is not None:
        lead = (word(w, t - 0.5) - onsets[j]) * 30
        extra = f"  lands {lead:4.1f} fr before '{w}'"
        hit = hit and 0 <= lead <= 3.0
    print(f"  {'OK  ' if hit else 'MISS'} {label:28s} expected {t:6.3f}  onset {onsets[j]:6.3f} ({d[j] * 1000:+4.0f} ms){extra}")
    if not hit:
        FAIL.append(f"cue {label}")
print(f"  {ok}/{len(EXP)} transient cues within 30 ms")

# ------------------------------------------------------------------ the dead stop at f822 and section levels
m = read(f"{STEMS}/mix_music_ducked.wav")
t_stop = fr(EVENTS["notGod"])
seg = m[secs(t_stop + 0.02):secs(28.44)]
check(np.abs(seg).max() < 1e-6, f"music is truly silent {t_stop + 0.02:.2f}-28.44 s after the stop "
      f"(peak {db(np.abs(seg).max() + 1e-12):.0f} dBFS)")
pre = db(np.sqrt(np.mean(m[secs(t_stop - 0.5):secs(t_stop)] ** 2)))
print(f"       music rms in the 0.5 s before the stop {pre:.1f} dBFS -> after: silence")
for name, x in mixes.items():
    g = float(open(f"{BUILD}/{name}_voice_gain.txt").read())
    bgx = x - voice[:, None] * 10 ** (g / 20)
    r = db(np.sqrt(np.mean(bgx[secs(t_stop + 0.05):secs(28.3)] ** 2)))
    print(f"       {name}: everything but the voice during the stop {r:.1f} dBFS rms")

SECTIONS = [("A gospel groove", 0.3, 16.0), ("A 'wild' peak (voice gap)", 16.58, 17.15), ("B detective", 17.3, 23.2),
            ("B scanner static", 23.4, 25.3), ("B 'listening' crescendo", 25.4, 27.35), ("STOP (f822)", 27.45, 28.4),
            ("C tense pulse (reveal)", 28.6, 33.4), ("C 'Hello, Petey' line", 33.5, 35.2), ("C 'trouble'", 35.3, 37.7),
            ("D expose groove", 37.9, 45.3), ("E sad trombone", 47.75, 49.1), ("F infomercial jingle", 50.0, 53.0),
            ("G warm sly resolve", 53.1, 59.4), ("G end card / amen", 59.4, 63.4)]
mm, bm, nm = mixes["mix_music"], read(f"{BUILD}/mix_music_bg.wav"), mixes["mix_nomusic"]
g = float(open(f"{BUILD}/mix_music_voice_gain.txt").read())
vs = np.stack([voice, voice], axis=1) * 10 ** (g / 20)
print("\nsection levels (LUFS over the section; 'music' = score as ducked in the mix, before the master gain):")
print(f"  {'section':28s} {'mix':>6s} {'voice':>6s} {'bg':>6s} {'music':>6s} {'nomusic':>7s}")


def L(x, a, b):
    y = x[secs(a):secs(b)]
    if np.sqrt(np.mean(y ** 2)) < 1e-7:
        return -99.0
    t_, l_ = loudness_curve(y, 0.4, 0.1)
    return -0.691 + 10 * np.log10(np.mean(10 ** ((l_ + 0.691) / 10)))


for label, a, b in SECTIONS:
    print(f"  {label:28s} {L(mm, a, b):6.1f} {L(vs, a, b):6.1f} {L(bm, a, b):6.1f} {L(m, a, b):6.1f} {L(nm, a, b):7.1f}")

# SFX vs voice
sp = read(f"{STEMS}/mix_spots.wav")
vI = integrated_lufs(np.stack([voice, voice], axis=1))
t_, l_ = loudness_curve(sp, 0.4, 0.05)
peaks = []
for label, t, w in EXP:
    k = (t_ > t) & (t_ < t + 0.6)
    peaks.append(l_[k].max())
print(f"\nfeatured SFX: median momentary max {np.median(peaks) - vI:+.1f} LU vs the voice "
      f"(range {min(peaks) - vI:+.1f} .. {max(peaks) - vI:+.1f})")

print("\nRESULT:", "PASS" if not FAIL else f"FAIL ({len(FAIL)}): " + "; ".join(FAIL))
sys.exit(1 if FAIL else 0)
