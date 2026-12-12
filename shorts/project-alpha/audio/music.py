"""Original score for "The Fake Psychics": a playful, mysterious 1970s magic-show caper.

E minor throughout (Em6, Am7, B7, C7, Em(maj7) "mystery" colour), a warm E major 6/9 "ta-da" resolve on "Banachek".
120 bpm swing (one beat = 0.5 s = 15 video frames). Every section restarts its beat grid only after a comic stop, so
the tempo never wavers inside a groove. All instruments are synthesized:
  upright pizzicato bass, brushed drums (swirl, slaps, ride, kick, hat, rim, finger snaps, crash, rolls), vibraphone,
  celesta, FM electric piano, a theremin-like lead (the "powers" and the stage), a small brass section (hits, the
  Randi reveal sting, the final ta-da) and a muted-trombone "bwomp".
Writes stems/music.wav (48 kHz stereo float), stems/music_<instrument>.wav and stems/music_events.txt.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # run with python -I

from common import (  # noqa: E402
    N, SR, STEMS, bp, convolve_stereo, fr, hp, integrated_lufs, lp, make_ir, new_track, pan_gains, peak_eq, pink,
    rng, secs, shelf_low, smooth_random, t_axis, undb, white, write,
)

R = rng(1979)
BEAT = 0.5
SWING = 0.64  # position of the swung off-beat inside the beat


def bt(origin, b):
    """Beat position b (x.5 = swung off-beat) -> seconds."""
    k = np.floor(b)
    f = b - k
    f2 = f / 0.5 * SWING if f < 0.5 else SWING + (f - 0.5) / 0.5 * (1 - SWING)
    return origin + (k + f2) * BEAT


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


EV = {"bass": [], "vib": [], "ep": [], "cel": [], "drum": [], "brass": [], "bwomp": []}
THEREMIN = []  # (midi points [(t, m)], amp points [(t, a)])
SWIRL = []   # (t0, t1, level)
ROLLS = []   # (t0, t1, v0, v1)
LOG = []
STOPS = []  # (silence start, silence end, fade-out s): the score stops dead in these windows


def note(inst, t, m, v, dur, log=True, fall=0.0):
    j = R.uniform(-0.004, 0.004) if inst not in ("drum", "brass") else R.uniform(-0.002, 0.002)
    EV[inst].append((t + j, m, float(np.clip(v + R.uniform(-0.03, 0.03), 0.05, 1.0)), dur, fall))
    if log:
        LOG.append((t, inst, m, v, dur))


def drum(t, kind, v):
    EV["drum"].append((t + R.uniform(-0.003, 0.003), kind, float(np.clip(v * R.uniform(0.9, 1.05), 0.02, 1)), 0, 0))


# chord name -> (root pitch class, chord tones in semitones above the root)
CH = {
    "Em6": (4, [0, 3, 7, 9]), "Em7": (4, [0, 3, 7, 10]), "Em9": (4, [0, 3, 7, 10]), "Am7": (9, [0, 3, 7, 10]),
    "Am6": (9, [0, 3, 7, 9]), "B7": (11, [0, 4, 7, 10]), "B7sus": (11, [0, 5, 7, 10]), "C7": (0, [0, 4, 7, 10]),
    "Cmaj7": (0, [0, 4, 7, 11]), "F#m7b5": (6, [0, 3, 6, 10]), "E69": (4, [0, 4, 7, 9]), "A6": (9, [0, 4, 7, 9]),
    "D7": (2, [0, 4, 7, 10]),
}
# electric-piano voicings (midi)
VOI = {
    "Em6": [55, 59, 61, 64], "Em7": [55, 59, 62, 64], "Em9": [55, 59, 62, 66], "Am7": [55, 60, 64, 69],
    "Am6": [54, 60, 64, 69], "B7": [54, 57, 59, 63], "B7sus": [54, 57, 59, 64], "C7": [55, 58, 60, 64],
    "Cmaj7": [59, 64, 67, 72], "F#m7b5": [54, 57, 60, 64], "E69": [56, 61, 66, 71], "A6": [57, 61, 64, 66],
    "D7": [54, 57, 60, 62], "EmM7": [55, 59, 63, 64],
}
bass_prev = [40]


def nearest(pc, ref, lo=28, hi=47):
    cands = [m for m in range(lo, hi + 1) if m % 12 == pc]
    return min(cands, key=lambda m: abs(m - ref))


def walk(O, b0, chords, nxt, vel=0.72, legato=0.92, ghost=0.3, stacc=False):
    """Walking bass: root, two chord tones, chromatic approach into the next chord."""
    b = b0
    for i, (name, nb) in enumerate(chords):
        pc, tones = CH[name]
        r = nearest(pc, bass_prev[0])
        npc = CH[chords[i + 1][0]][0] if i + 1 < len(chords) else CH[nxt][0]
        if nb == 1:
            seq = [r]
        else:
            up = r <= 38 if R.uniform() < 0.8 else r > 38
            mids = [tones[1], tones[2]] if up else [tones[3] - 12, tones[2] - 12]
            seq = [r] + [r + x for x in mids[:nb - 2]]
            tgt = nearest(npc, seq[-1], 28, 50)
            appr = min((a for a in (tgt - 1, tgt + 1) if a != seq[-1]), key=lambda a: abs(a - seq[-1]))
            seq.append(appr)
        for k, m in enumerate(seq):
            dur = BEAT * (0.38 if stacc else legato)
            note("bass", bt(O, b + k), m, vel * (1.0 if k == 0 else 0.86), dur)
        if nb >= 3 and R.uniform() < ghost and not stacc:
            note("bass", bt(O, b + nb - 1.5), seq[-2], vel * 0.4, 0.1)
        bass_prev[0] = seq[-1]
        b += nb


def groove(O, b0, b1, style="full", v=1.0):
    for b in range(b0, b1):
        t = bt(O, b)
        bb = b % 4
        if style in ("full", "light"):
            drum(t, "ride", (0.5 if bb in (1, 3) else 0.42) * v)
            if bb in (1, 3):
                drum(bt(O, b + 0.5), "ride", 0.3 * v)
                drum(t, "slap", (0.75 if style == "full" else 0.5) * v)
                drum(t, "hat", 0.5 * v)
            if style == "full":
                drum(t, "kick", 0.32 * v)
        elif style == "tiptoe":
            if bb in (1, 3):
                drum(t, "hat", 0.4 * v)
            if bb == 3:
                drum(t, "slap", 0.25 * v)
        elif style == "sly":  # finger snaps on 2 and 4, soft ride, feathered kick
            drum(t, "ride", 0.34 * v)
            if bb in (1, 3):
                drum(t, "snap", 0.7 * v)
                drum(bt(O, b + 0.5), "ride", 0.22 * v)
            if bb == 0:
                drum(t, "kick", 0.3 * v)
        elif style == "strict":  # straight (unswung) eighth rim clicks, stern kick on 1 and 3
            drum(t, "rim", 0.55 * v)
            drum(O + (b + 0.5) * BEAT, "rim", 0.32 * v)
            drum(t, "hat", 0.35 * v)
            if bb in (0, 2):
                drum(t, "kick", 0.4 * v)


def comp(O, b0, chords, pattern=((1.5, 0.25), (3.5, 0.25)), v=0.4):
    """Electric-piano stabs. pattern: (beat in bar, length in beats)."""
    b = b0
    for name, nb in chords:
        for pb, ln in pattern:
            if pb < nb:
                for k, m in enumerate(VOI[name]):
                    note("ep", bt(O, b + pb) + 0.006 * k, m, v * (0.9 if k else 1), ln * BEAT, log=k == 0)
        b += nb


def mel(inst, O, b0, items, v):
    for pb, m, ln in items:
        note(inst, bt(O, b0 + pb), m, v, ln * BEAT)


def stab(t, voicing, bass, v=0.7, vib=None, kick=True, slap=True, dur=0.28):
    for k, m in enumerate(voicing):
        note("ep", t + 0.004 * k, m, v * 0.75, dur, log=k == 0)
    note("bass", t, bass, v, max(0.3, dur))
    if vib:
        for m in vib:
            note("vib", t, m, v * 0.8, max(0.3, dur))
    if kick:
        drum(t, "kick", 0.6 * v)
    if slap:
        drum(t, "slap", 0.9 * v)


def brass_chord(t, notes, v, dur, fall=0.0):
    for k, m in enumerate(notes):
        note("brass", t + 0.008 * k, m, v, dur, log=k == 0, fall=fall)


def arp(inst, t0, notes, step, v, dur, rep=1):
    for r_ in range(rep):
        for k, m in enumerate(notes):
            note(inst, t0 + (r_ * len(notes) + k) * step, m, v, dur, log=False)
    LOG.append((t0, inst + "-arp", notes[0], v, step * len(notes) * rep))


# caper theme in E minor (beat in bar, midi, length in beats)
A1 = [(0.5, 76, 0.3), (1.0, 78, 0.3), (1.5, 79, 0.3), (2.0, 82, 0.25), (2.5, 83, 1.2)]           # Em6
A2 = [(0.5, 88, 0.3), (1.0, 87, 0.3), (1.5, 84, 0.3), (2.0, 81, 0.6), (3.0, 78, 0.3), (3.5, 75, 0.3)]  # Am7 | B7
A3 = [(0.5, 79, 0.3), (1.0, 83, 0.3), (1.5, 82, 0.3), (2.0, 79, 0.3), (2.5, 76, 0.9)]           # Em6 | C7
A4 = [(0.5, 78, 0.3), (1.0, 75, 0.3), (1.5, 78, 0.3), (2.0, 81, 0.5), (3.0, 78, 0.3), (3.5, 75, 0.3)]  # Am7 | B7

# ================================================================== A. Campus -> lab -> the teens (0.0 - 12.0)
OA = 0.0
arp("cel", 0.02, [64, 67, 71, 76, 79, 83], 0.055, 0.42, 0.6)       # magic flourish up on the downbeat
bass_prev[0] = 40
walk(OA, 0, [("Em6", 4), ("Am7", 2), ("B7", 2), ("Em6", 2), ("C7", 2), ("Am7", 2), ("B7", 2)], "Em6", vel=0.7)
groove(OA, 0, 16, "light", 0.85)
SWIRL.append((0.0, bt(OA, 16), 0.75))
comp(OA, 0, [("Em6", 4), ("Am7", 2), ("B7", 2), ("Em6", 2), ("C7", 2), ("Am7", 2), ("B7", 2)], v=0.3)
mel("cel", OA, 0, A1, 0.5)
mel("cel", OA, 4, A2, 0.48)
mel("vib", OA, 8, A3, 0.5)
mel("vib", OA, 12, A4, 0.46)
# the teens walk in (f240 ->): full, cool groove; name-tag accents on f300 (beat 20) and f339.6 (beat 22.5)
walk(OA, 16, [("Em6", 4), ("C7", 2), ("B7", 2)], "Em6", vel=0.76, ghost=0.45)
drum(bt(OA, 16), "kick", 0.55)
groove(OA, 16, 24, "full", 0.95)
SWIRL.append((bt(OA, 16), bt(OA, 24), 0.85))
comp(OA, 16, [("Em6", 4), ("C7", 2), ("B7", 2)], pattern=((0.5, 0.2), (1.5, 0.25), (3.5, 0.25)), v=0.32)
mel("vib", OA, 16, [(0.5, 71, 0.3), (1.0, 74, 0.3), (1.5, 76, 0.3), (2.0, 79, 0.6), (3.0, 78, 0.3), (3.5, 76, 0.3)], 0.48)
for m in (79, 88):
    note("vib", bt(OA, 20), m, 0.55, 0.6)
    note("cel", bt(OA, 20) + 0.01, m + 12 if m < 84 else m, 0.35, 0.5, log=False)
for m in (78, 87):
    note("vib", bt(OA, 22.5), m, 0.52, 0.6)

# ================================================================== B. "And they had... powers." (12.0 - 15.0)
note("bass", bt(OA, 24), 28, 0.62, 1.9)
note("bass", bt(OA, 28), 36, 0.55, 1.0)
for k in range(24):                                                  # celesta tremolo arpeggio, Em(maj7)
    m = [64, 67, 71, 75, 79, 75, 71, 67][k % 8] + 12
    note("cel", bt(OA, 24) + k * BEAT / 3, m, 0.22 + 0.006 * k, 0.4, log=k == 0)
for k in range(12):                                                  # ... then Cmaj7(#11)
    m = [72, 76, 79, 83, 90, 83][k % 6]
    note("cel", bt(OA, 28) + k * BEAT / 3, m, 0.3, 0.4, log=k == 0)
for k, m in enumerate((71, 75, 79)):
    note("vib", fr(389) + 0.03 * k, m, 0.42, 1.6)
for k, m in enumerate((59, 64, 67, 72)):
    note("ep", bt(OA, 28) + 0.02 * k, m, 0.2, 0.9, log=k == 0)
THEREMIN.append(([(12.33, 71), (12.6, 71), (12.85, 76), (12.96, 76), (13.15, 83), (13.95, 83), (14.15, 79), (14.45, 79),
                  (14.6, 78), (14.75, 76), (15.0, 76)],
                 [(12.33, 0), (12.6, 0.7), (12.96, 0.8), (13.15, 1), (14.0, 0.9), (14.8, 0.6), (15.05, 0)]))
SWIRL.append((bt(OA, 24), bt(OA, 30), 0.35))
ROLLS.append((fr(372), fr(389) - 0.01, 0.05, 0.35))

# ================================================================== C1. Spoons and fuses (15.0 - 19.67)
note("bass", bt(OA, 30), 35, 0.6, 0.4)                               # pickup into bar 9
note("bass", bt(OA, 31), 39, 0.62, 0.4)
drum(bt(OA, 31), "hat", 0.4)
drum(bt(OA, 31), "slap", 0.35)
for b, m in ((32, 40), (33, 43), (34, 45), (35, 47)):               # tiptoe staccato: "They could bend spoons..."
    note("bass", bt(OA, b), m, 0.58, 0.18)
    note("bass", bt(OA, b + 0.5), m - 12 if m > 40 else m, 0.3, 0.1)
groove(OA, 32, 36, "tiptoe", 0.8)
SWIRL.append((bt(OA, 32), bt(OA, 36), 0.4))
comp(OA, 32, [("Em6", 4)], pattern=((1.5, 0.2), (3.5, 0.2)), v=0.26)
mel("cel", OA, 32, [(0.5, 76, 0.25), (1.0, 79, 0.25), (1.5, 83, 0.25), (2.0, 82, 0.6)], 0.42)
for k, m in enumerate((88, 83, 79, 76, 71)):                       # the spoon droops (f525 = beat 35)
    note("vib", bt(OA, 35) + 0.07 * k, m, 0.5 - 0.05 * k, 0.25, log=k == 0)
walk(OA, 36, [("Am7", 2), ("B7", 2)], "Em6", vel=0.66, ghost=0, stacc=True)
groove(OA, 36, 38, "light", 0.75)
comp(OA, 36, [("Am7", 2), ("B7", 2)], pattern=((0.0, 0.2), (1.5, 0.2)), v=0.26)
ROLLS.append((bt(OA, 38), fr(590) - 0.01, 0.12, 0.75))
stab(fr(590), [52, 55, 59, 64], 28, 0.85, vib=[83, 88])             # stop-time hit on the fuse POP
note("cel", fr(590) + 0.01, 95, 0.4, 0.4)
STOPS.append((fr(590) + 0.25, fr(610) - 0.01, 0.1))

# ================================================================== C2. Ghosts, the stunned scientists, the years (20.33 - 28.37)
OC = fr(610)  # beats on f610 + 15k: the stamps land on beats 12-15 (f790, 805, 820, 835)
bass_prev[0] = 40
walk(OC, 0, [("Em6", 4), ("Am7", 2), ("B7", 2)], "Em6", vel=0.7)
groove(OC, 0, 8, "light", 0.8)
SWIRL.append((OC, bt(OC, 8), 0.7))
comp(OC, 0, [("Em6", 4), ("Am7", 2), ("B7", 2)], v=0.28)
mel("cel", OC, 0, A1, 0.46)
for k, m in enumerate((71, 75, 79)):                                 # spooky vibes chord under the ghost (f653)
    note("vib", fr(653) + 0.05 * k, m, 0.3, 1.1)
mel("vib", OC, 4, A2, 0.44)
walk(OC, 8, [("Em6", 1)], "C7", vel=0.7)
groove(OC, 8, 9, "light", 0.8)
mel("vib", OC, 8, [(0.0, 76, 0.3), (0.5, 79, 0.3)], 0.42)
stab(bt(OC, 9), [55, 58, 60, 64], 36, 0.8, vib=[76, 82])           # "stunned": stop-time C7 stab (f745)
STOPS.append((bt(OC, 9) + 0.22, bt(OC, 10) - 0.01, 0.06))
bass_prev[0] = 36
walk(OC, 10, [("C7", 2)], "Am7", vel=0.7)
groove(OC, 10, 12, "light", 0.8)
comp(OC, 10, [("C7", 2)], pattern=((0.5, 0.25), (1.5, 0.25)), v=0.28)
for k, (m, ch, bm, vm) in enumerate(((45, "Am7", 33, 76), (48, "Am7", 36, 79), (47, "B7", 35, 83), (51, "B7", 39, 87))):
    tb = bt(OC, 12 + k)                                              # "For years, the lab believed them": on the stamps
    note("bass", tb, bm + 12 if bm < 40 else bm, 0.72, 0.36)
    for j, m in enumerate(VOI[ch]):
        note("ep", tb + 0.004 * j, m, 0.3, 0.3, log=j == 0)
    note("vib", tb, vm, 0.5, 0.4)
    note("cel", tb + 0.005, vm + 12, 0.3, 0.3, log=False)
    drum(tb, "kick", 0.5)
    drum(tb, "slap", 0.6)
    drum(tb, "ride", 0.4)
    drum(bt(OC, 12.5 + k), "ride", 0.25)
STOPS.append((fr(851), fr(905) - 0.01, 0.03))                       # "But here's the thing..." stops dead

# ================================================================== D. James Randi: a sly new groove (30.17 - 43.0)
OD = fr(935)  # the chair stops; beat 7 = f1040 (typing), 11 = f1100 (sheet), 16 = f1175 (bin), 18 = f1205 (strict)
note("bass", bt(OD, -2), 36, 0.62, 0.4)                              # "dun ... dun ..."
note("bass", bt(OD, -1), 35, 0.66, 0.4)
drum(bt(OD, -2), "kick", 0.4)
drum(bt(OD, -1), "kick", 0.45)
note("vib", bt(OD, -2), 72, 0.3, 0.4)
note("vib", bt(OD, -1), 71, 0.32, 0.4)
brass_chord(OD, [40, 52, 59, 63, 67], 0.75, 1.0)                    # ... DUNNN: Em(maj7) reveal sting
note("bass", OD, 28, 0.85, 1.0)
drum(OD, "kick", 0.75)
drum(OD, "crash", 0.45)
arp("cel", OD + 0.03, [83, 87, 91, 95], 0.05, 0.36, 0.5)


def ostinato(O, b0, root, bars=1, v=0.7, first=True):
    for k in range(bars):
        for pb, iv, ln in ((0.0, 0, 0.9), (1.5, 3, 0.4), (2.0, 5, 0.4), (2.5, 6, 0.4), (3.0, 7, 0.9)):
            if pb == 0.0 and not first and k == 0:
                continue
            note("bass", bt(O, b0 + 4 * k + pb), root + iv, v * (1.0 if pb in (0.0, 3.0) else 0.82), ln * BEAT)


ostinato(OD, 0, 40, 1, first=False)
groove(OD, 1, 4, "sly", 0.85)
comp(OD, 0, [("Em9", 4)], pattern=((1.0, 0.25), (2.5, 0.25)), v=0.3)
mel("vib", OD, 0, [(2.5, 83, 0.3), (3.0, 81, 0.3), (3.5, 79, 0.3)], 0.44)
stab(bt(OD, 4), [55, 59, 62, 64], 40, 0.62, vib=[76], slap=False)    # "On purpose." (card f998): tiny stop
drum(bt(OD, 4), "snap", 0.8)
STOPS.append((bt(OD, 4) + 0.22, bt(OD, 6) - 0.01, 0.06))
for b, m in ((6, 35), (6.5, 36), (7, 38), (7.5, 39)):               # pickup as the typing starts (f1040)
    note("bass", bt(OD, b), m, 0.6, 0.2)
drum(bt(OD, 6), "hat", 0.4)
drum(bt(OD, 7), "snap", 0.6)
ostinato(OD, 8, 40, 2)
groove(OD, 8, 18, "sly", 0.9)
SWIRL.append((bt(OD, 8), bt(OD, 18), 0.45))
comp(OD, 8, [("Em9", 4), ("Em9", 4)], pattern=((1.0, 0.25), (2.5, 0.25)), v=0.3)
mel("vib", OD, 8, [(0.5, 76, 0.3), (1.0, 79, 0.3), (1.5, 81, 0.3), (2.0, 82, 0.4), (2.5, 83, 0.9)], 0.48)
arp("cel", bt(OD, 11), [83, 86, 90, 95], 0.04, 0.33, 0.4)          # the sheet is pulled (f1100)
mel("vib", OD, 12, [(0.0, 86, 0.3), (0.5, 83, 0.3), (1.0, 81, 0.3), (1.5, 79, 0.6), (3.0, 78, 0.3), (3.5, 76, 0.5)], 0.44)
note("bass", bt(OD, 16), 40, 0.7, 0.9 * BEAT)                       # "Nobody followed them." + bin (f1176)
note("bass", bt(OD, 17.5), 43, 0.55, 0.2)
comp(OD, 16, [("Em9", 2)], pattern=((1.0, 0.25),), v=0.28)
groove(OD, 16, 18, "sly", 0.8)
EV["bwomp"].append((bt(OD, 16) + 0.03, 52, 0.75, 0.42, 47))
# strict (f1205 = beat 18): stern straight eighths, marcato bass and piano, tension up to the fizzle
for b, m in ((18, 40), (19, 40), (20, 36), (21, 36), (22, 35), (22.5, 35)):
    note("bass", OD + b * BEAT, m, 0.7, 0.2)
for b, ch in ((18, "Em7"), (19, "Em7"), (20, "C7"), (21, "C7"), (22, "B7")):
    for j, m in enumerate(VOI[ch]):
        note("ep", OD + b * BEAT + 0.003 * j, m, 0.3, 0.16, log=j == 0)
groove(OD, 18, 23, "strict", 0.8)
mel("vib", OD, 18, [(0.0, 76, 0.2), (1.0, 76, 0.2), (2.0, 76, 0.2), (3.0, 76, 0.2)], 0.36)
note("bass", OD + 23 * BEAT, 35, 0.75, 1.3)                         # sustained B7 ... deflated by a tape stop
for j, m in enumerate(VOI["B7"]):
    note("ep", OD + 23 * BEAT + 0.004 * j, m, 0.3, 1.2, log=j == 0)
for m in (75, 78, 81):
    note("vib", OD + 23 * BEAT, m, 0.4, 1.2)
drum(OD + 23 * BEAT, "kick", 0.45)
drum(OD + 23 * BEAT, "ride", 0.4)
DEFLATE = (fr(1290), 0.65)                                           # tape-stop start (s), length (s)
STOPS.append((fr(1290) + 0.64, fr(1350) - 0.01, 0.01))

# ================================================================== E. Press conference 1983 (45.0 - 53.0)
OE = fr(1350)  # beat 10 = f1500 (lean), 12 = f1530 (mic), 16 = f1590 (stops dead)
bass_prev[0] = 40
stab(OE, [55, 59, 64, 67], 40, 0.8, vib=[83], kick=True)
walk(OE, 0, [("Em6", 4), ("Am7", 2), ("B7", 2), ("Em6", 2)], "C7", vel=0.74, ghost=0.4)
groove(OE, 0, 10, "full", 0.9)
SWIRL.append((OE, bt(OE, 10), 0.8))
comp(OE, 0, [("Em6", 4), ("Am7", 2), ("B7", 2), ("Em6", 2)], v=0.32)
mel("cel", OE, 0, A1, 0.48)
mel("vib", OE, 4, A2, 0.46)
for j, m in enumerate(VOI["B7"]):
    note("ep", bt(OE, 7.5) + 0.004 * j, m, 0.32, 0.2, log=j == 0)  # Randi's gesture (f1464)
note("bass", bt(OE, 10), 36, 0.6, 0.4)                               # the lean: drums out, thinner
note("bass", bt(OE, 11), 35, 0.6, 0.4)
comp(OE, 10, [("C7", 1), ("B7", 1)], pattern=((0.0, 0.8),), v=0.24)
groove(OE, 10, 12, "tiptoe", 0.6)
for k in range(8):                                                   # suspense: B pedal, sus -> dominant, hush
    note("bass", bt(OE, 12 + k * 0.5), 35, 0.42 + 0.02 * k, 0.15, log=k == 0)
for k in range(24):
    ch = (69, 71, 76) if k < 12 else (69, 71, 75)
    note("vib", bt(OE, 12) + k * BEAT / 3, ch[k % 3], 0.18 + 0.008 * k, 0.3, log=k in (0, 12))
SWIRL.append((bt(OE, 12), fr(1589), 0.3))
STOPS.append((fr(1589) + 0.01, fr(1655) - 0.01, 0.025))             # dead silence before "we cheat."

# ================================================================== F. HIT on "cheat" and back in (55.17 - 60.8)
OF = fr(1655)  # beat 13 = f1850 (spotlight), 17 = f1910 (spoon)
brass_chord(OF, [40, 47, 52, 55, 59, 64], 0.95, 0.75, fall=-3.0)    # BWAAH (falls off)
note("bass", OF, 28, 0.95, 0.9)
drum(OF, "kick", 0.95)
drum(OF, "crash", 0.85)
arp("cel", OF + 0.02, [88, 91, 95, 100], 0.045, 0.4, 0.5)
bass_prev[0] = 40
walk(OF, 2, [("Em6", 2), ("Am7", 2), ("B7", 2), ("Em6", 2)], "C7", vel=0.66, ghost=0.2)
note("bass", bt(OF, 10), 36, 0.62, 0.4)
groove(OF, 2, 10, "light", 0.75)
SWIRL.append((bt(OF, 2), bt(OF, 11), 0.6))
comp(OF, 2, [("Em6", 2), ("Am7", 2), ("B7", 2), ("Em6", 2), ("C7", 2)], pattern=((0.0, 0.8),), v=0.24)
mel("vib", OF, 4, [(0.5, 88, 0.3), (1.0, 87, 0.3), (1.5, 84, 0.3), (2.0, 81, 0.6), (3.0, 78, 0.3), (3.5, 75, 0.3)], 0.42)
mel("cel", OF, 8, [(0.5, 79, 0.3), (1.0, 83, 0.3), (1.5, 82, 0.3), (2.0, 79, 0.3)], 0.4)
note("bass", bt(OF, 10.5), 35, 0.55, 0.12)                          # "ba-
note("vib", bt(OF, 10.5), 83, 0.4, 0.12)
stab(bt(OF, 11), [55, 59, 61, 64], 28, 0.66, vib=[76, 83])          # -dum" button (f1820)
STOPS.append((bt(OF, 11) + 0.3, fr(1850) - 0.01, 0.1))
# the stage: spotlight hit (f1850), mystic vamp (callback of the powers), spoon (f1910), build to the name
note("bass", bt(OF, 13), 28, 0.8, 1.6)
drum(bt(OF, 13), "kick", 0.8)
brass_chord(bt(OF, 13), [40, 52, 59, 63], 0.45, 1.2)
for k in range(24):
    m = [64, 67, 71, 75, 79, 75, 71, 67][k % 8] + 12
    note("cel", bt(OF, 13) + 0.25 + k * BEAT / 3, m, 0.2 + 0.005 * k, 0.4, log=k == 0)
THEREMIN.append(([(62.0, 71), (62.3, 71), (62.55, 76), (63.1, 76), (63.3, 79), (63.6, 79), (63.75, 83), (64.4, 83),
                  (64.55, 79), (64.9, 79), (65.0, 78), (65.2, 76), (65.45, 76)],
                 [(62.0, 0), (62.3, 0.6), (63.0, 0.8), (63.75, 1), (64.6, 0.85), (65.2, 0.5), (65.5, 0)]))
SWIRL.append((bt(OF, 13), bt(OF, 20), 0.35))
for k, m in enumerate((100, 95, 91, 88, 83, 79)):                  # the spoon bends (f1910 = beat 17)
    note("cel", bt(OF, 17) + 0.06 * k, m, 0.42 - 0.03 * k, 0.3, log=k == 0)
note("bass", bt(OF, 17), 36, 0.6, 1.4)
for j, m in enumerate(VOI["Cmaj7"]):
    note("ep", bt(OF, 17) + 0.01 * j, m, 0.22, 1.4, log=j == 0)
note("bass", bt(OF, 19), 33, 0.6, 0.45)
for j, m in enumerate(VOI["Am7"]):
    note("ep", bt(OF, 19) + 0.01 * j, m, 0.22, 0.45, log=j == 0)
for k, b in enumerate((20, 21, 22, 23)):                             # "Today, he's known as..." dominant build
    note("bass", bt(OF, b), 35, 0.55 + 0.06 * k, 0.4)
    for j, m in enumerate(VOI["B7"]):
        note("ep", bt(OF, b) + 0.004 * j, m, 0.2 + 0.03 * k, 0.3, log=j == 0)
    drum(bt(OF, b), "kick", 0.3 + 0.08 * k)
mel("vib", OF, 20, [(0.0, 75, 0.4), (1.0, 78, 0.4), (2.0, 81, 0.4), (3.0, 83, 0.4)], 0.4)
ROLLS.append((bt(OF, 21), fr(2008) - 0.01, 0.1, 0.9))

# ================================================================== G. "Banachek": warm triumphant ta-da + tag (66.93 - 70.8)
OG = fr(2008)  # beat 5 = 69.43 s: the final button
brass_chord(OG, [40, 52, 56, 59, 61, 66], 0.85, 1.6)                # E6/9 ta-da
note("bass", OG, 28, 0.9, 1.5)
note("bass", OG + 0.005, 40, 0.5, 1.5, log=False)
for j, m in enumerate(VOI["E69"]):
    note("ep", OG + 0.01 * j, m, 0.32, 1.5, log=j == 0)
for m in (80, 83, 85, 88):
    note("vib", OG + 0.02, m, 0.45, 1.6)
arp("cel", OG + 0.03, [88, 92, 95, 100, 104], 0.05, 0.4, 0.8)
drum(OG, "kick", 0.85)
drum(OG, "crash", 0.7)
SWIRL.append((OG, bt(OG, 5), 0.45))
groove(OG, 2, 5, "light", 0.7)
note("bass", bt(OG, 2), 33, 0.62, 0.9)                               # A6 (IV) ...
for j, m in enumerate(VOI["A6"]):
    note("ep", bt(OG, 2) + 0.01 * j, m, 0.26, 0.9, log=j == 0)
note("bass", bt(OG, 3), 37, 0.55, 0.4)
note("bass", bt(OG, 3.5), 38, 0.45, 0.2)
note("bass", bt(OG, 4), 35, 0.62, 0.45)                              # ... B7 ...
for j, m in enumerate(VOI["B7"]):
    note("ep", bt(OG, 4) + 0.01 * j, m, 0.26, 0.45, log=j == 0)
mel("vib", OG, 2, [(0.0, 85, 0.4), (0.5, 88, 0.3), (1.0, 90, 0.4), (1.5, 88, 0.3), (2.0, 87, 0.4), (2.5, 90, 0.3)], 0.44)
mel("cel", OG, 2, [(0.0, 97, 0.3), (1.0, 102, 0.3), (2.0, 99, 0.3)], 0.25)
BTN = bt(OG, 5)                                                      # ... E6/9 button and the final sparkle
brass_chord(BTN, [40, 52, 56, 59, 61, 64], 0.6, 1.2)
note("bass", BTN, 28, 0.8, 1.2)
note("bass", BTN + 0.005, 40, 0.45, 1.2, log=False)
for j, m in enumerate(VOI["E69"]):
    note("ep", BTN + 0.01 * j, m, 0.28, 1.2, log=j == 0)
for m in (80, 83, 88, 92):
    note("vib", BTN, m, 0.45, 1.3)
arp("cel", BTN + 0.05, [88, 92, 95, 100, 104, 107], 0.06, 0.32, 0.9)
drum(BTN, "kick", 0.5)
drum(BTN, "slap", 0.4)
drum(BTN, "crash", 0.4)


# ================================================================== SYNTHS
def bass_note(m, vel, dur, seed):
    """Upright bass pizzicato: plucked-string partials, pitch settle, finger thump, damping."""
    r = rng(seed)
    f0 = mtof(m)
    L = dur + 0.22
    n = secs(L)
    t = t_axis(n)
    tau0 = 1.1 * (1 - 0.35 * np.clip((m - 28) / 24, 0, 1))
    glide = 1 + 0.008 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f0 * glide) / SR
    out = np.zeros(n)
    pos = 0.19 + r.uniform(-0.02, 0.02)
    for k in range(1, 26):
        fk = k * f0
        if fk > 4500:
            break
        a = abs(np.sin(np.pi * k * pos)) / k ** 0.85 * np.exp(-fk / (700 + 1400 * vel))
        tk = tau0 / (1 + 0.45 * (k - 1))
        out += a * np.sin(k * ph + r.uniform(0, 6.28)) * np.exp(-t / tk)
    out *= np.clip(t / 0.003, 0, 1)
    th = lp(r.standard_normal(n), 350) * np.exp(-t / 0.01) * 0.5 + bp(r.standard_normal(n), 900, 3500) * np.exp(-t / 0.003) * 0.12
    out += th * vel
    rel = t > dur
    out[rel] *= np.exp(-(t[rel] - dur) / 0.05)
    out = np.tanh(1.4 * out) / np.tanh(1.4)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * (0.2 + vel) ** 1.4


def vib_note(m, vel, dur, seed, t0):
    """Vibraphone: tuned-bar modes (1, 3.98, 9.2), resonator tremolo from the motor (5.6 Hz, global phase)."""
    r = rng(seed)
    f0 = mtof(m)
    T1 = float(np.clip(3.2 * 2 ** (-(m - 60) / 24), 1.0, 5.0))
    L = min(dur + 0.5, T1 * 1.5) if dur < T1 else T1 * 1.5
    n = secs(max(L, 0.2))
    t = t_axis(n)
    motor = 1 + 0.32 * np.sin(2 * np.pi * 5.6 * (t0 + t))
    out = np.sin(2 * np.pi * f0 * t) * np.exp(-t / T1) * motor
    out += (0.22 * vel + 0.05) * np.sin(2 * np.pi * f0 * 3.98 * t + r.uniform(0, 6)) * np.exp(-t / 0.35)
    if f0 * 9.2 < 16000:
        out += 0.06 * vel * np.sin(2 * np.pi * f0 * 9.2 * t + r.uniform(0, 6)) * np.exp(-t / 0.07)
    out *= np.clip(t / 0.0015, 0, 1)
    out += lp(r.standard_normal(n), 2200) * np.exp(-t / 0.002) * 0.12 * vel
    rel = t > dur
    out[rel] *= np.exp(-(t[rel] - dur) / 0.09)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * vel ** 1.3


def cel_note(m, vel, dur, seed):
    """Celesta: hammered steel plate over a wooden resonator - pure fundamental, soft octave, a short bright ping."""
    r = rng(seed)
    f0 = mtof(m)
    T = float(np.clip(1.5 * 2 ** (-(m - 72) / 16), 0.3, 1.8))
    L = min(dur + 0.35, T * 2.0)
    n = secs(max(L, 0.15))
    t = t_axis(n)
    out = np.sin(2 * np.pi * f0 * t) * np.exp(-t / T)
    out += 0.16 * np.sin(2 * np.pi * 2 * f0 * t + r.uniform(0, 6)) * np.exp(-t / (T * 0.45))
    if f0 * 4.02 < 15000:
        out += 0.07 * vel * np.sin(2 * np.pi * 4.02 * f0 * t + r.uniform(0, 6)) * np.exp(-t / 0.05)
    out *= np.clip(t / 0.001, 0, 1)
    out += lp(r.standard_normal(n), 5000) * np.exp(-t / 0.0012) * 0.06 * vel
    rel = t > dur
    out[rel] *= np.exp(-(t[rel] - dur) / 0.25)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * vel ** 1.2


def ep_note(m, vel, dur, seed):
    """FM electric piano (tine): 1:1 FM with decaying index, a short tine ping, soft drive."""
    r = rng(seed)
    f0 = mtof(m)
    tau = float(np.clip(2.2 * 2 ** (-(m - 60) / 18), 0.5, 3.0))
    L = dur + 0.2
    n = secs(L)
    t = t_axis(n)
    idx = (0.5 + 1.8 * vel) * np.exp(-t / 0.22) + 0.25
    y = np.sin(2 * np.pi * f0 * t + idx * np.sin(2 * np.pi * f0 * t + r.uniform(0, 6))) * np.exp(-t / tau)
    y += 0.12 * vel * np.sin(2 * np.pi * f0 * 7.07 * t) * np.exp(-t / 0.018)
    y *= np.clip(t / 0.002, 0, 1)
    rel = t > dur
    y[rel] *= np.exp(-(t[rel] - dur) / 0.07)
    y = np.tanh(1.3 * y)
    y[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return y * vel ** 1.2


def brass_note(m, vel, dur, seed, fall=0.0):
    """Section brass (trumpet/trombone-ish): harmonic stack with a swelling-then-closing brightness, a little
    vibrato, optional fall-off at the end (semitones)."""
    r = rng(seed)
    L = dur + 0.25
    n = secs(L)
    t = t_axis(n)
    bend = 2 ** (fall / 12 * np.clip((t - dur * 0.45) / (dur * 0.55), 0, 1) ** 1.6) if fall else 1.0
    f = mtof(m) * bend * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + r.uniform(0, 6)) * np.clip(t / 0.3, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR + r.uniform(0, 6)
    fc = 500 + 1700 * vel * (np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.35) * 0.7 + 0.3)
    out = np.zeros(n)
    for k in range(1, 40):
        if k * mtof(m) > 5000:
            break
        out += np.sin(k * ph) / k * np.exp(-k * f / fc)
    env = np.clip(t / 0.025, 0, 1) * np.where(t < dur, 1 - 0.3 * np.clip(t / dur, 0, 1), np.exp(-(t - dur) / 0.08))
    out = np.tanh(1.2 * out * env)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * vel


def theremin(points, amps, seed):
    """Theremin-like lead: continuous pitch with glides, slow wide vibrato, nearly pure tone."""
    t0, t1 = points[0][0], points[-1][0] + 0.1
    n = secs(t1 - t0)
    t = t_axis(n) + t0
    m = np.interp(t, [p[0] for p in points], [p[1] for p in points])
    a = np.interp(t, [p[0] for p in amps], [p[1] for p in amps])
    vib = 0.28 * np.clip((t - t0) / 0.4, 0, 1) * np.sin(2 * np.pi * 5.7 * t) * (1 + 0.2 * smooth_random(n, 0.7, seed))
    f = 440 * 2 ** ((m + vib - 69) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.16 * np.sin(2 * ph + 0.4) + 0.05 * np.sin(3 * ph + 1.1)
    return t0, x * a


RIDE_F = np.sort(rng(77).uniform(2900, 9800, 14))
RIDE_A = rng(78).uniform(0.3, 1.0, 14)
CRASH_F = np.sort(rng(79).uniform(2500, 11000, 24))


def drum_hit(kind, vel, seed):
    r = rng(seed)
    if kind == "ride":  # brush tap on a ride cymbal
        L = 0.9
        n = secs(L)
        t = t_axis(n)
        x = np.zeros(n)
        for f, a in zip(RIDE_F, RIDE_A):
            ff = f * r.uniform(0.995, 1.005)
            x += a * np.sin(2 * np.pi * ff * t + r.uniform(0, 6)) * np.exp(-t / (0.5 * 3000 / ff + 0.1))
        x = x / 6 + hp(r.standard_normal(n), 5000) * np.exp(-t / 0.012) * 0.6
        x += np.sin(2 * np.pi * 760 * t) * np.exp(-t / 0.25) * 0.08
        return x * np.clip(t / 0.0007, 0, 1) * vel
    if kind == "crash":  # brushed/soft-mallet crash
        L = 2.4
        n = secs(L)
        t = t_axis(n)
        x = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(0.6, 1.3)) for f in CRASH_F) / 9
        x += hp(r.standard_normal(n), 3500) * (np.exp(-t / 0.04) * 0.7 + np.exp(-t / 0.8) * 0.25)
        return lp(x, 9000) * np.clip(t / 0.002, 0, 1) * vel
    if kind == "slap":  # brush slap on the snare
        L = 0.35
        n = secs(L)
        t = t_axis(n)
        x = bp(r.standard_normal(n), 500, 8000) * (np.exp(-t / 0.035) * 0.9 + np.exp(-t / 0.14) * 0.18)
        x += np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.045) * 0.35
        x += bp(r.standard_normal(n), 2500, 7000) * np.exp(-t / 0.09) * 0.2
        att = np.clip(t / 0.006, 0, 1)
        return x * att * vel
    if kind == "hat":  # hi-hat foot chick
        L = 0.12
        n = secs(L)
        t = t_axis(n)
        x = hp(r.standard_normal(n), 6000) * np.exp(-t / 0.018) * 0.5 + bp(r.standard_normal(n), 300, 900) * np.exp(-t / 0.008) * 0.2
        return x * np.clip(t / 0.001, 0, 1) * vel
    if kind == "kick":  # feathered kick
        L = 0.4
        n = secs(L)
        t = t_axis(n)
        f = 50 + 45 * np.exp(-t / 0.03)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
        x += lp(r.standard_normal(n), 600) * np.exp(-t / 0.01) * 0.25
        return x * np.clip(t / 0.002, 0, 1) * vel
    if kind == "rim":  # cross-stick click
        L = 0.1
        n = secs(L)
        t = t_axis(n)
        x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, a, tau in ((1650, 1, 0.012), (3050, 0.5, 0.007),
                                                                                  (4700, 0.25, 0.004)))
        x += bp(r.standard_normal(n), 1000, 6000) * np.exp(-t / 0.002) * 0.6
        return x * 0.6 * vel
    if kind == "snap":  # finger snap
        L = 0.15
        n = secs(L)
        t = t_axis(n)
        x = bp(r.standard_normal(n), 1300, 5500) * np.exp(-t / 0.006) * 1.2
        x += np.sin(2 * np.pi * 2150 * t) * np.exp(-t / 0.01) * 0.3
        return x * np.clip(t / 0.0005, 0, 1) * vel
    raise ValueError(kind)


def swirl(t0, t1, level, seed):
    """Brush circling on the snare: band-limited noise, one sweep per beat, accents near 2 and 4."""
    n = secs(t1 - t0)
    t = t_axis(n) + t0
    ph = (t - OA) / BEAT
    sweep = (0.5 - 0.5 * np.cos(2 * np.pi * ph)) ** 1.5
    x = bp(pink(n, seed), 1800, 9000) * (0.35 + 0.65 * sweep) * (1 + 0.15 * smooth_random(n, 3, seed + 1))
    e = np.clip((t - t0) / 0.06, 0, 1) * np.clip((t1 - t) / 0.08, 0, 1)
    return x * e * level * 0.06


def roll(t0, t1, v0, v1, seed):
    """Brush roll crescendo (dense taps + noise)."""
    n = secs(t1 - t0)
    t = t_axis(n)
    r = rng(seed)
    env = v0 + (v1 - v0) * (t / (t1 - t0)) ** 2
    am = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * t + r.uniform(0, 6)))
    return bp(white(n, seed), 900, 8000) * env * am * 0.12


def bwomp(m_from, vel, dur, m_to, seed):
    """Muted trombone 'bwomp': harmonic stack sliding down, plunger formant opening and closing."""
    n = secs(dur + 0.15)
    t = t_axis(n)
    f = mtof(m_from) * (mtof(m_to) / mtof(m_from)) ** np.clip((t - 0.06) / dur, 0, 1)
    f *= 1 + 0.004 * np.sin(2 * np.pi * 5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    fc = 350 + 900 * np.sin(np.pi * np.clip(t / (dur * 0.7), 0, 1)) ** 2
    out = np.zeros(n)
    for k in range(1, 40):
        fk = k * f
        w = 1 / k ** 0.6 * np.exp(-((fk - fc) / (0.6 * fc)) ** 2) + 0.15 / k
        out += w * np.sin(k * ph) * (fk < 6000)
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur + 0.1 - t) / 0.12, 0, 1)
    return np.tanh(1.5 * out * env) * vel


# ================================================================== RENDER
PAN = {"bass": 0.0, "ep": -0.35, "brass": 0.1}
SEEDS = {"bass": 1, "vib": 2, "ep": 3, "drum": 4, "cel": 5, "brass": 6}


def render(inst):
    tr = new_track()
    for i, (t, m, v, d, fall) in enumerate(sorted(EV[inst], key=lambda e: e[0])):
        seed = SEEDS[inst] * 10000 + i
        if inst == "bass":
            x, p = bass_note(m, v, d, seed), 0.0
        elif inst == "vib":
            x, p = vib_note(m, v, d, seed, t), float(np.clip(0.15 + (m - 72) / 40, -0.1, 0.5))
        elif inst == "cel":
            x, p = cel_note(m, v, d, seed), float(np.clip(-0.2 - (m - 84) / 50, -0.6, 0.1))
        elif inst == "ep":
            x, p = ep_note(m, v, d, seed), -0.35
        elif inst == "brass":
            x, p = brass_note(m, v, d, seed, fall), float(np.clip((m - 52) / 40, -0.3, 0.35))
        elif inst == "drum":
            x = drum_hit(m, v, seed)
            p = {"ride": 0.4, "crash": -0.35, "slap": -0.15, "hat": -0.3, "kick": 0.0, "rim": -0.1, "snap": 0.3}[m]
        i0 = secs(t)
        if i0 >= N or i0 < 0:
            continue
        k = min(len(x), N - i0)
        gl, gr = pan_gains(p)
        tr[i0:i0 + k, 0] += x[:k] * gl
        tr[i0:i0 + k, 1] += x[:k] * gr
    return tr


bass = render("bass")
vib = render("vib")
ep = render("ep")
cel = render("cel")
brass = render("brass")
drums = render("drum")
for j, (a, b, lv) in enumerate(SWIRL):
    x = swirl(a, b, lv, 300 + j)
    i0 = secs(a)
    k = min(len(x), N - i0)
    drums[i0:i0 + k, 0] += x[:k] * 1.1
    drums[i0:i0 + k, 1] += x[:k] * 0.85
for j, (a, b, v0, v1) in enumerate(ROLLS):
    x = roll(a, b, v0, v1, 400 + j)
    i0 = secs(a)
    drums[i0:i0 + len(x), 0] += x * 0.95
    drums[i0:i0 + len(x), 1] += x * 1.0
ther = new_track()
for j, (pts, amps) in enumerate(THEREMIN):
    t0, x = theremin(pts, amps, 600 + j)
    i0 = secs(t0)
    gl, gr = pan_gains(0.15)
    ther[i0:i0 + len(x), 0] += x * gl
    ther[i0:i0 + len(x), 1] += x * gr
    LOG.append((t0, "ther", pts[0][1], 1.0, pts[-1][0] - t0))
bw = new_track()
for j, (t, m, v, d, m2) in enumerate(EV["bwomp"]):
    x = bwomp(m, v, d, m2, 500 + j)
    i0 = secs(t)
    bw[i0:i0 + len(x)] += np.stack([x, x], axis=1)
    LOG.append((t, "bwomp", m, v, d))

# tone shaping
bass = shelf_low(peak_eq(bass, 700, 2.0, 1.0), 120, 1.5)
bass = hp(bass, 35)
vib = hp(vib, 150)
cel = lp(hp(cel, 250), 11000)
ep = lp(hp(ep, 140), 6000)
brass = lp(hp(brass, 70), 4500)
ther = lp(hp(ther, 200), 4000)
drums = hp(drums, 40)
bw = lp(hp(bw, 70), 3500)

# balance: each instrument levelled by integrated loudness relative to the bass
ref = integrated_lufs(bass)
bal = {"bass": 0.0, "vib": -1.5, "cel": -3.5, "ep": -7.0, "drums": -5.0, "brass": -1.0, "ther": -4.0, "bwomp": -3.0}
stems = {"bass": bass, "vib": vib, "cel": cel, "ep": ep, "drums": drums, "brass": brass, "ther": ther, "bwomp": bw}
for k in stems:
    stems[k] = stems[k] * undb(ref + bal[k] - integrated_lufs(stems[k]))

ir = make_ir(rt60=1.2, seed=95, predelay=0.014, bright=7000, width=1.0)
sends = {"bass": 0.06, "vib": 0.22, "cel": 0.3, "ep": 0.16, "drums": 0.14, "brass": 0.2, "ther": 0.35, "bwomp": 0.12}
dry = np.zeros((N, 2))
for k in stems:
    dry += stems[k]
wet = np.zeros((N, 2))
for k in stems:
    wet += stems[k] * sends[k]
gated = dry + convolve_stereo(wet, ir)

# tape-stop "deflate" on the fizzle: playback speed falls from 1 to 0 over DEFLATE[1] s
a0, L = secs(DEFLATE[0]), secs(DEFLATE[1])
rate = (1 - np.arange(L) / L) ** 1.3
pos = a0 + np.concatenate([[0], np.cumsum(rate)[:-1]])
for ch in range(2):
    seg = np.interp(pos, np.arange(a0, a0 + L + 2), gated[a0:a0 + L + 2, ch])
    gated[a0:a0 + L, ch] = lp(seg, 6000) * np.linspace(1, 0.6, L)

# comic stops: the score stops dead (fast fade, true silence until the re-entry)
t = np.arange(N) / SR
gate = np.ones(N)
for a, b, fo in STOPS:
    down = np.clip((t - a) / fo, 0, 1)
    up = np.clip((t - b) / 0.01, 0, 1)
    g = 1 - (0.5 - 0.5 * np.cos(np.pi * down)) * (1 - up)
    g[(t >= a + fo) & (t < b)] = 0.0
    gate *= g
# final tail: ring out after the button, fade to silence at the very end
fo = np.clip((70.78 - t) / 0.9, 0, 1)
gate *= 0.5 - 0.5 * np.cos(np.pi * fo)
music = gated * gate[:, None]
music -= music.mean(axis=0)
pk = np.abs(music).max()
music /= pk / 0.7
write(f"{STEMS}/music.wav", music)
for k, x in stems.items():
    write(f"{STEMS}/music_{k}.wav", x / pk * 0.7)
with open(f"{STEMS}/music_events.txt", "w") as f:
    for (tt, inst, m, v, d) in sorted(LOG, key=lambda e: e[0]):
        f.write(f"{tt:7.3f} f{tt * 30:7.1f} {inst:8s} {m!s:>5} vel {v:.2f} dur {d:.2f}\n")
    f.write("\nSTOPS (silence windows):\n")
    for a, b, fo_ in STOPS:
        f.write(f"  {a:7.3f} - {b:7.3f}\n")
print("events", {k: len(v) for k, v in EV.items()}, "stops", [(round(a, 2), round(b, 2)) for a, b, _ in STOPS])
