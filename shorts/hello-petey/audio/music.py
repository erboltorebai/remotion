"""Original heist-comedy score for "The Invisible Robber".

D minor sneak (Dm6, Gm7, A7, Bb7) -> a clever D major resolve on the lemon (Bbmaj7 -> Eb7#11 -> D6/9).
120 bpm swing (one beat = 0.5 s = 15 video frames, so the grid lands on picture events), played to the picture with
comic stops. All instruments are synthesized:
  upright pizzicato bass (additive plucked string, walking lines), brushed drums (swirl, slaps, ride taps,
  feathered kick, hat foot, rolls), vibraphone (bar modes + motor tremolo), FM electric piano (comping),
  muted trombone "bwomp" (harmonic stack through a moving plunger formant).
Writes stems/music.wav (48 kHz stereo float), stems/music_<instrument>.wav and stems/music_events.txt.
"""
import numpy as np

from common import (
    N, SR, STEMS, bp, convolve_stereo, fr, hp, integrated_lufs, lp, make_ir, new_track, pan_gains, peak_eq,
    pink, rng, secs, shelf_low, smooth_random, t_axis, undb, white, write,
)

R = rng(1995)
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


EV = {"bass": [], "vib": [], "ep": [], "drum": [], "bwomp": []}
SWIRL = []   # (t0, t1, level)
ROLLS = []   # (t0, t1, v0, v1)
LOG = []


def note(inst, t, m, v, dur, log=True):
    j = R.uniform(-0.004, 0.004) if inst != "drum" else R.uniform(-0.003, 0.003)
    EV[inst].append((t + j, m, float(np.clip(v + R.uniform(-0.03, 0.03), 0.05, 1.0)), dur))
    if log:
        LOG.append((t, inst, m, v, dur))


def drum(t, kind, v):
    EV["drum"].append((t + R.uniform(-0.003, 0.003), kind, float(np.clip(v * R.uniform(0.9, 1.05), 0.02, 1)), 0))


# chord name -> (root pitch class, chord tones in semitones above the root)
CH = {
    "Dm6": (2, [0, 3, 7, 9]), "Dm7": (2, [0, 3, 7, 10]), "Gm7": (7, [0, 3, 7, 10]), "A7": (9, [0, 4, 7, 10]),
    "Bb7": (10, [0, 4, 7, 10]), "C7": (0, [0, 4, 7, 10]), "F6": (5, [0, 4, 7, 9]), "D7": (2, [0, 4, 7, 10]),
    "Bb6": (10, [0, 4, 7, 9]), "Bbmaj7": (10, [0, 4, 7, 11]), "A7sus": (9, [0, 5, 7, 10]), "Eb7": (3, [0, 4, 7, 10]),
    "D69": (2, [0, 4, 7, 9]), "Gm6": (7, [0, 3, 7, 9]),
}
# comping voicings (electric piano), midi
VOI = {
    "Dm6": [53, 59, 62, 65], "Dm7": [53, 57, 60, 64], "Gm7": [53, 58, 62, 65], "A7": [55, 61, 64, 66],
    "Bb7": [56, 62, 65, 67], "C7": [52, 58, 62, 64], "F6": [57, 62, 64, 69], "D7": [54, 60, 64, 66],
    "Bb6": [55, 58, 62, 65], "Bbmaj7": [57, 62, 65, 69], "A7sus": [55, 59, 62, 64], "Eb7": [55, 61, 65, 69],
    "D69": [54, 59, 64, 69], "Gm6": [52, 58, 62, 65],
}
bass_prev = [38]


def nearest(pc, ref, lo=31, hi=45):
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
            up = r <= 37 if R.uniform() < 0.8 else r > 37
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


def stab(t, voicing, bass, v=0.7, vib=None, kick=True, slap=True):
    for k, m in enumerate(voicing):
        note("ep", t + 0.004 * k, m, v * 0.75, 0.28, log=k == 0)
    note("bass", t, bass, v, 0.3)
    if vib:
        for m in vib:
            note("vib", t, m, v * 0.8, 0.3)
    if kick:
        drum(t, "kick", 0.6 * v)
    if slap:
        drum(t, "slap", 0.9 * v)


# main sneaky theme (beats in bar, midi, length in beats)
P1 = [(0.5, 74, 0.3), (1.0, 76, 0.3), (1.5, 77, 0.3), (2.0, 80, 0.25), (2.5, 81, 1.2)]
P2 = [(0.5, 84, 0.3), (1.0, 83, 0.3), (1.5, 81, 0.3), (2.0, 77, 0.6), (3.0, 74, 0.3), (3.5, 73, 0.3)]
P3 = [(0.5, 79, 0.3), (1.0, 82, 0.3), (1.5, 81, 0.3), (2.0, 79, 0.3), (2.5, 77, 0.9)]
P4 = [(0.5, 76, 0.3), (1.0, 73, 0.3), (1.5, 76, 0.3), (2.0, 79, 0.5), (3.0, 81, 0.3), (3.5, 80, 0.3)]

STOPS = []  # (silence start, silence end, fade-out s) - the score stops dead in these windows

# ================================================================== A. Bank, cold open (0.0 - 5.0)
OA = 1.0  # bar 1 downbeat; pickup on beats -2, -1
note("bass", bt(OA, -2), 33, 0.6, 0.45)
note("bass", bt(OA, -1), 37, 0.62, 0.45)
drum(bt(OA, -2), "ride", 0.35)
drum(bt(OA, -1), "slap", 0.5)
drum(bt(OA, -1), "ride", 0.4)
drum(bt(OA, -0.5), "ride", 0.28)
bass_prev[0] = 37
walk(OA, 0, [("Dm6", 4), ("Bb7", 2), ("A7", 2)], "Dm6", vel=0.72)
groove(OA, 0, 8, "full", 0.85)
SWIRL.append((0.0, 5.0, 0.8))
comp(OA, 0, [("Dm6", 4), ("Bb7", 2), ("A7", 2)], v=0.32)
mel("vib", OA, 0, P1, 0.55)
mel("vib", OA, 4, P2[:4], 0.52)
# stop dead on the cut to the drip close-up (f150 = 5.0 s)
stab(fr(150), [50, 53, 59, 62], 26, 0.8, vib=[74, 77])
STOPS.append((fr(150) + 0.32, fr(206) - 0.01, 0.12))

# ================================================================== B. Kitchen flashback (6.87 - 24.87)
OB = fr(206)
bass_prev[0] = 38
walk(OB, 0, [("Dm6", 4), ("Gm7", 2), ("A7", 2), ("Dm6", 4), ("Bb7", 2)], "A7", vel=0.68)
groove(OB, 0, 8, "light", 0.85)
groove(OB, 8, 14, "light", 0.7)
SWIRL.append((OB, bt(OB, 14), 0.75))
comp(OB, 0, [("Dm6", 4), ("Gm7", 2), ("A7", 2)], v=0.3)
# "idea" (ding SFX at f300): bright rising A7 arpeggio answer in the vibes
mel("vib", OB, 0, [(6.5, 69, 0.3), (7.0, 73, 0.3), (7.5, 76, 0.8)], 0.5)
# invisible-ink insert (11.33): mysterious tremolo vibes chord, light walk
for k, m in enumerate((65, 71, 74)):
    note("vib", bt(OB, 9) + 0.05 * k, m, 0.36, 2.6 * BEAT)
mel("vib", OB, 12, [(0.5, 74, 0.3), (1.0, 76, 0.3), (1.5, 77, 0.3)], 0.42)
# whispered "cameras can't see you" (beats 14-20.9): tiptoe - staccato bass, hat, swirl, magic shimmer chord
for b, m in ((14, 45), (15.5, 44), (16, 38), (17.5, 37), (18, 38), (19.5, 44), (20, 45)):
    note("bass", bt(OB, b), m, 0.5 if b % 1 == 0 else 0.35, 0.18)
groove(OB, 14, 21, "tiptoe", 0.8)
SWIRL.append((bt(OB, 14), bt(OB, 21), 0.45))
for k, m in enumerate((74, 78, 81, 85)):  # high Dmaj7 shimmer on the invisibility sparkle (f482)
    note("vib", fr(482) + 0.06 * k, m, 0.22, 1.6)
# "He even tested it." - confident groove returns (beat 21), builds to the Polaroid flash
bass_prev[0] = 45
note("bass", bt(OB, 21), 43, 0.7, 0.45)
walk(OB, 22, [("A7", 2), ("Dm6", 3)], "Dm6", vel=0.72, ghost=0)
note("bass", bt(OB, 25.5), 43, 0.45, 0.15)
drum(bt(OB, 21), "kick", 0.45)
groove(OB, 21, 26, "full", 0.85)
SWIRL.append((bt(OB, 21), fr(610), 0.8))
comp(OB, 21, [("Gm7", 1), ("A7", 2), ("Dm6", 3)], pattern=((0.5, 0.25), (1.5, 0.25)), v=0.3)
mel("vib", OB, 21, [(0.5, 79, 0.3), (1.0, 82, 0.3), (1.5, 81, 0.3), (2.0, 79, 0.3), (3.0, 81, 0.3), (3.5, 81, 0.3),
                    (4.0, 81, 0.3)], 0.48)
ROLLS.append((bt(OB, 25), fr(610) - 0.01, 0.15, 0.7))
# stop-time hit on the FLASH (f610), silence, back in on beat 28
stab(fr(610), [50, 55, 59, 64], 38, 0.85, vib=[81, 86])
STOPS.append((fr(610) + 0.25, bt(OB, 28) - 0.01, 0.1))
# Polaroid develops: "and his face wasn't in the photo" - Bbmaj7 / A7 mystery
walk(OB, 28, [("Bbmaj7", 2), ("A7", 2), ("Gm7", 2), ("A7", 2)], "Dm6", vel=0.66)
groove(OB, 28, 36, "light", 0.75)
SWIRL.append((bt(OB, 28), fr(746), 0.7))
comp(OB, 28, [("Bbmaj7", 2), ("A7", 2), ("Gm7", 2), ("A7", 2)], pattern=((0.0, 0.9),), v=0.24)
for k, m in enumerate((69, 74, 76)):
    note("vib", bt(OB, 28.5) + 0.07 * k, m, 0.36, 1.3 * BEAT)
mel("vib", OB, 32, [(0.5, 70, 0.3), (1.0, 69, 0.3), (1.5, 67, 0.3), (2.5, 73, 0.3), (3.0, 76, 0.3), (3.5, 79, 0.5)],
    0.42)
# record scratch at "Bad aim?" (f746): the score is cut dead
STOPS.append((fr(746), fr(800) - 0.01, 0.02))
# shrug "Nobody knows." (f776): a low muted-trombone "bwomp" (rendered outside the stop gate)
EV["bwomp"].append((fr(776) + 0.02, 46, 0.8, 0.42, 41))

# ================================================================== C. Pittsburgh street -> bank -> second bank (26.67 - 34.07)
OC = fr(800)
bass_prev[0] = 45
walk(OC, 0, [("Dm6", 4), ("Gm7", 2), ("C7", 2), ("Bb7", 2), ("A7", 2), ("Dm6", 2)], "A7", vel=0.78, ghost=0.45)
drum(OC, "kick", 0.6)
groove(OC, 0, 14, "full", 1.0)
SWIRL.append((OC, bt(OC, 13.5), 0.9))
comp(OC, 0, [("Dm6", 4), ("Gm7", 2), ("C7", 2), ("Bb7", 2), ("A7", 2)], v=0.34)
mel("vib", OC, 0, P1, 0.62)
mel("vib", OC, 4, P3, 0.6)
mel("vib", OC, 8, [(0.5, 77, 0.3), (1.0, 74, 0.3), (1.5, 70, 0.3), (2.0, 69, 0.25), (2.5, 73, 0.3), (3.0, 76, 0.3),
                   (3.5, 79, 0.3)], 0.55)
note("vib", fr(940), 86, 0.5, 0.5)  # thumbs-up gleam accent
mel("vib", OC, 12, [(0.0, 74, 0.25), (0.5, 77, 0.25), (1.0, 74, 0.25)], 0.55)
# button: "da-DUM" (beat 13.5 / 14 = 33.67 s), then out for the TV news jingle
note("bass", bt(OC, 13.5), 45, 0.6, 0.12)
stab(bt(OC, 14), [50, 53, 57, 62], 38, 0.75, vib=[74])
note("vib", bt(OC, 13.5), 81, 0.5, 0.12)
STOPS.append((bt(OC, 14) + 0.3, 36.0 - 0.01, 0.12))

# ================================================================== D. Uh-oh: news -> police -> the tape (36.0 - 41.0)
OD = 35.0
for b, m, v in ((2, 38, 0.5), (2.5, 39, 0.35), (3, 38, 0.5), (3.5, 33, 0.4)):
    note("bass", bt(OD, b), m, v, 0.2)
drum(bt(OD, 3), "hat", 0.35)
SWIRL.append((bt(OD, 2), bt(OD, 4), 0.35))
# sirens (f1110 = 37.0): tense chromatic ostinato
for bar in (0,):
    for b, m in ((0, 38), (1, 38), (1.5, 41), (2, 44), (3, 43), (3.5, 41)):
        note("bass", bt(OD, 4 + bar * 4 + b), m, 0.72 if b % 1 == 0 else 0.5, 0.3)
drum(bt(OD, 4), "kick", 0.6)
groove(OD, 4, 8, "full", 0.9)
SWIRL.append((bt(OD, 4), fr(1230), 0.85))
comp(OD, 4, [("Dm6", 4)], pattern=((0.5, 0.2), (1.5, 0.2), (2.5, 0.2)), v=0.3)
mel("vib", OD, 4, [(0.0, 74, 0.3), (0.5, 73, 0.3), (1.0, 74, 0.3), (2.0, 80, 0.4), (3.0, 79, 0.6)], 0.42)
# the tape (f1163): build - chromatic walk-up, roll crescendo, cut dead with a short stab on the jaw drop (f1230)
for k, m in enumerate((38, 39, 40, 41, 42, 43, 44, 45)):
    note("bass", bt(OD, 8 + k * 0.5), m, 0.6 + 0.03 * k, 0.24)
groove(OD, 8, 10, "full", 0.9)
comp(OD, 8, [("Dm6", 2), ("Bb7", 2)], pattern=((0.0, 0.9), (1.0, 0.9)), v=0.26)
for k, m in enumerate((57, 61, 64, 70)):
    note("vib", bt(OD, 10) + 0.03 * k, m, 0.38, 2 * BEAT - 0.03 * k)
ROLLS.append((bt(OD, 9.5), fr(1230) - 0.01, 0.15, 0.8))
stab(fr(1230), [55, 58, 61, 64], 33, 0.85, vib=[70, 73])
STOPS.append((fr(1230) + 0.14, fr(1340) - 0.01, 0.05))

# ================================================================== E. Scientists and the graph (44.67 - 52.17)
OE = fr(1325)  # beat 1 = f1340 (newspaper), beat 7 = f1430 (graph draws), beat 11 = f1490 (peak), beat 16 = f1565
bass_prev[0] = 41
for b, m in ((1, 41), (2, 45), (3, 48)):  # F6, two-feel
    note("bass", bt(OE, b), m, 0.6, 0.45)
bass_prev[0] = 48
walk(OE, 4, [("D7", 2), ("Gm7", 2), ("Gm7", 2), ("C7", 2)], "F6", vel=0.66)
groove(OE, 1, 12, "light", 0.75)
SWIRL.append((bt(OE, 1), bt(OE, 16), 0.65))
comp(OE, 1, [("F6", 3), ("D7", 2), ("Gm7", 2), ("Gm7", 2), ("C7", 2)], pattern=((0.0, 0.5), (1.5, 0.25)), v=0.26)
mel("vib", OE, 1, [(0.5, 69, 0.3), (1.0, 72, 0.3), (1.5, 74, 0.3), (2.0, 72, 0.9)], 0.45)
# the curve draws (beat 7 -> 11): climbing vibes line, peak note on f1490
climb = [72, 74, 76, 77, 79, 81, 82, 84]
for k, m in enumerate(climb):
    note("vib", bt(OE, 7 + k * 0.5), m, 0.38 + 0.025 * k, 0.3 * BEAT)
note("vib", fr(1490), 89, 0.6, 1.0)
note("vib", fr(1490) + 0.01, 77, 0.4, 0.8)
# the dip ("whoops") and the slow rise, then a dominant A7sus stab on the cut to the board (f1565)
for k, m in enumerate((86, 82, 77, 74)):
    note("vib", bt(OE, 12) + k * 0.09, m, 0.42 - 0.04 * k, 0.12)
for b, m in ((13, 74), (14, 77), (15, 79)):
    note("vib", bt(OE, b), m, 0.4, 0.5)
note("bass", bt(OE, 12), 38, 0.6, 0.45)
note("bass", bt(OE, 13), 41, 0.5, 0.45)
note("bass", bt(OE, 14), 34, 0.55, 0.45)
note("bass", bt(OE, 15), 33, 0.55, 0.45)
groove(OE, 12, 16, "light", 0.6)
comp(OE, 12, [("Dm7", 2), ("Bb6", 1), ("A7sus", 1)], pattern=((0.0, 0.9),), v=0.24)
stab(fr(1565), [55, 59, 62, 64], 33, 0.6, vib=[76, 81], kick=False)
STOPS.append((fr(1565) + 0.3, fr(1628) - 0.02, 0.14))

# ================================================================== F. The lemon: a clever, warm resolve (54.27 - 59.5)
L0 = fr(1628)
note("bass", L0, 34, 0.55, 1.2)                                     # Bbmaj7 (deceptive: not D minor any more)
for k, m in enumerate((57, 62, 65, 69)):
    note("ep", L0 + 0.02 * k, m, 0.22, 1.25, log=k == 0)
for k, m in enumerate((74, 77, 81)):
    note("vib", L0 + 0.12 + 0.08 * k, m, 0.33, 1.2)
SWIRL.append((L0, 56.3, 0.35))
note("vib", 55.2, 79, 0.3, 0.3)                                      # little question in the gap
note("vib", 55.36, 80, 0.3, 0.3)
note("bass", 55.6, 39, 0.55, 0.7)                                    # Eb7#11: tritone sub of A7 ...
for k, m in enumerate((55, 61, 65, 69)):
    note("ep", 55.6 + 0.02 * k, m, 0.22, 0.72, log=k == 0)
drum(55.6, "ride", 0.25)
R0 = fr(1690)                                                        # ... resolves to D6/9 with the lemon ting
note("bass", R0, 38, 0.66, 1.3)
for k, m in enumerate((54, 59, 64, 69)):
    note("ep", R0 + 0.02 * k, m, 0.26, 1.6, log=k == 0)
for k, m in enumerate((78, 81, 83, 88)):
    note("vib", R0 + 0.05 + 0.07 * k, m, 0.42 - 0.03 * k, 1.8)
drum(R0, "ride", 0.35)
drum(R0, "kick", 0.3)
SWIRL.append((R0, 59.2, 0.45))
# end card tag: walk-up and the motif in major, then a cheeky "ba-dum" button
OT = 57.0
for b, m in ((0, 38), (1, 40), (2, 42)):
    note("bass", bt(OT, b), m, 0.55, 0.42)
for b in range(3):
    drum(bt(OT, b), "ride", 0.3)
    if b % 2:
        drum(bt(OT, b), "slap", 0.3)
        drum(bt(OT, b + 0.5), "ride", 0.2)
mel("vib", OT, 0, [(0.5, 78, 0.3), (1.0, 81, 0.3), (1.5, 83, 0.3), (2.0, 86, 0.4)], 0.42)
note("bass", bt(OT, 2.5), 33, 0.5, 0.12)                             # "ba-
note("vib", bt(OT, 2.5), 85, 0.36, 0.15)
BT = bt(OT, 3)                                                        # -DUM" button at 58.5, rings out to the end
note("bass", BT, 26, 0.7, 0.5)
note("bass", BT, 38, 0.45, 0.5)
for k, m in enumerate((78, 81, 83, 88)):
    note("vib", BT + 0.01 * k, m, 0.42, 0.9)
for k, m in enumerate((54, 59, 64, 69)):
    note("ep", BT + 0.006 * k, m, 0.22, 0.8, log=k == 0)
drum(BT, "slap", 0.4)
drum(BT, "kick", 0.4)
drum(BT, "ride", 0.35)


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


RIDE_F = np.sort(rng(77).uniform(2900, 9800, 14))
RIDE_A = rng(78).uniform(0.3, 1.0, 14)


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
    x = bp(white(n, seed), 900, 8000) * env * am * 0.12
    return x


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
    out = np.tanh(1.5 * out * env)
    return out * vel


# ================================================================== RENDER
def render(inst):
    tr = new_track()
    for i, (t, m, v, d) in enumerate(sorted(EV[inst], key=lambda e: e[0])):
        seed = {"bass": 1, "vib": 2, "ep": 3, "drum": 4}[inst] * 10000 + i
        if inst == "bass":
            x, p = bass_note(m, v, d, seed), 0.0
        elif inst == "vib":
            x, p = vib_note(m, v, d, seed, t), float(np.clip(0.15 + (m - 72) / 40, -0.1, 0.5))
        elif inst == "ep":
            x, p = ep_note(m, v, d, seed), -0.35
        elif inst == "drum":
            x = drum_hit(m, v, seed)
            p = {"ride": 0.4, "slap": -0.15, "hat": -0.3, "kick": 0.0}[m]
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
ep = lp(hp(ep, 140), 6000)
drums = hp(drums, 40)
bw = lp(hp(bw, 70), 3500)

# balance: each instrument levelled by integrated loudness relative to the bass
ref = integrated_lufs(bass)
bal = {"bass": 0.0, "vib": -1.5, "ep": -7.0, "drums": -5.0, "bwomp": -3.0}
stems = {"bass": bass, "vib": vib, "ep": ep, "drums": drums, "bwomp": bw}
for k in stems:
    stems[k] = stems[k] * undb(ref + bal[k] - integrated_lufs(stems[k]))

ir = make_ir(rt60=1.15, seed=95, predelay=0.012, bright=7000, width=1.0)
sends = {"bass": 0.06, "vib": 0.22, "ep": 0.16, "drums": 0.14, "bwomp": 0.12}
gated = np.zeros((N, 2))
for k in ("bass", "vib", "ep", "drums"):
    gated += stems[k] + convolve_stereo(stems[k], ir) * sends[k]
music_bw = stems["bwomp"] + convolve_stereo(stems["bwomp"], ir) * sends["bwomp"]

# comic stops: the score stops dead (fast fade, true silence until the re-entry)
t = np.arange(N) / SR
gate = np.ones(N)
for a, b, fo in STOPS:
    down = np.clip((t - a) / fo, 0, 1)
    up = np.clip((t - b) / 0.01, 0, 1)
    g = 1 - (0.5 - 0.5 * np.cos(np.pi * down)) * (1 - up)
    g[(t >= a + fo) & (t < b)] = 0.0
    gate *= g
# final tail: ring out after the button, fade by 59.45
fo = np.clip((59.45 - t) / 0.5, 0, 1)
gate *= 0.5 - 0.5 * np.cos(np.pi * fo)
music = gated * gate[:, None] + music_bw * fo[:, None]
music -= music.mean(axis=0)
pk = np.abs(music).max()
music /= pk / 0.7
write(f"{STEMS}/music.wav", music)
for k, x in stems.items():
    write(f"{STEMS}/music_{k}.wav", x / pk * 0.7)
with open(f"{STEMS}/music_events.txt", "w") as f:
    for (tt, inst, m, v, d) in sorted(LOG, key=lambda e: e[0]):
        f.write(f"{tt:7.3f} {inst:5s} {m!s:>5} vel {v:.2f} dur {d:.2f}\n")
    f.write("\nSTOPS (silence windows):\n")
    for a, b, fo_ in STOPS:
        f.write(f"  {a:7.3f} - {b:7.3f}\n")
print("events", {k: len(v) for k, v in EV.items()}, "stops", [(round(a, 2), round(b, 2)) for a, b, _ in STOPS])
