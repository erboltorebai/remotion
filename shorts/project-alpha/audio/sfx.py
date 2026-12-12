"""Synthesized SFX + ambience beds for "The Fake Psychics" (Project Alpha).

Writes:
  stems/sfx_beds.wav   continuous ambiences (campus, lab, hallway, study, press room, theatre ...)
  stems/sfx_spots.wav  discrete events (limo, crowd ooh, confetti, neon, door, spoon, fuse, stamps, typewriter ...)
  stems/sfx.wav        sum of both
All 48 kHz stereo float. Every level is given relative to the voice ("rel", in LU): spots by their momentary
(400 ms) maximum, beds by their integrated loudness, against common.REF_LUFS (mix.py maps REF -> voice).
Frame numbers (30 fps) come from video/src/alpha/timing.ts (EVENTS, SHOTS). Nothing is downloaded.
"""
import os
import sys

import numpy as np
from scipy import signal as sg

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # run with python -I

from common import (
    REF_LUFS, SR, STEMS, as_stereo, bp, brown, env_points, expdecay, fades, fr, hp, integrated_lufs, lp,
    momentary_max, new_track, pan_gains, peak_eq, pink, resonator, rng, secs, smooth_random, stereo_widen, t_axis,
    white, write,
)
from common import place as _place
from gens import (
    IR_EMPTY, IR_HALL, IR_LAB, IR_OUT, IR_ROOM, add_click, bell, birds, burst, cloth, crickets, crinkle,
    eject_whirr, flash_whine, fluorescent, modes, mtof, murmur, pan_st, resonator_tv, room_tone, sparkle,
    spotlight_clunk, step, thump, tick, wind, with_space,
)

beds = new_track()
spots = new_track()
CUES = []  # (t, rel, label)
EV = dict(limo=6, yearTitle=14, checkHandover=80, confetti=96, paperSpin=112, signOn=186, doorOpen=254,
          steveTag=303, mikeTag=338, powers=389, spoonBend=525, fusePop=590, ghost=653, stunned=748, stamps=790,
          wink=880, chairSpin=935, card=998, typing=1040, letterPull=1100, trashToss=1176, domeDown=1244,
          fizzle=1300, pressYear=1371, flashes=1380, askGesture=1463, leanMic=1529, cheatKick=1655,
          flashStorm=1658, foolStamp=1750, spotlight=1851, stageSpoon=1910, marquee=2008, endCard=2034)
E = {k: fr(v) for k, v in EV.items()}  # seconds
BEAT = 0.5  # music tempo (120 bpm), used to lock the typewriter / stamps to the score's grid


def put(sig, t, rel, label, pan=0.0, fin=0.002, fout=0.01, log=True):
    """Spot event at t (s), scaled so its momentary max loudness is `rel` LU relative to the voice."""
    s = pan_st(fades(sig, fin, fout), pan)
    g = 10 ** ((REF_LUFS + rel - momentary_max(s)) / 20)
    if log:
        CUES.append((t, rel, label))
    _place(spots, s, t, g, 0.0, 0.0, 0.0)


def bed(sig, t, rel, env=None, fin=0.02, fout=0.05):
    """Ambience segment at t (s): integrated loudness of the full-level signal = `rel` LU vs voice.
    env: list of (time_s, linear gain) relative to segment start."""
    s = as_stereo(sig)
    g = 10 ** ((REF_LUFS + rel - integrated_lufs(s)) / 20)
    if env is not None:
        s = s * env_points(len(s), env)[:, None]
    _place(beds, s, t, g, 0.0, fin, fout)


def seg_env(d, fi=0.05, fo=0.05):
    return [(0, 0), (fi, 1), (d - fo, 1), (d, 0)]


# =============================================================== NEW GENERATORS ("The Fake Psychics")


def limo_engine(seed, dur=1.65):
    """Big 1970s V8 limousine pulling up: lumpy firing burble slowing from cruise to idle, tyre roll, a soft
    brake squeal as it stops, then a low idle."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    stop = 0.85
    f = 36 + 20 * np.clip(1 - t / stop, 0, 1) ** 1.6
    f *= 1 + 0.015 * smooth_random(n, 6, seed + 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = np.zeros(n)
    amps = r.uniform(0.5, 1.0, 16)
    for k in range(1, 17):  # half orders give the V8 lope
        src += amps[k - 1] / k ** 0.9 * np.sin(k * ph / 2 + r.uniform(0, 6))
    eng = lp(np.tanh(1.6 * src), 520, 2)
    exhaust = bp(pink(n, seed + 2), 60, 420) * (0.6 + 0.4 * np.sin(ph) ** 2) * 0.6
    speed = np.clip(1 - t / stop, 0, 1)
    tyre = bp(pink(n, seed + 3), 300, 2800) * speed ** 1.2 * 0.5
    sq_f = 2350 * (1 - 0.06 * np.clip((t - 0.55) / 0.3, 0, 1))
    squeal = np.sin(2 * np.pi * np.cumsum(sq_f) / SR) * env_points(n, [(0, 0), (0.6, 0), (0.72, 0.035), (0.86, 0.02),
                                                                       (0.9, 0), (dur, 0)])
    x = (eng + exhaust) * env_points(n, [(0, 0.3), (0.35, 1.0), (stop, 0.8), (1.2, 0.5), (dur, 0.4)]) + tyre + squeal
    st = np.stack([x, x], axis=1)
    p = np.interp(t, [0, stop], [0.75, 0.05])
    th = (p + 1) * np.pi / 4
    st[:, 0] *= np.cos(th) * np.sqrt(2)
    st[:, 1] *= np.sin(th) * np.sqrt(2)
    return with_space(st, IR_OUT, 0.25)


def car_door(seed):
    """Heavy car door opening: latch ka-chunk, a little hinge groan, the body thump."""
    L = 0.7
    n = secs(L)
    t = t_axis(n)
    latch = modes([1650, 2900, 4300], [1, 0.6, 0.3], [0.012, 0.008, 0.006], L, seed) + burst(L, 1500, 8000, 0.0015,
                                                                                                    seed + 1) * 0.7
    latch2 = np.zeros(n)
    i = secs(0.045)
    latch2[i:] = (modes([980, 2100], [1, 0.5], [0.02, 0.01], L, seed + 2) * 0.6)[:n - i]
    body = thump(seed + 3, 140, 75, 0.06, L) * 0.8
    groan_f = 420 + 60 * np.sin(np.pi * np.clip((t - 0.08) / 0.4, 0, 1))
    groan = resonator_tv(white(n, seed + 4), groan_f, 25) * env_points(n, [(0, 0), (0.1, 0), (0.18, 0.25), (0.45, 0.1),
                                                                          (0.55, 0), (L, 0)])
    return latch + latch2 + body + groan


def title_hit(seed, dur=0.55):
    """Year-title swish: a fast rising air swish into a soft low thump."""
    n = secs(dur)
    t = t_axis(n)
    hit = 0.18
    fc = 500 * (6.0 ** np.clip(t / hit, 0, 1))
    sw = resonator_tv(white(n, seed), fc, 2.0) * env_points(n, [(0, 0), (hit * 0.9, 1), (hit + 0.03, 0.15), (dur, 0)])
    th = np.zeros(n)
    i = secs(hit)
    th[i:] = thump(seed + 1, 110, 55, 0.12, dur - hit)[:n - i] * 0.9
    return sw * 0.6 + th


def crowd_ooh(seed, dur=1.7, voices=14, rise=1.25, f0=(105, 270), vowel_open=True):
    """Small crowd going 'Ooooh!': harmonic voices sliding up then down, formants moving 'oo' -> 'oh'."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros((n, 2))
    for v in range(voices):
        base = r.uniform(*f0)
        d0 = r.uniform(0.0, 0.18)
        tt = np.clip(t - d0, 0, None)
        cont = np.interp(tt, [0, 0.3, 0.55, dur], [0.88, rise, rise * 0.98, 0.9])
        f = base * cont * (1 + 0.012 * np.sin(2 * np.pi * r.uniform(4.5, 6) * t + r.uniform(0, 6)))
        ph = 2 * np.pi * np.cumsum(f) / SR
        src = sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 16))
        amp = env_points(n, [(0, 0), (d0 + 0.001, 0), (d0 + 0.12, 1), (d0 + 0.5, 0.9), (dur * 0.85, 0.35), (dur, 0)])
        x = src * amp + white(n, seed + v) * amp * 0.08
        p = r.uniform(-0.75, 0.75)
        gl, gr = pan_gains(p)
        g = r.uniform(0.5, 1.0)
        out[:, 0] += x * gl * g
        out[:, 1] += x * gr * g
    F1 = np.interp(t, [0, 0.4, dur], [330, 450 if vowel_open else 360, 470 if vowel_open else 380])
    F2 = np.interp(t, [0, 0.4, dur], [780, 860, 880])
    y = np.zeros_like(out)
    for ch in range(2):
        y[:, ch] = resonator_tv(out[:, ch], F1, 4) + 0.5 * resonator_tv(out[:, ch], F2, 6) + 0.12 * resonator(
            out[:, ch], 2600, 6)
    y = lp(hp(y, 120), 3500)
    return with_space(y, IR_OUT, 0.45)


def party_popper(seed):
    """Confetti cannon: a sharp paper 'POP', a puff of air and confetti fluttering down."""
    L = 2.0
    n = secs(L)
    t = t_axis(n)
    pop = bp(white(n, seed), 700, 9000) * np.exp(-t / 0.004) * 1.5 + thump(seed + 1, 220, 90, 0.03, L) * 0.7
    puff = bp(pink(n, seed + 2), 400, 4000) * env_points(n, [(0, 0), (0.01, 0.4), (0.15, 0.05), (0.3, 0), (L, 0)])
    flutter = crinkle(L, seed + 3, density=260, lo=2500, hi=11000,
                      shape=[(0, 0), (0.05, 0.9), (0.5, 0.5), (1.4, 0.15), (L, 0)]) * 0.35
    return stereo_widen(pop + puff + flutter, seed + 4, 0.6)


def applause(dur, seed, people=28, rate=(4.5, 7.0), shape=None):
    """Audience applause: individual clappers (each with their own hand 'cavity' tone and tempo), room reverb."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    env = env_points(n, shape) if shape else np.ones(n)
    for p in range(people):
        imp = np.zeros(n)
        tc = r.uniform(0, 0.25)
        per = 1 / r.uniform(*rate)
        while tc < dur:
            i = secs(tc)
            if i < n:
                imp[i] = r.uniform(0.6, 1.0)
            tc += per * r.uniform(0.85, 1.15)
        k = secs(0.03)
        kt = t_axis(k)
        kern = resonator(r.standard_normal(k), r.uniform(800, 2600), r.uniform(1.5, 3.5)) * np.exp(-kt / r.uniform(
            0.004, 0.008))
        x = sg.fftconvolve(imp, kern)[:n] * r.uniform(0.4, 1.0) * (1 if r.uniform() < 0.8 else 0.5)
        gl, gr = pan_gains(r.uniform(-0.9, 0.9))
        out[:, 0] += x * gl
        out[:, 1] += x * gr
    out = hp(out, 300) * env[:, None]
    return with_space(out, IR_HALL, 0.4)[:n]


def paper_spin(seed, dur=0.65):
    """Spinning newspaper: a rotating paper whoosh that slows as it flies at the camera."""
    n = secs(dur)
    t = t_axis(n)
    rate = 9.0 - 6.0 * t / dur
    rot = 2 * np.pi * np.cumsum(rate) / SR
    am = 0.25 + 0.75 * np.abs(np.sin(rot)) ** 2
    fc = 900 + 1800 * np.abs(np.sin(rot))
    x = resonator_tv(pink(n, seed), fc, 1.6) * am
    x += crinkle(dur, seed + 1, density=120, lo=1500, hi=8000) * 0.25 * am
    x *= env_points(n, [(0, 0), (0.08, 0.7), (dur * 0.7, 1), (dur, 0.6)])
    st = np.stack([x, x], axis=1)
    p = 0.5 * np.sin(rot / 2)
    th = (p + 1) * np.pi / 4
    st[:, 0] *= np.cos(th) * np.sqrt(2)
    st[:, 1] *= np.sin(th) * np.sqrt(2)
    return st


def paper_slap(seed):
    """Newspaper landing flat: paper snap + a soft table thud."""
    L = 0.4
    n = secs(L)
    t = t_axis(n)
    x = bp(white(n, seed), 600, 7000) * np.exp(-t / 0.01) + thump(seed + 1, 150, 80, 0.035, L) * 0.6
    x += crinkle(L, seed + 2, density=200, lo=2000, hi=9000, shape=[(0, 1), (0.15, 0.2), (L, 0)]) * 0.3
    return x


def neon_flicker(seed, dur=1.3):
    """Neon sign striking: transformer clicks, crackly buzz bursts as the tubes flicker, then a steady soft hum."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    ons = [(0.0, 0.05), (0.09, 0.13), (0.2, 0.24), (0.3, 0.42), (0.48, dur)]
    gate = np.zeros(n)
    for a, b in ons:
        gate += np.clip((t - a) / 0.003, 0, 1) * np.clip((b - t) / 0.003, 0, 1)
    gate = np.clip(gate, 0, 1)
    hum = sum(np.sin(2 * np.pi * 120 * k * t + k) / k for k in (1, 2, 3, 4, 5, 6, 8))
    hum = np.tanh(1.5 * hum) * (1 + 0.3 * smooth_random(n, 20, seed + 1))
    crack = hp(white(n, seed + 2), 2500) * (smooth_random(n, 60, seed + 3) > 0.55) * 0.5
    x = lp(hum, 3000) * 0.5 + crack * np.exp(-t / 0.5)
    x *= gate * env_points(n, [(0, 1), (0.5, 1), (0.8, 0.45), (dur, 0.3)])
    for a, _ in ons:
        i = secs(a)
        c = tick(seed + int(a * 100), 0.7)
        x[i:i + len(c)] += c[:n - i] * 0.6
    return stereo_widen(x, seed + 4, 0.3)


def door_creak(seed, dur=0.9):
    """Wooden lab door swinging open: stick-slip hinge pulses exciting the door's resonances."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    rate = np.interp(t, [0, 0.15, 0.45, 0.75, dur], [22, 55, 70, 38, 25])
    imp = np.zeros(n)
    tc = 0.0
    while tc < dur:
        i = secs(tc)
        if i < n:
            imp[i] = r.uniform(0.5, 1.0)
        tc += 1 / np.interp(tc, t, rate) * r.uniform(0.93, 1.07)
    x = sum(a * resonator(imp, f, q) for f, a, q in ((310, 1.0, 12), (720, 0.8, 14), (1350, 0.6, 16), (2250, 0.35, 18),
                                                     (3400, 0.15, 18)))
    x *= env_points(n, [(0, 0), (0.06, 0.8), (0.3, 1), (0.7, 0.7), (dur, 0)])
    return with_space(x, IR_LAB, 0.25)


def whoosh(seed, dur=0.6, lo=300, hi=3000, peak=0.5, sub=0.0, q=1.4, pan=(-0.4, 0.4)):
    """Air whoosh: noise through a swept resonance, swelling to `peak` (fraction of dur), optional sub swell."""
    n = secs(dur)
    t = t_axis(n)
    pk = peak * dur
    sh = np.clip(t / pk, 0, 1) ** 1.5
    fc = lo * (hi / lo) ** np.where(t < pk, sh, 1 - 0.4 * np.clip((t - pk) / (dur - pk), 0, 1))
    x = resonator_tv(pink(n, seed), fc, q)
    e = np.where(t < pk, (t / pk) ** 2, np.exp(-(t - pk) / ((dur - pk) * 0.35)))
    x *= e
    if sub:
        x += np.sin(2 * np.pi * np.cumsum(45 + 25 * e) / SR) * e * sub
    st = np.stack([x, x], axis=1)
    p = np.interp(t, [0, dur], list(pan))
    th = (p + 1) * np.pi / 4
    st[:, 0] *= np.cos(th) * np.sqrt(2)
    st[:, 1] *= np.sin(th) * np.sqrt(2)
    return st


def freeze_click(seed):
    """Freeze-frame: a crisp camera-style 'click-chk' with a little low body."""
    L = 0.25
    n = secs(L)
    x = np.zeros(n)
    a = tick(seed, 1.0)
    b = tick(seed + 1, 0.6)
    x[:len(a)] += a
    i = secs(0.04)
    x[i:i + len(b)] += b[:n - i]
    x += thump(seed + 2, 180, 100, 0.025, L) * 0.4
    return x


def mystic_shimmer(seed, dur=2.4):
    """The 'powers': a rising glassy shimmer tuned to E minor(maj7) (E G B D#), grains rising, a soft low whoom."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros((n, 2))
    for k, m in enumerate((76, 79, 83, 87, 88, 91)):
        f = mtof(m)
        for ch in range(2):
            det = 1 + (0.0025 if ch else -0.0025) * (1 + k % 2)
            a = np.sin(2 * np.pi * f * det * t + r.uniform(0, 6)) * (0.6 + 0.4 * np.sin(2 * np.pi * (5 + k) * t +
                                                                                         r.uniform(0, 6)))
            out[:, ch] += a * env_points(n, [(0, 0), (0.15 + 0.12 * k, 0), (0.6 + 0.15 * k, 1), (dur * 0.8, 0.7),
                                             (dur, 0)]) * (0.3 / (1 + 0.15 * k))
    sp = sparkle(seed + 1, dur * 0.8, 3000, 10000)
    sp = np.concatenate([sp, np.zeros(n - len(sp))])
    out += stereo_widen(sp * 0.5, seed + 2, 0.8)
    whoom = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, dur], [62, 82])) / SR) * env_points(
        n, [(0, 0), (0.08, 0.6), (0.6, 0.35), (dur, 0)])
    out += np.stack([whoom, whoom], axis=1) * 0.5
    return with_space(out, IR_HALL, 0.35)[:n + secs(1.0)]


def spoon_bend(seed):
    """Spoon bending 'with their minds': a strained metal creak, then a cartoon 'bwoing' (B4 bar) with a wobble."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    rate = np.interp(t, [0, 0.2, 0.4], [45, 18, 10])
    imp = np.zeros(n)
    tc = 0.0
    while tc < 0.4:
        imp[secs(tc)] = r.uniform(0.4, 1.0)
        tc += 1 / np.interp(tc, t, rate)
    creak = sum(a * resonator(imp, f, 30) for f, a in ((1830, 1.0), (3140, 0.7), (5210, 0.4)))
    creak *= env_points(n, [(0, 0.6), (0.3, 1), (0.42, 0), (L, 0)])
    tb = np.clip(t - 0.12, 0, None)
    wob = 1 + 0.035 * np.sin(2 * np.pi * 11 * tb) * np.exp(-tb / 0.35)
    f = mtof(71) * wob * (1 - 0.03 * np.clip(tb / 0.5, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    boing = (np.sin(ph) + 0.25 * np.sin(2.76 * ph) * np.exp(-tb / 0.2) + 0.1 * np.sin(5.4 * ph) * np.exp(-tb / 0.08))
    boing *= np.exp(-tb / 0.45) * (t > 0.12)
    return with_space(creak * 0.8 + boing * 0.7, IR_LAB, 0.25)


def electric_buzz(seed, dur=0.6):
    """Fuse box charging up: mains buzz rising in pitch and grit before the pop."""
    n = secs(dur)
    t = t_axis(n)
    f = 120 * (1 + 0.25 * (t / dur) ** 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(2.5 * sum(np.sin(k * ph) / k for k in (1, 2, 3, 5)))
    x = lp(x, 2500) + hp(white(n, seed), 3000) * (smooth_random(n, 80, seed + 1) > 0.4) * 0.3 * t / dur
    return x * env_points(n, [(0, 0), (dur * 0.7, 0.5), (dur, 1)])


def fuse_pop(seed):
    """The fuse blows: a sharp POP, glass rattle of the sealed box, an electric zap-crackle and a smoke hiss."""
    L = 1.8
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    pop = bp(white(n, seed), 400, 10000) * np.exp(-t / 0.006) * 1.6
    pop += thump(seed + 1, 200, 60, 0.09, L) * 1.1
    glass = modes([2900, 4370, 6150, 7900], [1, 0.7, 0.4, 0.25], [0.08, 0.05, 0.035, 0.02], L, seed + 2, 0.03) * 0.25
    imp = np.zeros(n)
    tc = 0.01
    while tc < 0.35:
        imp[secs(tc)] = r.uniform(0.3, 1.0) * (1 - tc / 0.4)
        tc += r.exponential(0.012)
    zap = hp(sg.lfilter([1, -0.9], [1], imp), 1500) * 1.2 + hp(white(n, seed + 3), 3000) * np.exp(-t / 0.08) * 0.3
    smoke = bp(pink(n, seed + 4), 1200, 7000) * env_points(n, [(0, 0), (0.06, 0.25), (0.4, 0.12), (1.2, 0.03), (L, 0)])
    return with_space(pop + glass + zap + smoke, IR_LAB, 0.3)


def meter_clank(seed):
    """Meter needle slamming into its end stop: a tiny metal clank with a sprung wobble."""
    L = 0.35
    n = secs(L)
    t = t_axis(n)
    x = modes([3300, 5150, 7400], [1, 0.6, 0.3], [0.02, 0.012, 0.007], L, seed) + burst(L, 2000, 9000, 0.001, seed + 1)
    sp = np.sin(2 * np.pi * 820 * t * (1 + 0.03 * np.sin(2 * np.pi * 26 * t))) * np.exp(-t / 0.08) * 0.35
    return x + sp


def spooky_woo(seed, dur=1.5):
    """Ghost in the photo: a cartoon 'woooOOOooo' (theremin-like voice, B4 -> E5 -> C5 -> B4) with deep vibrato."""
    n = secs(dur)
    t = t_axis(n)
    m = np.interp(t, [0, 0.35, 0.8, 1.15, dur], [71, 76, 76, 72, 71])
    vib = 0.45 * np.clip(t / 0.25, 0, 1) * np.sin(2 * np.pi * 5.8 * t)
    f = 440 * 2 ** ((m + vib - 69) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    x = x * env_points(n, [(0, 0), (0.25, 0.8), (0.7, 1), (1.1, 0.7), (dur, 0)])
    air = resonator_tv(white(n, seed), f * 2, 8) * 0.05 * env_points(n, [(0, 0), (0.4, 1), (dur, 0)])
    return with_space(stereo_widen(x + air, seed + 1, 0.5), IR_HALL, 0.55)


def gasp(seed, f0=220, dur=0.32):
    """A comic inhaled gasp 'HUHH!': breathy noise through an 'ah' vowel with a little voiced squeak, abrupt end."""
    n = secs(dur)
    t = t_axis(n)
    br = white(n, seed)
    x = resonator(br, 820, 5) + 0.7 * resonator(br, 1350, 6) + 0.4 * resonator(br, 2700, 8) + 0.1 * hp(br, 4000)
    f = f0 * (1 + 0.25 * t / dur)
    voiced = sum(np.sin(2 * np.pi * k * np.cumsum(f) / SR) / k ** 1.5 for k in range(1, 8))
    voiced = resonator(voiced, 800, 3) + 0.5 * resonator(voiced, 1400, 4)
    x = x * 0.8 + voiced * 0.35
    return x * env_points(n, [(0, 0), (0.03, 0.8), (dur - 0.05, 1), (dur - 0.01, 0), (dur, 0)])


def stamp(seed, heavy=False):
    """Rubber stamp on a report: wooden handle clack, rubber/paper slap, desk thud (heavy = the FOOLED slam)."""
    L = 0.9 if heavy else 0.45
    n = secs(L)
    t = t_axis(n)
    x = thump(seed, 170 if heavy else 190, 70 if heavy else 95, 0.09 if heavy else 0.045, L) * (1.3 if heavy else 1.0)
    x += bp(white(n, seed + 1), 500, 6000) * np.exp(-t / 0.008) * 0.8
    x += modes([210, 470, 930], [1, 0.5, 0.25], [0.04, 0.025, 0.015], L, seed + 2) * 0.5
    if heavy:
        pre = np.zeros(n)
        c = modes([1500, 2600], [1, 0.5], [0.01, 0.006], 0.06, seed + 3) + burst(0.06, 1500, 7000, 0.001, seed + 4)
        pre[:len(c)] = c * 0.35
        x = np.concatenate([pre[:secs(0.05)], x])[:n + secs(0.05)]
        x = x + np.concatenate([np.zeros(secs(0.05)), hp(white(n, seed + 5), 3500) * np.exp(-t / 0.15) * 0.08])
    return with_space(x, IR_ROOM, 0.2)


def ting(seed, m=88, dur=1.4):
    """Wink / glint 'ting!': a bright little bell (default E7) with a few sparkle grains."""
    b = bell(mtof(m), seed, dur, ratios=(1.0, 2.0, 3.0, 4.2), amps=(1.0, 0.25, 0.1, 0.05), taus=(0.6, 0.35, 0.2, 0.1))
    sp = sparkle(seed + 1, 0.6, 5000, 10000)
    b[:len(sp)] += sp * 0.12
    return with_space(stereo_widen(b, seed + 2, 0.4), IR_HALL, 0.25)


def chair_spin(seed, dur=1.1):
    """High-back leather swivel chair spinning round and stopping: rotation swish, bearing squeaks, the stop."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    rate = np.interp(t, [0, dur * 0.3, dur], [1.4, 2.2, 0.8])
    rot = 2 * np.pi * np.cumsum(rate) / SR
    sw = resonator_tv(pink(n, seed), 600 + 900 * np.abs(np.sin(rot)), 1.3) * (0.3 + 0.7 * np.abs(np.sin(rot)) ** 3)
    sq = np.zeros(n)
    for k, tc in enumerate((0.12, 0.42, 0.75)):
        L = secs(0.14)
        tt = t_axis(L)
        f = r.uniform(1500, 1900) * (1 + 0.08 * np.sin(2 * np.pi * 35 * tt)) * (1 + 0.1 * tt / 0.14)
        s = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * tt / 0.14)
        i = secs(tc)
        sq[i:i + L] += s[:n - i] * 0.25
    x = sw * env_points(n, [(0, 0), (0.1, 1), (dur - 0.1, 0.8), (dur, 0.2)]) + bp(sq, 1000, 6000)
    stop = thump(seed + 1, 130, 80, 0.05, 0.4) * 0.6 + modes([260, 640], [0.6, 0.3], [0.05, 0.03], 0.4, seed + 2)
    out = np.concatenate([x, np.zeros(secs(0.4))])
    out[n:n + len(stop)] += stop
    st = np.stack([out, out], axis=1)
    p = 0.55 * np.sin(np.concatenate([rot, np.full(secs(0.4), rot[-1])]))
    th = (p + 1) * np.pi / 4
    st[:, 0] *= np.cos(th) * np.sqrt(2)
    st[:, 1] *= np.sin(th) * np.sqrt(2)
    return with_space(st, IR_ROOM, 0.3)


def card_flick(seed):
    """A playing card snapping into the fingers: a quick 'fwip' and a crisp snap."""
    L = 0.3
    n = secs(L)
    t = t_axis(n)
    fw = bp(white(n, seed), 1500, 9000) * env_points(n, [(0, 0), (0.035, 0.6), (0.045, 0.1), (L, 0)])
    snap = np.zeros(n)
    i = secs(0.04)
    snap[i:] = (bp(white(n - i, seed + 1), 2000, 10000) * np.exp(-t_axis(n - i) / 0.003) * 1.6)
    return fw + snap


def type_key(seed, v=1.0, space=False):
    """Manual typewriter key: key-lever click, typebar hitting the platen (metal clack + rubber thud)."""
    L = 0.12
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    pre = burst(L, 1500, 6000, 0.0012, seed) * 0.25
    x = np.zeros(n)
    i = secs(0.012)
    if space:
        hit = thump(seed + 1, 160, 110, 0.02, L - 0.012) * 0.7 + burst(L - 0.012, 400, 3000, 0.004, seed + 2) * 0.5
    else:
        hit = modes([r.uniform(2000, 2400), r.uniform(3500, 3900), r.uniform(5300, 5800)], [1, 0.6, 0.3],
                    [0.008, 0.006, 0.004], L - 0.012, seed + 3) + burst(L - 0.012, 1500, 9000, 0.0009, seed + 4) * 0.9
        hit += thump(seed + 5, 260, 130, 0.012, L - 0.012) * 0.6
    x[i:] = hit
    return (pre + x) * v


def carriage_bell(seed):
    """Typewriter end-of-line bell 'ding' (E7, a struck dome bell)."""
    b = bell(mtof(88), seed, 1.2, ratios=(1.0, 2.32, 4.25, 6.63), amps=(1.0, 0.4, 0.2, 0.08), taus=(0.55, 0.3, 0.15, 0.06))
    return with_space(b, IR_ROOM, 0.2)


def sheet_pull(seed, dur=0.4):
    """Sheet yanked out of the typewriter: platen ratchet buzz + paper slide."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    rate = np.interp(t, [0, dur], [70, 110])
    imp = np.zeros(n)
    tc = 0.0
    while tc < dur:
        imp[secs(tc)] = r.uniform(0.6, 1.0)
        tc += 1 / np.interp(tc, t, rate)
    rat = sum(a * resonator(imp, f, 20) for f, a in ((1900, 1.0), (3200, 0.6), (4800, 0.3)))
    paper = bp(pink(n, seed + 1), 1500, 8000) * 0.35
    x = (rat + paper) * env_points(n, [(0, 0), (0.02, 1), (dur * 0.7, 0.9), (dur, 0)])
    x += crinkle(dur, seed + 2, density=100, lo=2000, hi=9000, shape=[(0, 0), (dur * 0.8, 0), (dur, 1)]) * 0.4
    return x


def bin_plonk(seed):
    """Paper ball dropping into a metal waste-paper bin: a dull tin 'plonk' and a paper crunch."""
    L = 0.9
    n = secs(L)
    t = t_axis(n)
    x = modes([305, 690, 1180, 1880, 2650], [1, 0.7, 0.45, 0.25, 0.12], [0.18, 0.12, 0.08, 0.05, 0.03], L, seed, 0.02)
    x += thump(seed + 1, 140, 90, 0.04, L) * 0.5
    cr = crinkle(0.3, seed + 2, density=300, lo=1500, hi=8000, shape=[(0, 1), (0.3, 0)]) * 0.4
    x[:len(cr)] += cr
    return with_space(x * np.clip(t / 0.001, 0, 1), IR_LAB, 0.2)


def dome_clunk(seed):
    """Heavy glass bell jar set down on the lab table: thick glass 'tonk' ringing over a wooden thud."""
    L = 1.4
    n = secs(L)
    t = t_axis(n)
    gl = modes([1180, 2540, 4210, 6080, 8300], [1, 0.7, 0.45, 0.25, 0.12], [0.35, 0.22, 0.14, 0.09, 0.05], L, seed, 0.01)
    x = gl * 0.5 + thump(seed + 1, 150, 85, 0.06, L) * 0.9 + burst(L, 600, 5000, 0.004, seed + 2) * 0.4
    return with_space(x * np.clip(t / 0.0008, 0, 1), IR_LAB, 0.3)


def fizzle(seed, dur=1.3):
    """Powers fizzling out: sparkler crackle thinning to nothing, a sad little falling 'pew', a last 'pfft'."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    imp = np.zeros(n)
    tc = 0.0
    while tc < dur * 0.85:
        imp[secs(tc)] = r.uniform(0.2, 1.0)
        tc += r.exponential(1 / (250 * np.exp(-tc / 0.25) + 6))
    cr = hp(sg.lfilter([1, -0.7], [1], imp), 2500) * 0.9
    f = np.interp(t, [0, 0.55], [1650, 330])
    pew = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_points(n, [(0, 0), (0.02, 0.35), (0.5, 0.15), (0.6, 0), (dur, 0)])
    pf = bp(pink(n, seed + 1), 800, 5000) * env_points(n, [(0, 0), (0.85, 0), (0.9, 0.3), (1.15, 0), (dur, 0)])
    return with_space(cr + pew + pf, IR_LAB, 0.25)


def sad_trombone(seed):
    """Muted trombone 'wah-waaah' (B3, then A#3 sagging to A3), plunger formant opening and closing."""
    L = 0.62
    n = secs(L)
    t = t_axis(n)
    m = np.where(t < 0.17, 59.0, 58.0 - 0.9 * np.clip((t - 0.3) / 0.3, 0, 1))
    m = sg.lfilter([0.02], [1, -0.98], m - 59) + 59  # slur between the notes
    f = 440 * 2 ** ((m - 69) / 12) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.25) / 0.1, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    wah = np.where(t < 0.17, np.sin(np.pi * np.clip(t / 0.17, 0, 1)), np.sin(np.pi * np.clip((t - 0.17) / 0.45, 0, 1)))
    fc = 380 + 1000 * wah ** 1.5
    out = np.zeros(n)
    for k in range(1, 30):
        fk = k * f
        w = 1 / k ** 0.5 * np.exp(-((fk - fc) / (0.7 * fc)) ** 2) + 0.1 / k
        out += w * np.sin(k * ph) * (fk < 5000)
    env = env_points(n, [(0, 0), (0.03, 1), (0.15, 0.85), (0.17, 0.5), (0.2, 1), (0.5, 0.8), (L, 0)])
    return with_space(np.tanh(1.2 * out * env) * 0.8, IR_ROOM, 0.25)


def press_flash(seed):
    """1983 press camera: SLR mirror/shutter 'k-chk', flash gun pop, and its capacitor recharge whine."""
    L = 1.0
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    x = np.zeros(n)
    for dt, fs, a in ((0.0, (1900, 3300, 5100), 1.0), (0.05, (1200, 2300, 3700), 0.7)):
        m = modes(list(fs), [1, 0.6, 0.3], [0.012, 0.008, 0.006], 0.1, seed + int(dt * 100)) + burst(0.1, 1500, 8000,
                                                                                                    0.001, seed + 7)
        i = secs(dt)
        x[i:i + len(m)] += m * a
    pop = hp(r.standard_normal(n), 2000) * np.exp(-t / 0.015) * 0.9 + thump(seed + 3, 160, 80, 0.03, L) * 0.4
    wh = np.zeros(n)
    i = secs(0.12)
    w = flash_whine(0.6, 3200, 7500) * 0.06
    wh[i:i + len(w)] = w
    return x + pop + wh


def mic_tap(seed):
    """Two finger taps on a microphone through a small PA: boomy thumps and the room answering."""
    L = 0.8
    n = secs(L)
    x = np.zeros(n)
    for k, dt in enumerate((0.0, 0.24)):
        h = lp(thump(seed + k, 120, 55, 0.07, 0.4), 900) + modes([420, 980], [0.5, 0.25], [0.03, 0.02], 0.4, seed + 5 + k)
        i = secs(dt)
        x[i:i + len(h)] += h * (1.0 if k == 0 else 0.8)
    x = np.tanh(1.5 * x)
    return with_space(x, IR_HALL, 0.45)


def feedback_hint(seed, dur=1.0):
    """The faintest PA feedback ring (A6, soft sine swell with a wobble), cut off quickly."""
    n = secs(dur)
    t = t_axis(n)
    f = mtof(93) * (1 + 0.002 * np.sin(2 * np.pi * 4 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.1 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return x * env_points(n, [(0, 0), (dur * 0.75, 1), (dur * 0.85, 0.15), (dur, 0)])


def big_hit(seed):
    """The comic hit on 'cheat': a deep boom with a timpani body, a crack and a long crash cymbal, in a hall."""
    L = 2.6
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    boom = thump(seed, 110, 34, 0.5, L) * 1.3
    tim = np.sin(2 * np.pi * np.cumsum(mtof(40) * (1 + 0.05 * np.exp(-t / 0.05))) / SR) * np.exp(-t / 0.7) * 0.5
    crack = bp(r.standard_normal(n), 300, 6000) * np.exp(-t / 0.025) * 0.8
    crash_f = np.sort(r.uniform(3000, 11000, 24))
    crash = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(0.6, 1.4)) for f in crash_f) / 8
    crash += hp(r.standard_normal(n), 3500) * (np.exp(-t / 0.05) * 0.8 + np.exp(-t / 0.9) * 0.35)
    x = boom + tim + crack + crash * 0.4
    return with_space(x * np.clip(t / 0.0008, 0, 1), IR_HALL, 0.28)


def bulb_pop(seed):
    """A marquee light bulb switching on: relay tick, filament 'tink', a short buzz."""
    L = 0.3
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    x = tick(seed, 0.6)
    x = np.concatenate([x, np.zeros(n - len(x))])
    x += modes([r.uniform(4200, 5600), r.uniform(6800, 8000)], [0.5, 0.25], [0.03, 0.02], L, seed + 1)
    bz = np.tanh(2 * np.sin(2 * np.pi * 120 * t)) * env_points(n, [(0, 0), (0.01, 0.12), (0.15, 0.03), (L, 0)])
    return x + lp(bz, 2000)


def spot_bang(seed):
    """Theatre spotlight banging on: heavy relay KA-CHUNK + a big room boom + the lamp hum."""
    x = spotlight_clunk(seed)
    n = len(x)
    b = thump(seed + 10, 95, 40, 0.35, n / SR) * 0.9
    return x + with_space(b, IR_HALL, 0.4)[:n]


# ---------------------------------------------------------------- beds
def campus(dur, seed):
    """Sunny autumn university quad: songbirds, a light breeze in dry leaves, far city."""
    n = secs(dur)
    leaves = crinkle(dur, seed, density=60, lo=2500, hi=9000) * (0.5 + 0.5 * smooth_random(n, 0.8, seed + 1)) * 0.15
    far = lp(brown(n, seed + 2), 250) * 0.02
    return birds(dur, seed + 3) + wind(dur, seed + 4, 1500) * 0.5 + stereo_widen(leaves + far, seed + 5, 0.8)


def lab_tone(dur, seed, scope=1.0):
    """University lab: warm room tone, oscilloscope/transformer hum, reel-to-reel transport and tape hiss."""
    n = secs(dur)
    t = t_axis(n)
    hum = (np.sin(2 * np.pi * 60 * t) * 0.6 + np.sin(2 * np.pi * 120 * t) * 0.35 + np.sin(2 * np.pi * 180 * t) * 0.15)
    hum = hum * 0.01 * scope * (1 + 0.1 * smooth_random(n, 0.4, seed))
    tape = bp(pink(n, seed + 1), 2500, 9000) * 0.003 + np.sin(2 * np.pi * 31 * t) * 0.003
    return room_tone(dur, seed + 2) + stereo_widen(hum + tape, seed + 3, 0.4)


def mystic_drone(dur, seed):
    """Lights dim, the 'powers': a low E/B drone with slow beating and an airy shimmer."""
    n = secs(dur)
    t = t_axis(n)
    x = (np.sin(2 * np.pi * 41.2 * t) * 0.6 + np.sin(2 * np.pi * 61.74 * t + 1) * 0.4 + np.sin(2 * np.pi * 82.6 * t) * 0.35
         + np.sin(2 * np.pi * 82.2 * t) * 0.35) * 0.05
    air = bp(pink(n, seed), 3000, 10000) * 0.01 * (1 + 0.5 * smooth_random(n, 1.5, seed + 1))
    return stereo_widen(x + air, seed + 2, 0.6) + room_tone(dur, seed + 3) * 0.4


def clock_ticks(dur, seed, t0, period=1.0, tock=True, level=1.0):
    """Wooden wall clock: tick-tock, phase t0 = time of the first tick relative to the segment start."""
    n = secs(dur)
    out = np.zeros((n, 2))
    k = 0
    tc = t0
    while tc < dur - 0.1:
        if tc >= 0:
            c = modes([2700 if k % 2 == 0 or not tock else 2300, 4400], [1, 0.4], [0.012, 0.006], 0.06, seed + k % 2)
            c += burst(0.06, 1500, 6000, 0.0015, seed + 10 + k % 2) * 0.5
            add_click(out, secs(tc), c * 0.02 * level, 0.35)
        tc += period
        k += 1
    return with_space(out, IR_ROOM, 0.4)[:n]


def theatre(dur, seed):
    """Dark theatre with an audience: big still room, soft rustles, a hushed murmur."""
    n = secs(dur)
    air = stereo_widen(lp(brown(n, seed), 260) * 0.03 + bp(pink(n, seed + 1), 200, 2000) * 0.004, seed + 2, 0.8)
    mur = murmur(dur, seed + 3, f0=(110, 240), laugh_p=0.03, voices=6, gap=(0.8, 2.5)) * 0.25
    rus = crinkle(dur, seed + 4, density=25, lo=800, hi=5000) * 0.03
    return air + mur + stereo_widen(rus, seed + 5, 0.9)


# =============================================================== BEDS
# s01-s02 campus (0 - 3.67): quad + a small crowd at the steps for the check ceremony (from f56)
d = fr(110)
bed(campus(d + 0.2, 100), 0.0, -22.0, [(0, 1), (d - 0.05, 1), (d, 0), (d + 0.2, 0)], fin=0.01)
bed(murmur(fr(110) - fr(50), 110, f0=(110, 260), laugh_p=0.15, voices=6, gap=(0.3, 1.0)), fr(50), -27.0,
    seg_env(fr(110) - fr(50), 0.3, 0.05))
# s03 newspaper insert: nothing but the paper
# s04-s11 lab (6.0 - 21.07), mystic dim s08 (12.0 - 15.0)
L1 = lab_tone(fr(632) - fr(180), 200)
d = fr(632) - fr(180)
o = fr(180)
bed(L1, o, -24.0, [(0, 0), (0.03, 1), (fr(360) - o, 1), (fr(360) - o + 0.15, 0.25), (fr(450) - o - 0.1, 0.25),
                   (fr(450) - o, 1), (d - 0.05, 1), (d, 0)], fin=0.005)
d = fr(450) - fr(360)
bed(mystic_drone(d, 210), fr(360), -24.0, seg_env(d, 0.3, 0.15))
# s12 ghost-photo insert: a faint spooky draught
d = fr(716) - fr(632)
bed(lp(wind(d, 220, 900, whistle=0.4), 1200), fr(632), -30.0, seg_env(d, 0.2, 0.1))
# s13 lab again (stunned)
d = fr(776) - fr(716)
bed(lab_tone(d, 230), fr(716), -24.0, seg_env(d, 0.03, 0.05), fin=0.005)
# s15 hallway outside the lab door: echoey corridor, far students
d = fr(900) - fr(852)
hall = with_space(room_tone(d, 240, warm=False), IR_EMPTY, 0.5)[:secs(d)] + murmur(d, 241, f0=(120, 260), laugh_p=0.2,
                                                                                    voices=4, gap=(0.4, 1.4)) * 0.35
bed(hall, fr(852), -25.0, seg_env(d, 0.03, 0.05), fin=0.005)
# s16-s18 Randi's study at night: warm quiet den, wall clock ticking on the score's beat (every 2 beats from f935)
d = fr(1110) - fr(900)
study = room_tone(d, 250) + clock_ticks(d, 251, (fr(935) - fr(900)) % 1.0, 1.0)
bed(study, fr(900), -25.0, seg_env(d, 0.03, 0.05), fin=0.005)
# s20 lab normal, s21-s22 strict (fluorescent tubes on, brighter and colder)
d = fr(1350) - fr(1162)
o = fr(1162)
bed(lab_tone(d, 260), o, -24.0, seg_env(d, 0.03, 0.05), fin=0.005)
d2 = fr(1350) - fr(1206)
bed(fluorescent(d2, 270), fr(1206), -27.0, seg_env(d2, 0.04, 0.05), fin=0.005)
# s23-s27 press conference 1983: reporters chatting, hushing at the lean (f1500 -> f1529), uproar after "cheat"
d = fr(1690) - fr(1350)
o = fr(1350)
room = room_tone(d, 280, warm=False)
bed(room, o, -28.0, seg_env(d, 0.03, 0.03), fin=0.005)
dm = fr(1560) - fr(1350)
press = murmur(dm, 281, f0=(105, 250), laugh_p=0.08, voices=8, gap=(0.2, 0.9))
bed(press, o, -23.0, [(0, 0), (0.05, 1), (fr(1500) - o, 1), (fr(1529) - o, 0.25), (dm - 0.3, 0.1), (dm, 0)], fin=0.005)
du = fr(1690) - fr(1658)
uproar = murmur(du + 0.4, 282, f0=(120, 300), laugh_p=0.55, voices=12, gap=(0.0, 0.2))
bed(uproar, fr(1658), -13.0, [(0, 0), (0.12, 1), (du - 0.03, 1), (du, 0), (du + 0.4, 0)], fin=0.005, fout=0.01)
# s28 empty lab, evening: quiet room, clock, a cricket outside
d = fr(1735) - fr(1690)
bed(room_tone(d, 290) * 0.8 + clock_ticks(d, 291, 0.25, 1.0) + crickets(d, 292, 1) * 0.15, fr(1690), -27.0,
    seg_env(d, 0.02, 0.05), fin=0.005)
# s29 diploma insert: nothing
# s30-s33 theatre stage (61.0 - 70.8)
d = 70.8 - fr(1830)
bed(theatre(d, 300), fr(1830), -26.0, [(0, 0), (0.05, 1), (d - 1.5, 1), (d, 0)], fin=0.005, fout=0.2)

# =============================================================== SPOTS
# s01 limo (f6 -> stops ~f32), year title (f14), door opens (f40)
put(limo_engine(1000), E["limo"], -11.0, "limo pulls up: V8 burble slowing, tyres, brake squeal, idle", fin=0.15,
    fout=0.25)
put(title_hit(1010), E["yearTitle"] - 0.18, -15.0, "'1979' title swish + soft thump (thump on f14)", fin=0.005,
    fout=0.1, log=False)
CUES.append((E["yearTitle"], -15.0, "'1979' title swish + soft thump (thump on f14)"))
put(with_space(car_door(1020), IR_OUT, 0.3), fr(40), -13.0, "limo door opens (latch ka-chunk, hinge, thump)", pan=0.25,
    fin=0.0005, fout=0.1)
# s02 the check: crowd 'ooh' (f80), confetti cannon (f96) + a little applause
put(crowd_ooh(1030), E["checkHandover"] - 0.03, -10.0, "crowd 'Ooooh!' at the giant check", fin=0.02, fout=0.2)
put(party_popper(1040), E["confetti"], -8.0, "confetti cannon POP + confetti flutter", fin=0.0005, fout=0.3)
d = fr(110) - fr(97)
put(applause(d, 1050, people=14, shape=[(0, 0), (0.15, 1), (d - 0.4, 0.8), (d, 0)]), fr(97), -15.0,
    "small applause on the steps", fin=0.02, fout=0.05)
# s03 newspaper spin (f112 -> lands f131)
put(paper_spin(1060), E["paperSpin"], -10.0, "newspaper spin whoosh", fin=0.02, fout=0.02)
put(paper_slap(1061), fr(131), -11.0, "newspaper lands (paper slap)", fin=0.0005, fout=0.1)
# s04 lab sign flickers on (f186)
put(neon_flicker(1070), E["signOn"], -12.0, "neon sign striking: clicks, flicker buzz, steady hum", fin=0.0005, fout=0.4)
# s05 door creak + dramatic whoosh (f254), the teens' cool steps on the beat
put(door_creak(1080), E["doorOpen"], -11.0, "lab door creaks open", pan=0.2, fin=0.003, fout=0.2)
put(whoosh(1081, 0.9, 120, 1400, 0.3, sub=0.6, q=1.0), E["doorOpen"] - 0.2, -12.0, "dramatic low whoosh (peaks f262)",
    fin=0.02, fout=0.1)
for k, f in enumerate((270, 278, 285, 293)):
    put(with_space(step(1090 + k, "lino", 1.0), IR_LAB, 0.2), fr(f), -20.0, "sneaker steps (swagger)",
        pan=(-0.25 if k % 2 else 0.25), fin=0.0005, fout=0.05, log=k == 0)
# s06/s07 freeze frames + name tags
for f, s, p in ((303, 1100, -0.15), (338, 1110, 0.15)):
    put(freeze_click(s), fr(f), -10.0, f"freeze-frame click f{f}", fin=0.0003, fout=0.05)
    put(whoosh(s + 1, 0.3, 1500, 7000, 0.55, q=2.0, pan=(p * 3, p)), fr(f) + 0.03, -14.0, f"name-tag swoosh f{f}",
        fin=0.005, fout=0.03)
# s08 the powers (f389)
put(mystic_shimmer(1120), E["powers"] - 0.02, -9.0, "mystic shimmer rise (E-minor-maj7 glass + grains + whoom)",
    fin=0.01, fout=0.6)
# s10 spoon bends (f525)
put(spoon_bend(1130), E["spoonBend"] - 0.02, -10.0, "spoon bend: metal creak + 'bwoing'", fin=0.002, fout=0.3)
put(sparkle(1131, 1.0, 4000, 10000), E["spoonBend"] + 0.3, -15.0, "bend sparkle", pan=0.2, fin=0.01, fout=0.2)
# s11 fuse (f590): buzz building, POP, needle clank, smoke
put(electric_buzz(1140, 0.6), E["fusePop"] - 0.6, -17.0, "fuse box buzz building", pan=0.1, fin=0.05, fout=0.005)
put(fuse_pop(1141), E["fusePop"], -6.0, "FUSE POP + glass rattle + zap + smoke hiss", pan=0.1, fin=0.0003, fout=0.4)
put(meter_clank(1142), E["fusePop"] + 0.07, -12.0, "meter needle slams", pan=-0.3, fin=0.0003, fout=0.05)
# s12 ghost Polaroid: eject whirr (f638) and the spooky 'woo' (f653)
put(eject_whirr(1150, 0.5), fr(638), -12.0, "Polaroid eject whirr", fin=0.01, fout=0.05)
put(spooky_woo(1151), E["ghost"] - 0.03, -9.0, "spooky ghost 'woooOOooo'", fin=0.03, fout=0.5)
# s13 stunned (f748): two comic gasps
put(gasp(1160, 210), E["stunned"] - 0.03, -13.0, "comic gasp (professor)", pan=-0.3, fin=0.005, fout=0.02)
put(gasp(1161, 330, 0.28), E["stunned"] + 0.01, -14.0, "comic gasp (scientist)", pan=0.3, fin=0.005, fout=0.02,
    log=False)
# s14 years: four rubber stamps, on the score's beats (f790, 805, 820, 835)
for k in range(4):
    put(stamp(1170 + k), fr(790 + 15 * k), -9.0 + 0.5 * k, "rubber stamp 'CONFIRMED' thump", pan=(-0.3 + 0.2 * k),
        fin=0.0003, fout=0.1, log=k == 0)
# s15 hallway: a couple of steps out, the wink 'ting' (f880)
for k, f in enumerate((856, 864)):
    put(with_space(step(1180 + k, "lino", 0.8), IR_EMPTY, 0.3), fr(f), -21.0, "steps into the hallway",
        pan=(0.2 if k else -0.2), fin=0.0005, fout=0.05, log=k == 0)
put(ting(1185), E["wink"] - 0.02, -9.0, "wink 'ting!' (E7 bell + sparkle)", fin=0.0005, fout=0.5)
# s16 the chair spins round (f902 -> stops f935), reveal shimmer
put(chair_spin(1190, fr(935) - fr(902)), fr(902), -12.0, "swivel chair spin: swish, squeaks, stop clunk at f935",
    fin=0.02, fout=0.2)
CUES.append((E["chairSpin"], -12.0, "chair stops (clunk) on the reveal"))
put(sparkle(1191, 1.2, 3500, 9000), E["chairSpin"], -15.0, "reveal glint sparkle", pan=-0.2, fin=0.005, fout=0.3)
# s17 card appears (f998)
put(card_flick(1200), E["card"] - 0.04, -11.0, "playing card 'fwip-snap' (snap on f998)", pan=0.2, fin=0.002,
    fout=0.05, log=False)
CUES.append((E["card"], -11.0, "playing card 'fwip-snap' (snap on f998)"))
put(sparkle(1201, 0.7, 5000, 10000), E["card"] + 0.02, -17.0, "card twinkle", pan=0.2, fin=0.005, fout=0.2)
# s18 typewriter: keys on the score's swung eighths (beat 7 = f1040 of the Randi groove), bell f1088, pull f1100
O_D = fr(935)
SW = 0.64
r_t = rng(1210)
k = 0
for b8 in range(14, 22 * 2):  # eighth-note slots from beat 7
    b = b8 / 2
    tb = O_D + (np.floor(b) + (SW if b % 1 else 0)) * BEAT
    if tb > fr(1082):
        break
    nk = 2 if r_t.uniform() < 0.35 and tb < fr(1080) else 1
    for j in range(nk):
        tt = tb + j * 0.085
        sp = r_t.uniform() < 0.12
        put(type_key(1211 + k, 1.0, sp), tt - 0.012, -13.0 + r_t.uniform(-2, 1), "typewriter keys (on the swing 8ths)",
            pan=r_t.uniform(-0.3, 0.3), fin=0.0003, fout=0.02, log=k == 0)
        k += 1
put(carriage_bell(1290), fr(1088), -11.0, "carriage bell 'ding' (E7)", pan=0.3, fin=0.0003, fout=0.5)
put(sheet_pull(1291), E["letterPull"], -11.0, "sheet yanked out (ratchet zip)", fin=0.002, fout=0.03)
# s20 trash (f1176): crumple, toss swish, bin plonk
put(crinkle(0.35, 1300, density=500, lo=1200, hi=9000, shape=[(0, 0), (0.05, 1), (0.3, 0.6), (0.35, 0)]), fr(1163),
    -14.0, "letter crumpled", pan=-0.1, fin=0.01, fout=0.03)
put(whoosh(1301, 0.28, 600, 3500, 0.6, q=1.5, pan=(-0.2, 0.5)), fr(1176) - 0.2, -17.0, "toss swish", fin=0.01, fout=0.02)
put(bin_plonk(1302), E["trashToss"] - 0.02, -10.0, "paper ball into the tin bin 'plonk'", pan=0.4, fin=0.0003, fout=0.3)
# s21 the glass dome goes down (f1244)
put(whoosh(1310, 0.5, 200, 900, 0.85, q=1.2, pan=(0.0, 0.0)), E["domeDown"] - 0.44, -20.0, "air as the dome lowers",
    fin=0.02, fout=0.02)
put(dome_clunk(1311), E["domeDown"] - 0.02, -9.0, "glass dome 'tonk' on the table", fin=0.0003, fout=0.4)
# s22 fizzle (f1300), sad trombone in the gap after "disappeared" (f1334)
put(fizzle(1320), E["fizzle"], -11.0, "sparkles fizzle out + sad 'pew' + 'pfft'", fin=0.003, fout=0.2)
put(sad_trombone(1321), fr(1334), -8.0, "muted trombone 'wah-waaah'", pan=-0.1, fin=0.01, fout=0.1)
# s23 press: '1983' title (f1371), flashes
put(title_hit(1330), E["pressYear"] - 0.18, -15.0, "'1983' title swish + thump (thump on f1371)", fin=0.005,
    fout=0.1, log=False)
CUES.append((E["pressYear"], -15.0, "'1983' title swish + thump (thump on f1371)"))
for k, (f, p) in enumerate(((1380, -0.5), (1391, 0.55), (1399, -0.2), (1412, 0.35))):
    put(press_flash(1340 + k), fr(f), -11.0 - 1.5 * (k % 2), "press camera flash (shutter + pop + whine)", pan=p,
        fin=0.0003, fout=0.2, log=k == 0)
# s24 Randi's gesture (f1463)
put(cloth(1350, 0.35), E["askGesture"] - 0.1, -19.0, "jacket sleeve swish (gesture)", pan=-0.2, fin=0.01, fout=0.05)
# s25 mic taps (f1529) + the faintest feedback hint
put(mic_tap(1360), E["leanMic"], -13.0, "mic tap-tap through the PA", pan=0.1, fin=0.0005, fout=0.2)
put(feedback_hint(1361, 0.9), E["leanMic"] + 0.5, -22.0, "PA feedback hint (A6, soft)", pan=0.1, fin=0.05, fout=0.05)
# s26/s27 "we cheat." -> big hit (f1655) + flash storm (f1658 ->)
put(big_hit(1370), E["cheatKick"] - 0.01, -5.0, "BIG HIT on 'cheat' (boom, timpani, crash)", fin=0.0003, fout=0.6)
r_f = rng(1380)
tf = E["flashStorm"]
k = 0
while tf < fr(1688):
    put(press_flash(1381 + k), tf, -12.0 - r_f.uniform(0, 4), "flash storm (13 camera flashes, f1658-f1688)", pan=r_f.uniform(-0.8, 0.8),
        fin=0.0003, fout=0.05, log=k == 0)
    tf += r_f.uniform(0.04, 0.12)
    k += 1
# s29 FOOLED stamp slam (f1750)
put(stamp(1400, heavy=True), E["foolStamp"] - 0.05, -6.0, "FOOLED stamp slam (ka-CHUNK, slam on f1750)", fin=0.0003,
    fout=0.3, log=False)
CUES.append((E["foolStamp"], -6.0, "FOOLED stamp slam (ka-CHUNK, slam on f1750)"))
# s30 spotlight bang (f1851)
put(spot_bang(1410), E["spotlight"] - 0.02, -7.0, "SPOTLIGHT bangs on (relay ka-chunk, boom, lamp hum)", fin=0.0003,
    fout=0.4)
# s31 the spoon bends on stage (f1910), the audience goes 'ooh'
put(sparkle(1420, 1.3, 3000, 10000), E["stageSpoon"] - 0.02, -10.0, "stage spoon bend sparkle", pan=0.1, fin=0.005,
    fout=0.3)
put(spoon_bend(1421) * 0.6, E["stageSpoon"] - 0.02, -15.0, "soft spoon creak", pan=0.1, fin=0.002, fout=0.3, log=False)
put(crowd_ooh(1422, 1.6, voices=18, rise=1.2), E["stageSpoon"] + 0.15, -15.0, "audience 'ooh'", fin=0.05, fout=0.3)
# s32 marquee bulbs pop on left -> right (f2008 - f2025), applause (f2008 ->)
for k in range(10):
    put(bulb_pop(1430 + k), fr(2008 + 17 * k / 9), -13.0, "marquee bulbs pop on L->R (10 bulbs, f2008-f2025)",
        pan=-0.8 + 1.6 * k / 9, fin=0.0003, fout=0.05, log=k == 0)
d = 70.8 - fr(2008)
put(applause(d, 1450, people=40, shape=[(0, 0), (0.35, 0.3), (0.66, 0.3), (1.2, 1.0), (2.6, 1.0), (d - 0.2, 0.3),
                                       (d, 0)]), fr(2008), -4.0, "applause: low under 'Banachek', swells after it",
    fin=0.05, fout=0.25)
# s33 end card (f2034): a final sparkle
put(sparkle(1460, 1.2, 4000, 10000), E["endCard"], -14.0, "end-card sparkle", fin=0.01, fout=0.3)


# =============================================================== OUTPUT
with open(f"{STEMS}/sfx_cues.txt", "w") as f:
    for t, rel, label in sorted(CUES):
        f.write(f"{t:7.3f}  f{t * 30:6.1f}  {rel:+6.1f} LU  {label}\n")
for t, rel, label in sorted(CUES):
    print(f"{t:7.3f} f{t * 30:6.1f} {rel:+6.1f}  {label}")
for name, x in (("sfx_beds", beds), ("sfx_spots", spots), ("sfx", beds + spots)):
    x = x - np.mean(x, axis=0)
    x[:secs(0.003)] *= np.linspace(0, 1, secs(0.003))[:, None]
    x[-secs(0.05):] *= np.linspace(1, 0, secs(0.05))[:, None]
    write(f"{STEMS}/{name}.wav", x)
    print(name, "peak", round(float(np.abs(x).max()), 3))
