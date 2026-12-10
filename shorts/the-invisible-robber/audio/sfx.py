"""Synthesized SFX + ambience beds for "The Invisible Robber".

Writes:
  stems/sfx_beds.wav   continuous ambiences (bank lobby, CCTV hum, kitchen, street, night, interrogation room, office ...)
  stems/sfx_spots.wav  discrete events (door chime, CCTV whir/beep, squish, ding, flash, scratch, slide whistle, hit ...)
  stems/sfx.wav        sum of both
All 48 kHz stereo float. Every level is given relative to the voice ("rel", in LU): spots by their momentary
(400 ms) maximum, beds by their integrated loudness, against common.REF_LUFS (mix.py maps REF -> voice).
Frame numbers (30 fps) come from video/src/robber/timing.ts (EVENTS).
"""
import numpy as np
from scipy import signal as sg

from common import (
    N, REF_LUFS, SR, STEMS, as_stereo, bp, brown, convolve_stereo, env_points, expdecay, fades, fr, hp,
    integrated_lufs, lp, make_ir, momentary_max, new_track, pan_gains, peak_eq, pink, resonator, rng,
    secs, smooth_random, stereo_widen, t_axis, undb, white, write,
)
from common import place as _place

beds = new_track()
spots = new_track()
CUES = []  # (t, rel, label)
EVENTS = dict(doorChime=8, cctvIn=56, dripStart=160, squeeze=214, ideaDing=300, inkReveal=370, invisible=482,
              pickCamera=530, flash=610, photoEject=616, photoDevelop=630, badAim=746, shrug=776, bankDoor=850,
              cctvSmile=932, thumbsUp=940, moneyBag=985, newsJingle=1024, sirens=1110, vcrPlay=1180, jawDrop=1230,
              juiceKick=1317, newspaper=1340, graphDraw=1430, graphPeak=1490, lemonPush=1628, endCard=1695)
E = {k: fr(v) for k, v in EVENTS.items()}  # seconds

IR_ROOM = make_ir(rt60=0.55, seed=12, bright=6000, width=0.7)
IR_KITCHEN = make_ir(rt60=0.75, seed=16, bright=6500, width=0.8)
IR_EMPTY = make_ir(rt60=1.4, seed=14, bright=5000, width=1.0)
IR_HALL = make_ir(rt60=2.6, seed=15, bright=8000, width=1.0)
IR_OUT = make_ir(rt60=1.1, seed=17, bright=7000, width=1.0, early=False)


# ------------------------------------------------------------------ placement helpers
def pan_st(x, pan):
    if x.ndim == 1:
        gl, gr = pan_gains(pan)
        return np.stack([x * gl, x * gr], axis=1)
    if pan == 0.0:
        return x
    th = (pan + 1) * np.pi / 4
    return x * np.array([np.cos(th), np.sin(th)]) * np.sqrt(2)


def put(sig, t, rel, label, pan=0.0, fin=0.002, fout=0.01, log=True):
    """Spot event at t (s), scaled so its momentary max loudness is `rel` LU relative to the voice."""
    s = pan_st(fades(sig, fin, fout), pan)
    g = undb(REF_LUFS + rel - momentary_max(s))
    if log:
        CUES.append((t, rel, label))
    _place(spots, s, t, g, 0.0, 0.0, 0.0)


def bed(sig, t, rel, env=None, fin=0.02, fout=0.05):
    """Ambience segment at t (s): integrated loudness of the full-level signal = `rel` LU vs voice.
    env: list of (time_s, linear gain) relative to segment start."""
    s = as_stereo(sig)
    g = undb(REF_LUFS + rel - integrated_lufs(s))
    if env is not None:
        s = s * env_points(len(s), env)[:, None]
    _place(beds, s, t, g, 0.0, fin, fout)


def with_space(x, ir, wet):
    dry = as_stereo(x)
    tail = len(ir)
    padded = np.concatenate([dry, np.zeros((tail, 2))])
    return padded * (1 - wet * 0.5) + convolve_stereo(padded, ir) * wet


def modes(freqs, amps, taus, length, seed, detune=0.02):
    r = rng(seed)
    t = t_axis(secs(length))
    out = np.zeros_like(t)
    for f, a, tau in zip(freqs, amps, taus):
        ff = f * (1 + r.uniform(-detune, detune))
        out += a * np.sin(2 * np.pi * ff * t + r.uniform(0, 2 * np.pi)) * np.exp(-t / tau)
    return out


def burst(length, lo, hi, tau, seed):
    n = secs(length)
    return bp(white(n, seed), lo, hi) * expdecay(n, tau)


def resonator_tv(x, f_arr, q, block=256):
    """Resonator with slowly time-varying centre frequency (block-wise, state carried)."""
    out = np.zeros_like(x)
    zi = np.zeros(2)
    for i in range(0, len(x), block):
        b, a = sg.iirpeak(float(np.clip(f_arr[i], 30, SR * 0.45)), q, fs=SR)
        out[i:i + block], zi = sg.lfilter(b, a, x[i:i + block], zi=zi)
    return out


def add_click(out, i, d, pan):
    """Add a short mono grain d into stereo buffer out at sample i, panned."""
    L = min(len(d), len(out) - i)
    if L <= 0:
        return
    th = (pan + 1) * np.pi / 4
    out[i:i + L, 0] += d[:L] * np.cos(th) * 1.4
    out[i:i + L, 1] += d[:L] * np.sin(th) * 1.4


# ==== KEPT GENERATORS
def room_tone(dur, seed, warm=True, fridge=0.0):
    n = secs(dur)
    t = t_axis(n)
    a = lp(brown(n, seed), 320 if warm else 220) * (0.03 if warm else 0.022)
    b = bp(pink(n, seed + 1), 200, 2500 if warm else 5000) * (0.006 if warm else 0.004)
    x = a + b
    if fridge:
        hum = lp(np.tanh(2.5 * np.sin(2 * np.pi * 60 * t)), 380) * 0.012 + np.sin(2 * np.pi * 120 * t) * 0.004
        x += hum * fridge * (1 + 0.12 * smooth_random(n, 0.5, seed + 2))
    return stereo_widen(x, seed, 0.6)


def wind(dur, seed, cutoff=1700, whistle=0.0):
    n = secs(dur)
    gust = 0.55 + 0.45 * smooth_random(n, 0.3, seed)
    gust2 = 0.5 + 0.5 * smooth_random(n, 0.6, seed + 1)
    out = np.zeros((n, 2))
    for ch in range(2):
        base = pink(n, seed + 10 + ch)
        x = bp(base, 120, 380) * (0.6 + 0.4 * gust) + bp(base, 300, 800) * 0.6 * gust
        x += bp(base, 700, cutoff) * 0.35 * gust ** 2
        if whistle:
            x += resonator_tv(base, 520 + 160 * gust2, 18) * whistle * gust ** 3
        out[:, ch] = x * 0.04
    return out


def murmur(dur, seed, f0=(290, 420), laugh_p=0.6, voices=4, gap=(0.6, 2.0)):
    """Distant indistinct chatter: formant-filtered glottal syllables (talk and the odd laugh), big room."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(voices):
        f0a = np.zeros(n)
        amp = np.zeros(n)
        asp = np.zeros(n)
        base = r.uniform(*f0)
        tc = r.uniform(0.0, 0.9)
        while tc < dur - 0.8:
            laugh = r.uniform() < laugh_p
            nsyl = int(r.integers(3, 7)) if laugh else int(r.integers(2, 5))
            fs = base * (r.uniform(1.15, 1.45) if laugh else r.uniform(0.9, 1.2))
            for k in range(nsyl):
                L = r.uniform(0.08, 0.13) if laugh else r.uniform(0.12, 0.22)
                i0, i1 = secs(tc), min(n, secs(tc + L))
                if i1 - i0 < secs(0.03):
                    break
                tt = t_axis(i1 - i0)
                fk = fs * (1 - 0.04 * k) * (1 - (0.12 if laugh else r.uniform(-0.15, 0.15)) * tt / L)
                f0a[i0:i1] = fk
                amp[i0:i1] = np.sin(np.pi * tt / L) ** 0.7 * (1 - 0.08 * k)
                h = min(secs(0.025), i1 - i0)
                asp[i0:i0 + h] = np.linspace(1, 0, h) if laugh else 0
                tc += L + (r.uniform(0.05, 0.08) if laugh else r.uniform(0.04, 0.12))
            tc += r.uniform(*gap)
        f0a = np.where(f0a > 0, f0a, base)
        ph = np.cumsum(f0a) / SR
        src = sum(np.sin(2 * np.pi * k * ph) / k ** 1.3 for k in range(1, 12))
        x = src * amp + white(n, seed + c) * asp * 0.4
        F1, F2, F3 = r.uniform(850, 1050), r.uniform(1500, 1900), r.uniform(2900, 3300)
        x = resonator(x, F1, 5) + 0.6 * resonator(x, F2, 7) + 0.3 * resonator(x, F3, 9)
        p = r.uniform(-0.6, 0.6)
        th = (p + 1) * np.pi / 4
        out += np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * r.uniform(0.6, 1.0)
    out = lp(hp(out, 250), 1600, 2)
    return with_space(out, IR_HALL, 0.85)[:n] + 0.0


def birds(dur, seed):
    """Afternoon songbirds: FM chirps, sweeps, trills; three birds at different distances."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for b, (fc, pan, g, far) in enumerate(((3600, -0.55, 1.0, False), (4600, 0.6, 0.7, False), (2900, 0.15, 0.5, True))):
        x = np.zeros(n)
        tc = r.uniform(0.0, 0.5)
        while tc < dur - 0.6:
            for k in range(int(r.integers(3, 8))):
                kind = r.integers(0, 3)
                L = r.uniform(0.04, 0.09) if kind < 2 else r.uniform(0.15, 0.25)
                ln = secs(L)
                tt = t_axis(ln)
                f = fc * r.uniform(0.85, 1.2)
                if kind == 0:
                    fa = f * np.interp(tt, [0, L], [1.35, 0.8])
                elif kind == 1:
                    fa = f * np.interp(tt, [0, L], [0.8, 1.3])
                else:
                    fa = f * (1 + 0.04 * np.sin(2 * np.pi * 9 * tt))
                ph = 2 * np.pi * np.cumsum(fa) / SR
                e = np.hanning(ln)
                if kind == 2:
                    e = e * (0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(28, 40) * tt)) ** 2
                s = (np.sin(ph) + 0.12 * np.sin(2 * ph)) * e * r.uniform(0.5, 1.0)
                i = secs(tc)
                m = min(ln, n - i)
                if m > 0:
                    x[i:i + m] += s[:m]
                tc += L + r.uniform(0.02, 0.09)
            tc += r.uniform(0.5, 1.6)
        if far:
            x = lp(x, 3500) * 0.6
        th = (pan + 1) * np.pi / 4
        out += np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * g * 0.05
    return with_space(out, IR_OUT, 0.35)[:n]


def breeze(dur, seed):
    n = secs(dur)
    w = lp(wind(dur, seed, cutoff=1500), 1800) * 0.7
    gust = (0.6 + 0.4 * smooth_random(n, 0.4, seed + 5)) ** 2
    leaves = np.stack([bp(pink(n, seed + 6), 1500, 6500), bp(pink(n, seed + 7), 1500, 6500)], axis=1)
    return w + leaves * (0.006 * gust)[:, None]


def candle(dur, seed, rate=3.0):
    """Candle flame: soft low flutter and sparse tiny wick crackles."""
    n = secs(dur)
    r = rng(seed)
    flut = lp(brown(n, seed), 160) * 0.02 * (0.6 + 0.4 * smooth_random(n, 2.0, seed + 1))
    out = stereo_widen(flut, seed + 2, 0.3)
    tc = r.uniform(0, 0.3)
    while tc < dur - 0.02:
        L = secs(r.uniform(0.001, 0.004))
        d = hp(r.standard_normal(L), 1500) * np.hanning(L) * 0.08 * min(r.lognormal(0, 0.5), 1.8)
        add_click(out, secs(tc), d, r.uniform(-0.2, 0.2))
        tc += r.exponential(1 / rate) * (0.3 if r.uniform() < 0.25 else 1.0)
    return out


# =============================================================== SPOT GENERATORS
def tick(seed, strength=1.0):
    L = 0.08
    x = burst(L, 2500, 9000, 0.0009, seed) * 1.4
    x += modes([3310, 4730, 6120], [0.5, 0.35, 0.2], [0.012, 0.009, 0.006], L, seed + 1, 0.01)
    x += resonator(burst(L, 400, 3000, 0.002, seed + 2), 900, 5) * 1.5
    x2 = burst(L, 2000, 7000, 0.0007, seed + 3) * 0.6
    out = np.zeros(secs(L + 0.02))
    out[:len(x)] += x
    out[secs(0.013):secs(0.013) + len(x2)] += x2
    out *= np.clip(t_axis(len(out)) / 0.0003, 0, 1)
    return out / np.abs(out).max() * strength


def whoosh(pre, post, seed, lo=150, hi=10000):
    n = secs(pre + post)
    t = t_axis(n)
    base = pink(n, seed)
    rise = np.clip(t / pre, 0, 1) ** 3
    fall = np.exp(-np.clip(t - pre, 0, None) / (post / 3.5))
    env = np.where(t < pre, rise, fall)
    mix = np.clip(t / pre, 0, 1)
    x = bp(base, lo, 900) * (1 - mix) * 0.6 + bp(base, 700, 3000) * 0.5 + bp(base, 2500, hi) * mix * 0.6
    return stereo_widen(x * env, seed, 0.9)


def shimmer(freqs, seed, dur=2.2, tau=0.7, spread=0.07):
    n = secs(dur)
    t = t_axis(n)
    out = np.zeros(n)
    for k, f in enumerate(freqs):
        dt = k * spread
        tt = np.clip(t - dt, 0, None)
        e = np.clip(tt / 0.03, 0, 1) * np.exp(-tt / tau) * (t >= dt)
        trem = 1 + 0.15 * np.sin(2 * np.pi * (5.5 + k * 0.4) * t)
        out += (np.sin(2 * np.pi * f * t) + 0.1 * np.sin(2 * np.pi * f * 2.76 * t)) * e * trem / (1 + 0.3 * k)
    return out


def thump(seed, f_hi=85, f_lo=48, tau=0.18, L=1.0):
    n = secs(L)
    t = t_axis(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.04)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    x += lp(white(n, seed), 900) * np.exp(-t / 0.025) * 0.35
    x += bp(white(n, seed + 1), 2000, 6000) * np.exp(-t / 0.012) * 0.08
    return x * np.clip(t / 0.002, 0, 1)


def creak(dur, seed, f_pts, res=(820, 1460, 2300)):
    """Stick-slip creak: irregular pulse train through wood resonances."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    f = np.interp(t, np.linspace(0, dur, len(f_pts)), f_pts) * (1 + 0.15 * smooth_random(n, 25, seed + 1))
    idx = np.where(np.diff(np.floor(np.cumsum(f) / SR)) > 0)[0]
    p = np.zeros(n)
    p[idx] = r.uniform(0.5, 1.0, len(idx))
    x = sum(resonator(p, fr_, 9) * g for fr_, g in zip(res, (1.0, 0.7, 0.4))) + lp(p, 600) * 0.6
    x = bp(x, 250, 4500)
    return x * env_points(n, [(0, 0), (dur * 0.2, 1), (dur * 0.7, 0.8), (dur, 0)]) / (np.max(np.abs(x)) + 1e-9)


def latch(seed, strength=1.0):
    L = 0.12
    x = modes([1850, 3120, 4410, 6230], [1, 0.7, 0.5, 0.3], [0.03, 0.02, 0.014, 0.01], L, seed, 0.05)
    x += burst(L, 2000, 8000, 0.0015, seed + 1) * 1.5
    x += modes([310, 520], [0.6, 0.4], [0.02, 0.015], L, seed + 2) * strength
    return x * np.clip(t_axis(secs(L)) / 0.0005, 0, 1) * strength


def clink(seed, freqs=(2650, 4120, 5360, 7610, 9150), taus=(0.35, 0.22, 0.15, 0.08, 0.05)):
    L = 0.7
    x = modes(freqs, [1, 0.8, 0.55, 0.35, 0.2], taus, L, seed, 0.03)
    x += modes([1180], [0.25], [0.08], L, seed + 1)
    x += burst(L, 3000, 12000, 0.0012, seed + 2) * 0.8
    return x * np.clip(t_axis(secs(L)) / 0.0005, 0, 1)




# =============================================================== NEW GENERATORS ("The Invisible Robber")
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bell(f0, seed, dur=1.6, ratios=(1.0, 2.0, 2.76, 4.07, 5.4), amps=(1.0, 0.45, 0.35, 0.18, 0.1),
         taus=(1.0, 0.6, 0.35, 0.2, 0.12)):
    """Struck bell / chime bar: a few inharmonic modes, soft mallet."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros(n)
    for q, a, tau in zip(ratios, amps, taus):
        f = f0 * q
        if f > 18000:
            continue
        out += a * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / tau)
    out += lp(r.standard_normal(n), 4000) * np.exp(-t / 0.0015) * 0.15
    return out * np.clip(t / 0.0008, 0, 1)


def door_chime(seed, notes=(88, 84), gap=0.42):
    """Shop-door entry chime: two soft struck bars, 'ding-dong'."""
    out = np.zeros(secs(gap + 1.8))
    for k, m in enumerate(notes):
        b = bell(mtof(m), seed + k, 1.7, ratios=(1.0, 3.98, 9.2), amps=(1.0, 0.18, 0.05), taus=(0.9, 0.2, 0.05))
        b *= 1 + 0.12 * np.sin(2 * np.pi * 5.5 * t_axis(len(b)))
        i = secs(k * gap)
        out[i:i + len(b)] += b[:len(out) - i]
    return out


def glass_door(seed):
    """Bank glass door pushed open: push-bar clack, air rush, a dull frame thump."""
    L = 0.9
    n = secs(L)
    t = t_axis(n)
    x = modes([1150, 2380, 3900], [0.7, 0.5, 0.3], [0.02, 0.012, 0.008], L, seed) * 0.8
    x += burst(L, 1500, 7000, 0.002, seed + 1) * 0.8
    air = bp(pink(n, seed + 2), 300, 3000) * env_points(n, [(0, 0), (0.06, 0.4), (0.25, 0.1), (0.5, 0), (L, 0)]) * 0.2
    thud = thump(seed + 3, 140, 70, 0.05, L) * 0.35
    return x + air + thud


def step(seed, surface="marble", v=1.0):
    """Sneaker footstep: heel thud + sole scuff (+ the odd squeak on marble)."""
    r = rng(seed)
    L = 0.25
    n = secs(L)
    t = t_axis(n)
    heel = lp(r.standard_normal(n), 400) * np.exp(-t / 0.012) * 0.9 + np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.03) * 0.4
    sc_lo, sc_hi = (1500, 7000) if surface == "marble" else (700, 5000)
    scuff = bp(r.standard_normal(n), sc_lo, sc_hi) * env_points(n, [(0, 0), (0.03, 0.4), (0.09, 0.2), (0.16, 0)])
    x = heel + scuff * (0.35 if surface == "marble" else 0.6)
    if surface == "marble" and r.uniform() < 0.35:
        f = r.uniform(1700, 2600) * (1 + 0.15 * np.sin(2 * np.pi * 38 * t))
        sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_points(n, [(0, 0), (0.04, 0), (0.06, 0.25), (0.13, 0)])
        x += sq
    return x * v


def servo_whir(seed, dur=0.6, f_lo=140, f_hi=260):
    """Small motor/servo (CCTV pan): buzzy tone ramping up and settling, gear ticks."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    f = f_lo + (f_hi - f_lo) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(3 * np.sin(ph)) * 0.6 + 0.3 * np.sin(5.03 * ph) + 0.2 * np.sin(9.1 * ph)
    x = bp(x, 200, 4500) + bp(r.standard_normal(n), 2000, 6000) * 0.08
    gt = np.zeros(n)
    idx = np.where(np.diff(np.floor(np.cumsum(f / 6) / SR)) > 0)[0]
    gt[idx] = 1
    x += sg.lfilter([1], [1, -0.6], gt) * 0.3
    return x * env_points(n, [(0, 0), (0.04, 1), (dur - 0.08, 1), (dur, 0)])


def rec_beep(f=1250.0, dur=0.11):
    n = secs(dur)
    t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sign(np.sin(2 * np.pi * f * t)) * 0.4
    return lp(x, 4000) * env_points(n, [(0, 0), (0.004, 1), (dur - 0.01, 1), (dur, 0)])


def cctv_hum(dur, seed):
    """Electrical hum of a CCTV monitor feed: 60 Hz buzz harmonics, a faint scan whine, hiss."""
    n = secs(dur)
    t = t_axis(n)
    x = sum(np.sin(2 * np.pi * 60 * k * t + k) / k ** 0.8 for k in (1, 2, 3, 5, 7, 9)) * 0.03
    x += bp(white(n, seed), 1500, 9000) * 0.012 * (1 + 0.3 * smooth_random(n, 8, seed + 1))
    x += np.sin(2 * np.pi * 7860 * t) * 0.0015
    return stereo_widen(x, seed, 0.3)


def drop_plink(seed, f0=900, f1=2300, tau=0.045):
    """Cartoon water/juice drop: a fast upward-chirped sine 'plink' with a tiny cavity ring."""
    L = 0.3
    n = secs(L)
    t = t_axis(n)
    f = f0 + (f1 - f0) * (1 - np.exp(-t / 0.018))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    x += 0.3 * np.sin(2 * np.pi * np.cumsum(f * 2.02) / SR) * np.exp(-t / (tau * 0.5))
    x += bp(white(n, seed), 2000, 8000) * np.exp(-t / 0.002) * 0.2
    return x * np.clip(t / 0.001, 0, 1)


def rubber_squeak(seed, f0=2300, dur=0.16):
    """Tight cartoon squeak (eyes screwing shut): FM-wobbled sine through a bandpass."""
    n = secs(dur)
    t = t_axis(n)
    f = f0 * (1 + 0.12 * np.sin(2 * np.pi * 42 * t)) * (1 + 0.15 * t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return bp(x, 1200, 7000) * env_points(n, [(0, 0), (0.015, 1), (dur * 0.6, 0.8), (dur, 0)])


def squish(seed, dur=0.5, lo=250, hi=1400):
    """Wet lemon squeeze: noise through a swept resonance, fizzing pulp, little bubble pops."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    fc = lo * (hi / lo) ** (0.5 - 0.5 * np.cos(np.pi * np.clip(t / dur, 0, 1)))
    wet = resonator_tv(white(n, seed), fc, 3.5) * (1 + 0.6 * np.abs(smooth_random(n, 40, seed + 1)))
    x = wet * env_points(n, [(0, 0), (0.03, 1), (dur * 0.5, 0.8), (dur, 0)]) * 0.8
    x += bp(white(n, seed + 2), 3000, 9000) * env_points(n, [(0, 0), (0.05, 0.12), (dur, 0)])
    x += bp(white(n, seed + 3), 300, 3000) * np.exp(-t / 0.015) * 0.9  # the squelch onset as the hand closes
    L = secs(0.03)
    tt = t_axis(L)
    for k in range(int(dur * 22)):
        fb = r.uniform(500, 1600)
        pop = np.sin(2 * np.pi * np.cumsum(fb * (1 + 1.5 * tt / 0.03)) / SR) * np.exp(-tt / 0.006)
        i = secs(r.uniform(0, dur - 0.04))
        x[i:i + L] += pop * r.uniform(0.15, 0.45)
    return x


def rub(seed, dur=0.3):
    """Lemon half rubbed on a cheek: a squelchy short wipe."""
    n = secs(dur)
    t = t_axis(n)
    fc = 600 + 700 * np.sin(np.pi * t / dur)
    x = resonator_tv(white(n, seed), fc, 2.5) * 0.7 + bp(white(n, seed + 1), 2000, 7000) * 0.12
    return x * env_points(n, [(0, 0), (0.05, 1), (dur * 0.7, 0.7), (dur, 0)])


def crinkle(dur, seed, density=180, lo=1200, hi=9000, shape=None, snap=0.0):
    """Paper / newspaper rustle: dense random crackles over a soft swish; `shape` = envelope points."""
    n = secs(dur)
    r = rng(seed)
    env = env_points(n, shape) if shape else np.ones(n)
    imp = np.zeros(n)
    cnt = int(dur * density)
    idx = r.integers(0, n, cnt)
    imp[idx] = r.lognormal(0, 0.6, cnt)
    imp *= env
    k = secs(0.004)
    kernel = r.standard_normal(k) * np.exp(-t_axis(k) / 0.0008)
    x = bp(sg.fftconvolve(imp, kernel)[:n], lo, hi) * 0.6
    x += bp(pink(n, seed + 1), 600, 6000) * env * 0.12
    if snap:  # a sharp paper snap at the start (newspaper shaken open)
        x += bp(white(n, seed + 2), 800, 7000) * np.exp(-t_axis(n) / 0.008) * snap
    return x


def sparkle(seed, dur=1.4, f_lo=2500, f_hi=9000):
    """Magic twinkle: a rising glissando of glassy grains plus a soft air swell."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros(n)
    k = 0
    tc = 0.0
    while tc < dur - 0.25:
        prog = tc / dur
        f = f_lo * (f_hi / f_lo) ** min(1, prog * 1.3) * r.uniform(0.9, 1.1)
        L = secs(0.25)
        tt = t_axis(L)
        g = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.06) + 0.3 * np.sin(2 * np.pi * f * 2.4 * tt) * np.exp(-tt / 0.03)
        i = secs(tc)
        out[i:i + L] += g[:n - i] * r.uniform(0.4, 1.0)
        tc += r.uniform(0.018, 0.045)
        k += 1
    air = bp(pink(n, seed + 1), 4000, 12000) * env_points(n, [(0, 0), (dur * 0.5, 0.2), (dur, 0)])
    return out * env_points(n, [(0, 0), (0.1, 0.6), (dur * 0.55, 1), (dur, 0)]) + air


def plastic_clack(seed, v=1.0):
    L = 0.12
    x = modes([1350, 2650, 4100], [1, 0.6, 0.35], [0.012, 0.008, 0.005], L, seed, 0.05)
    x += burst(L, 1500, 8000, 0.0015, seed + 1) * 0.9 + modes([260, 420], [0.5, 0.3], [0.015, 0.01], L, seed + 2)
    return x * np.clip(t_axis(secs(L)) / 0.0004, 0, 1) * v


def flash_whine(dur=0.75, f0=2200, f1=7800):
    """Flash capacitor charging: a thin rising whine with a slight beat."""
    n = secs(dur)
    t = t_axis(n)
    f = f0 * (f1 / f0) ** (t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.25 * np.sin(2 * np.pi * 23 * t))
    return x * env_points(n, [(0, 0), (dur * 0.6, 0.6), (dur, 1)])


def flash_pop(seed):
    """Polaroid shutter + FLASH: ka-chunk mechanism, a bright electric zap-pop, a body thump and a glassy ring."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    shutter = np.zeros(n)
    for dt, fs in ((0.0, (2100, 3600, 5200)), (0.035, (900, 1700, 2900))):
        m = modes(list(fs), [1, 0.6, 0.35], [0.015, 0.01, 0.007], 0.12, seed + int(dt * 1000), 0.04)
        m += burst(0.12, 1200, 9000, 0.0012, seed + 7) * 0.9
        i = secs(dt)
        shutter[i:i + len(m)] += m
    zap = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.025) * 1.3
    zap += bp(r.standard_normal(n), 600, 3000) * np.exp(-t / 0.012) * 0.6
    body = thump(seed + 3, 150, 55, 0.12, L) * 1.1
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, tau in ((5274, 0.5), (7040, 0.35), (8372, 0.25))) * 0.12
    x = shutter * 0.9 + zap + body + ring
    return with_space(x, IR_KITCHEN, 0.3)


def eject_whirr(seed, dur=0.85):
    """Polaroid film eject: gear motor whirr (spin-up, steady, spin-down) and the print sliding out."""
    n = secs(dur)
    t = t_axis(n)
    spin = np.clip(t / 0.06, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    f = 95 + 40 * spin
    ph = 2 * np.pi * np.cumsum(f) / SR
    motor = np.tanh(2.5 * np.sin(ph)) * 0.5 + 0.35 * np.sin(13.0 * ph) + 0.2 * np.sin(21.3 * ph)
    motor = bp(motor, 150, 5000) * spin
    paper = bp(white(n, seed), 1500, 7000) * spin * 0.18 * (1 + 0.5 * smooth_random(n, 30, seed + 1))
    return with_space(motor + paper, IR_KITCHEN, 0.15)


def flap(seed):
    """Photo shaken in the air: a quick paper flap."""
    L = 0.16
    n = secs(L)
    t = t_axis(n)
    x = bp(white(n, seed), 400, 4000) * env_points(n, [(0, 0), (0.02, 1), (0.05, 0.3), (L, 0)])
    x += lp(white(n, seed + 1), 300) * np.exp(-t / 0.015) * 0.4
    return x


def record_scratch(seed, dur=0.55):
    """Record scratch: a jazzy 'recording' is pulled back and forth under the needle, then stops."""
    r = rng(seed)
    src_len = 2.0
    ns = secs(src_len)
    ts = t_axis(ns)
    src = np.zeros(ns)
    for f in (146.8, 174.6, 220.0, 261.6, 293.7, 440.0):  # a Dm6-ish chord on the record
        src += np.sign(np.sin(2 * np.pi * f * ts)) * 0.25 / (1 + f / 400)
    src += bp(white(ns, seed), 800, 6000) * 0.4 * (np.sin(2 * np.pi * 4 * ts) > 0.6)
    src += np.sin(2 * np.pi * 55 * ts) * 0.6
    n = secs(dur)
    t = t_axis(n)
    # platter speed: forward, a hard yank back ("zzzip"), forward, back, stop
    sp = np.interp(t, [0, 0.03, 0.12, 0.17, 0.26, 0.31, 0.40, dur], [1.0, 1.2, -3.2, -2.5, 2.6, 2.0, -1.6, 0.0])
    pos = 0.6 * SR + np.cumsum(sp)
    x = np.interp(pos, np.arange(ns), src)
    x *= np.abs(sp) ** 0.6
    x = bp(x, 180, 7000)
    crackle = np.zeros(n)
    idx = r.integers(0, n, 40)
    crackle[idx] = r.uniform(0.2, 0.8, 40)
    x += hp(crackle, 2000) * 0.6
    x += bp(white(n, seed + 3), 1500, 6000) * np.abs(sp) * 0.12
    return x * env_points(n, [(0, 0), (0.01, 1), (dur - 0.08, 0.8), (dur, 0)])


def cloth(seed, dur=0.35):
    n = secs(dur)
    return bp(pink(n, seed), 500, 5000) * env_points(n, [(0, 0), (0.08, 1), (dur * 0.6, 0.5), (dur, 0)])


def coins(seed, dur=0.6, count=26):
    """Coin jingle inside a cloth bag: many small, slightly damped metal clinks."""
    r = rng(seed)
    n = secs(dur + 0.3)
    out = np.zeros(n)
    for k in range(count):
        f = r.uniform(3200, 7600)
        L = 0.22
        c = modes([f, f * 1.47, f * 2.13], [1, 0.5, 0.3], [0.05, 0.03, 0.02], L, seed + k, 0.02)
        c += burst(L, 4000, 12000, 0.0007, seed + 100 + k) * 0.5
        i = secs(abs(r.normal(0.03, dur / 3)))
        if i + len(c) < n:
            out[i:i + len(c)] += c * r.uniform(0.3, 1.0)
    out += bp(pink(n, seed + 9), 400, 3000) * env_points(n, [(0, 0), (0.05, 0.25), (dur, 0.05), (dur + 0.3, 0)])
    return out


def news_jingle(seed):
    """90s TV news fanfare (original): synth-brass 'ta-ta-taaa' in Bb with timpani and a sweep, on a TV speaker."""
    L = 2.0
    n = secs(L)
    out = np.zeros(n)
    t = t_axis(n)
    r = rng(seed)
    hits = [(0.0, [58, 62, 65], 0.16), (0.18, [58, 62, 65], 0.16), (0.36, [60, 65, 69], 0.13),
            (0.5, [62, 65, 70, 74], 1.2)]
    for st, chord, d in hits:
        for m in chord:
            f = mtof(m)
            i0 = secs(st)
            nn = secs(d + 0.25)
            tt = t_axis(nn)
            ph = 2 * np.pi * f * tt * (1 + 0.002 * np.sin(2 * np.pi * 5 * tt)) + r.uniform(0, 6)
            saw = sum(np.sin(k * ph) / k for k in range(1, 16) if k * f < 7000)
            env = np.clip(tt / 0.006, 0, 1) * np.clip((d + 0.2 - tt) / 0.2, 0, 1) * (1 + 0.6 * np.exp(-tt / 0.03))
            bright = 0.4 + 0.6 * np.exp(-tt / 0.2)
            v = lp(saw, 2500) * bright + saw * (1 - bright) * 0.3
            out[i0:i0 + nn] += (v * env)[:n - i0] * 0.3
    for st in (0.0, 0.5):
        tim = thump(seed + 5, 110, 70, 0.35, 1.2)
        i0 = secs(st)
        out[i0:i0 + len(tim)] += tim[:n - i0] * 0.9
    sw = bp(white(n, seed + 7), 2000, 9000) * env_points(n, [(0, 0), (0.45, 0.0), (0.5, 0.3), (1.2, 0)])
    out += sw
    out = bp(np.tanh(out * 1.5), 220, 5500, 3)  # small TV speaker
    return with_space(out, IR_ROOM, 0.25)


def siren(dur, seed, period=2.4, f_lo=650, f_hi=1450):
    """US police wail, heard from down the street (distance filtered, outdoor slap)."""
    n = secs(dur)
    t = t_axis(n)
    f = f_lo + (f_hi - f_lo) * (0.5 - 0.5 * np.cos(2 * np.pi * t / period))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in (1, 2, 3, 4, 5))
    x = bp(np.tanh(1.5 * x), 400, 3200)
    x = lp(x, 2200)
    return with_space(x, IR_OUT, 0.5)[:n]


def knock(seed, v=1.0):
    """A heavy knock on an apartment door: knuckle slap, wood panel ring, low thud."""
    L = 0.35
    x = modes([165, 310, 520, 880], [1, 0.7, 0.45, 0.25], [0.05, 0.035, 0.02, 0.012], L, seed, 0.03)
    x += burst(L, 600, 4000, 0.003, seed + 1) * 0.7 + thump(seed + 2, 120, 70, 0.04, L) * 0.6
    return x * np.clip(t_axis(secs(L)) / 0.0006, 0, 1) * v


def radio_squelch(seed, dur=0.9):
    """Police radio: squelch burst, a garbled dispatcher voice (formant buzz), squelch tail."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    sq = bp(white(n, seed), 400, 3500) * (env_points(n, [(0, 1), (0.08, 1), (0.1, 0)]) +
                                          env_points(n, [(0, 0), (dur - 0.14, 0), (dur - 0.12, 1), (dur, 0.6)]))
    f0 = 130 * (1 + 0.15 * smooth_random(n, 6, seed + 1))
    src = sum(np.sin(2 * np.pi * k * np.cumsum(f0) / SR) / k for k in range(1, 20))
    syl = (np.sin(2 * np.pi * 5.5 * t + r.uniform(0, 6)) > -0.2).astype(float)
    v = resonator_tv(src, 800 + 600 * (0.5 + 0.5 * smooth_random(n, 9, seed + 2)), 5) * syl
    v *= env_points(n, [(0, 0), (0.11, 0), (0.14, 1), (dur - 0.16, 1), (dur - 0.13, 0), (dur, 0)])
    return bp(np.tanh(2 * (sq * 0.5 + v * 0.4)), 400, 3200, 3)


def vcr_insert(seed):
    """VCR: cassette pushed in, door flap, carriage clunk down, motor and head drum spinning up."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    out = np.zeros(n)
    for dt, f, v in ((0.0, (650, 1300, 2400), 0.7), (0.32, (240, 480, 950), 1.0), (0.38, (1800, 3100), 0.5)):
        m = modes(list(f), [1, 0.6, 0.35][:len(f)], [0.03, 0.02, 0.012][:len(f)], 0.2, seed + int(dt * 100), 0.03)
        m += burst(0.2, 800, 6000, 0.002, seed + 50 + int(dt * 100)) * 0.6
        i = secs(dt)
        out[i:i + len(m)] += m * v
    spin = np.clip((t - 0.45) / 0.5, 0, 1)
    f = 30 + 30 * spin
    ph = 2 * np.pi * np.cumsum(f) / SR
    motor = (np.sin(ph) * 0.3 + 0.2 * np.sin(7 * ph) + 0.15 * np.sin(31 * ph)) * spin * (t > 0.45)
    tail = np.clip((1.25 - t) / 0.35, 0, 1)  # motor settles to the quiet playback hum (tape bed)
    out += bp(motor, 100, 4000) * 0.3 * tail
    out += bp(white(n, seed + 9), 3000, 9000) * spin * 0.03 * tail
    return out


def slide_whistle(seed, dur=0.5, f0=1900, f1=360, up=0.06):
    """Jaw-drop slide whistle: a short up-blip then a long breathy slide down, with a little vibrato."""
    n = secs(dur)
    t = t_axis(n)
    tu = np.clip(t / up, 0, 1)
    td = np.clip((t - up) / (dur - up), 0, 1)
    f = np.where(t < up, f0 * 0.8 + 0.2 * f0 * tu, f0 * (f1 / f0) ** (td ** 0.85))
    f *= 1 + 0.018 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    br = resonator_tv(white(n, seed), f, 6) * 0.25
    return (x + br) * env_points(n, [(0, 0), (0.02, 0.8), (0.1, 1), (dur * 0.8, 0.9), (dur, 0)])


def juice_hit(seed):
    """The big comic hit on 'juice!': sub boom + timpani, a falling brass 'BWAAH' stab, crash cymbal, hall."""
    L = 2.6
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    boom = thump(seed, 120, 36, 0.45, L) * 1.3
    tim = np.sin(2 * np.pi * np.cumsum(98 * (1 + 0.06 * np.exp(-t / 0.05))) / SR) * np.exp(-t / 0.6) * 0.5
    crack = bp(r.standard_normal(n), 300, 6000) * np.exp(-t / 0.03) * 0.8
    brass = np.zeros(n)
    bend = 2 ** (-2.0 / 12 * np.clip((t - 0.22) / 0.5, 0, 1) ** 1.5)  # fall-off after the hit
    fc = 900 + 2600 * np.exp(-t / 0.25)
    for m in (34, 41, 46, 50, 53, 58):
        f = mtof(m) * bend * (1 + r.uniform(-0.003, 0.003))
        ph = 2 * np.pi * np.cumsum(f) / SR + r.uniform(0, 6)
        for k in range(1, 30):
            fk = k * f
            w = 1 / k * np.exp(-fk / fc)
            brass += w * np.sin(k * ph)
    brass = np.tanh(brass * 0.6) * env_points(n, [(0, 0), (0.015, 1), (0.2, 0.75), (0.75, 0.35), (1.1, 0), (L, 0)])
    crash_f = np.sort(r.uniform(3000, 11000, 24))
    crash = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(0.6, 1.4)) for f in crash_f) / 8
    crash += hp(r.standard_normal(n), 3500) * (np.exp(-t / 0.05) * 0.8 + np.exp(-t / 0.9) * 0.35)
    x = boom + tim + crack + brass * 0.55 + crash * 0.45
    x = peak_eq(x, 2400, -3.0, 0.8)
    return with_space(x * np.clip(t / 0.0008, 0, 1), IR_HALL, 0.28)


def chalk(dur, seed, squeaks=()):
    """Chalk drawing on a blackboard: gritty stroke scratches, stick-slip squeaks at given times."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    strokes = 0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t + r.uniform(0, 6)) ** 2
    grit = np.zeros(n)
    cnt = int(dur * 900)
    idx = r.integers(0, n, cnt)
    grit[idx] = r.lognormal(0, 0.7, cnt)
    grit = bp(grit, 1500, 8000) * 0.5 + bp(white(n, seed + 1), 2000, 6000) * 0.25
    x = grit * strokes
    for tc, f0, d in squeaks:
        i = secs(tc)
        m = secs(d)
        tt = t_axis(m)
        f = f0 * (1 + 0.04 * smooth_random(m, 30, seed + i % 97)) * (1 + 0.08 * tt / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * tt / d) ** 0.5 * 0.9
        x[i:i + m] += s[:n - i]
    return x


def chalk_tap(seed):
    L = 0.1
    x = modes([1900, 3300, 5200], [1, 0.6, 0.3], [0.006, 0.004, 0.003], L, seed) + burst(L, 1000, 8000, 0.002, seed + 1)
    return x * np.clip(t_axis(secs(L)) / 0.0004, 0, 1)


def spotlight_clunk(seed):
    """Theatre spotlight switching on: heavy relay KA-CHUNK and the lamp's filament hum swelling in."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    k1 = modes([140, 330, 760, 1500], [1, 0.7, 0.4, 0.2], [0.05, 0.035, 0.02, 0.01], L, seed) + burst(L, 500, 5000, 0.004, seed + 1) * 0.8
    k2 = np.zeros(n)
    i = secs(0.06)
    k2[i:] = (modes([95, 240, 600], [1, 0.6, 0.3], [0.08, 0.05, 0.03], L, seed + 2) + burst(L, 300, 3000, 0.006, seed + 3) * 0.6)[:n - i]
    hum = (np.sin(2 * np.pi * 120 * t) + 0.4 * np.sin(2 * np.pi * 240 * t)) * np.clip((t - 0.05) / 0.4, 0, 1) * 0.08
    return with_space(k1 + k2 * 1.2 + hum, IR_EMPTY, 0.35)


def crickets(dur, seed, n_crickets=3):
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(n_crickets):
        fc = r.uniform(4200, 5200)
        x = np.zeros(n)
        tc = r.uniform(0, 0.4)
        period = r.uniform(0.45, 0.8)
        while tc < dur - 0.1:
            for p in range(int(r.integers(3, 5))):
                L = secs(0.018)
                tt = t_axis(L)
                i = secs(tc + p * 0.032)
                if i + L < n:
                    x[i:i + L] += np.sin(2 * np.pi * fc * tt) * np.sin(np.pi * tt / 0.018)
            tc += period * r.uniform(0.9, 1.1)
        pan = r.uniform(-0.7, 0.7)
        gl, gr = pan_gains(pan)
        out[:, 0] += x * gl * r.uniform(0.4, 1)
        out[:, 1] += x * gr * r.uniform(0.4, 1)
    return with_space(out, IR_OUT, 0.4)[:n]


def fluorescent(dur, seed):
    """Interrogation-room fluorescent tubes: 120 Hz buzz with odd harmonics, a little flicker, ballast hiss."""
    n = secs(dur)
    t = t_axis(n)
    x = sum(np.sin(2 * np.pi * 120 * k * t + k * 0.7) / k ** 1.1 for k in (1, 2, 3, 4, 5, 7, 9, 11))
    x *= 0.02 * (1 + 0.1 * smooth_random(n, 1.5, seed))
    x += bp(white(n, seed + 1), 3000, 9000) * 0.003
    return stereo_widen(x + lp(brown(n, seed + 2), 200) * 0.012, seed, 0.5)


def traffic_day(dur, seed, passes=((0.6, -0.8, 0.7), (2.4, 0.7, -0.6))):
    """Sunny street: city rumble, cars passing (doppler, tyre hiss), a far horn."""
    n = secs(dur)
    t = t_axis(n)
    rumble = lp(brown(n, seed), 300) * 0.04 * (1 + 0.2 * smooth_random(n, 0.3, seed + 1))
    out = stereo_widen(rumble, seed + 2, 0.7)
    for k, (tc, p0, p1) in enumerate(passes):
        e = np.exp(-((t - tc) / 0.8) ** 2)
        tyre = bp(pink(n, seed + 10 + k), 500, 5000) * e * 0.06
        eng_f = 85 * (1 + 0.05 * np.tanh(-(t - tc) * 2))
        eng = lp(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(eng_f) / SR)), 600) * e * 0.04
        p = np.interp(t, [tc - 1.5, tc + 1.5], [p0, p1])
        th = (p + 1) * np.pi / 4
        car = tyre + eng
        out += np.stack([car * np.cos(th), car * np.sin(th)], axis=1)
    return out


def horn(seed, dur=0.35):
    n = secs(dur)
    t = t_axis(n)
    x = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.5 for f in (370, 466))
    x = lp(bp(x, 300, 3000), 1800)
    return with_space(x * env_points(n, [(0, 0), (0.02, 1), (dur - 0.05, 1), (dur, 0)]), IR_OUT, 0.6)


def tape_bed(dur, seed):
    """VCR playback on the TV cart: tape hiss, head-drum hum, faint picture buzz."""
    n = secs(dur)
    t = t_axis(n)
    hiss = bp(pink(n, seed), 1500, 9000) * 0.02
    hum = (np.sin(2 * np.pi * 30 * t) * 0.3 + np.sin(2 * np.pi * 60 * t) * 0.25 + np.sin(2 * np.pi * 180 * t) * 0.08) * 0.05
    return stereo_widen(hiss + hum, seed, 0.3)


# =============================================================== BEDS
# Bank lobby (s01-s04, 0 - 6.87): marble hall air, ventilation, distant indistinct chatter, far heel clicks
def lobby(dur, seed):
    n = secs(dur)
    air = room_tone(dur, seed, warm=False) * 1.0
    vent = stereo_widen(bp(pink(n, seed + 1), 150, 1200) * 0.012, seed + 2, 0.8)
    chat = murmur(dur, seed + 3, f0=(105, 230), laugh_p=0.08, voices=5, gap=(0.3, 1.2)) * 0.9
    r = rng(seed + 4)
    heels = np.zeros((n, 2))
    tc = r.uniform(0.2, 0.6)
    while tc < dur - 0.3:
        h = modes([2400, 3900], [1, 0.5], [0.012, 0.008], 0.05, int(tc * 100) + seed, 0.05) + burst(0.05, 1500, 7000, 0.002, seed + int(tc * 10))
        add_click(heels, secs(tc), h * 0.012, -0.5 + 0.2 * np.sin(tc))
        tc += r.uniform(0.45, 0.6)
    heels = with_space(heels, IR_HALL, 0.8)[:n]
    return air + vent + chat + heels


lb = lobby(7.0, 100)
bed(lb, 0.0, -22.0, [(0, 1), (fr(56), 1), (fr(56) + 0.03, 0.3), (fr(100), 0.3), (fr(100) + 0.03, 0.8),
                     (fr(150), 0.8), (fr(150) + 0.1, 0.45), (fr(206) - 0.1, 0.45), (fr(206), 0), (7.0, 0)], fin=0.01)
# CCTV POV (s02, s16): monitor hum + band-limited feed
bed(cctv_hum(fr(100) - fr(56), 110), fr(56), -26.0, [(0, 0), (0.03, 1), (1.4, 1), (fr(100) - fr(56), 0)], fin=0.005)
lb2 = lobby(fr(972) - fr(862) + 0.2, 120)
lb2_env = [(0, 0), (0.05, 1), (fr(925) - fr(862), 1), (fr(925) - fr(862) + 0.03, 0.0), (fr(972) - fr(862) + 0.2, 0)]
bed(lb2, fr(862), -22.0, lb2_env, fin=0.01)
cv = bp(lobby(fr(972) - fr(925), 130), 350, 3500, 3)
bed(cv, fr(925), -27.0, [(0, 0), (0.03, 1), (1.5, 1), (fr(972) - fr(925), 0)], fin=0.005)
bed(cctv_hum(fr(972) - fr(925), 140), fr(925), -26.0, [(0, 0), (0.03, 1), (1.5, 1), (fr(972) - fr(925), 0)], fin=0.005)
# Wheeler's kitchen, daytime (s05-s06, s08-s13): room tone + fridge + faint street and birds through the window
k1 = room_tone(fr(800) - fr(206) + 0.2, 200, fridge=0.8)
bed(k1, fr(206), -25.0, [(0, 0), (0.05, 1), (fr(340) - fr(206), 1), (fr(340) - fr(206) + 0.05, 0.25),
                          (fr(414) - fr(206), 0.25), (fr(414) - fr(206) + 0.05, 1), (fr(746) - fr(206), 1),
                          (fr(746) - fr(206) + 0.05, 1.25), (fr(800) - fr(206), 1.25), (fr(800) - fr(206) + 0.2, 0)])
kout = traffic_day(fr(800) - fr(206), 210, passes=((3.0, -0.6, 0.6), (9.0, 0.6, -0.5), (14.5, -0.5, 0.4))) * 0.5
kout = lp(kout, 1500) + birds(fr(800) - fr(206), 220) * 0.25
bed(kout, fr(206), -29.0, [(0, 0), (0.05, 1), (fr(340) - fr(206), 1), (fr(340) - fr(206) + 0.05, 0),
                            (fr(414) - fr(206), 0), (fr(414) - fr(206) + 0.05, 1), (fr(800) - fr(206) - 0.05, 1),
                            (fr(800) - fr(206), 0)])
# s07 invisible-ink insert: candle flame + a soft heat sizzle as the writing browns (from f370)
bed(candle(fr(414) - fr(340), 300, 4.0), fr(340), -24.0, [(0, 0), (0.1, 1), (fr(414) - fr(340) - 0.1, 1),
                                                          (fr(414) - fr(340), 0)])
sz_n = secs(fr(414) - fr(370))
sizzle = bp(white(sz_n, 310), 2500, 9000) * (1 + 0.8 * np.abs(smooth_random(sz_n, 25, 311))) * 0.02
bed(sizzle, fr(370), -27.0, [(0, 0), (0.6, 1), (fr(414) - fr(370) - 0.1, 1), (fr(414) - fr(370), 0)])
# Pittsburgh street, sunny (s14 26.67-28.73, s17 32.4-34.07)
st1 = traffic_day(fr(862) - fr(800), 400, passes=((0.4, -0.9, 0.8), (1.7, 0.8, -0.7)))
st1 = st1 + birds(fr(862) - fr(800), 410) * 0.6 + stereo_widen(bp(pink(secs(fr(862) - fr(800)), 412), 200, 2000) * 0.01, 413, 0.8)
bed(st1, fr(800), -19.0, [(0, 0), (0.03, 1), (fr(862) - fr(800) - 0.05, 1), (fr(862) - fr(800), 0)], fin=0.005)
st2 = traffic_day(fr(1022) - fr(972), 420, passes=((0.8, 0.8, -0.7),)) + birds(fr(1022) - fr(972), 430) * 0.6
bed(st2, fr(972), -19.0, [(0, 0), (0.03, 1), (fr(1022) - fr(972) - 0.05, 1), (fr(1022) - fr(972), 0)], fin=0.005)
# s18 dark living room, the CRT on: tube hum, faint crickets outside
lr_d = fr(1110) - fr(1022)
lr = room_tone(lr_d, 500) + cctv_hum(lr_d, 510) * 0.6 + crickets(lr_d, 520) * 0.4
bed(lr, fr(1022), -26.0, [(0, 0), (0.05, 1), (lr_d - 0.05, 1), (lr_d, 0)], fin=0.005)
# s19 night outside his apartment: crickets, night air
na_d = fr(1163) - fr(1110)
na = crickets(na_d, 600, 4) + stereo_widen(lp(brown(secs(na_d), 610), 300) * 0.03, 611, 0.7)
bed(na, fr(1110), -24.0, [(0, 0), (0.05, 1), (na_d - 0.05, 1), (na_d, 0)], fin=0.005)
# s20-s21 interrogation room: fluorescent buzz; the tape playing on the TV from the VCR play (39.9)
ir_d = fr(1330) - fr(1163)
bed(fluorescent(ir_d, 700), fr(1163), -26.0, [(0, 0), (0.05, 1), (ir_d - 0.08, 1), (ir_d, 0)], fin=0.005)
tp_t0 = fr(1180) + 0.6
bed(tape_bed(fr(1330) - tp_t0, 710), tp_t0, -27.0, [(0, 0), (0.3, 1), (fr(1330) - tp_t0 - 0.1, 1), (fr(1330) - tp_t0, 0)])
# s22, s24 university office: quiet room, clock, distant hallway, autumn birds outside (insert s23 keeps it very low)
of_d = fr(1628) - fr(1330)
of = room_tone(of_d, 800) + murmur(of_d, 810, f0=(110, 220), laugh_p=0.15, voices=3, gap=(1.0, 3.0)) * 0.3
of = of + lp(birds(of_d, 820), 4000) * 0.2
bed(of, fr(1330), -25.0, [(0, 0), (0.05, 1), (fr(1415) - fr(1330), 1), (fr(1415) - fr(1330) + 0.1, 0.35),
                          (fr(1565) - fr(1330), 0.35), (fr(1565) - fr(1330) + 0.1, 0.8), (of_d - 0.08, 0.8), (of_d, 0)],
    fin=0.005)
# s25-s26 the lemon in the spotlight: quiet dark room, the lamp's hum, fading out over the end card
lm_d = 59.5 - fr(1628)
lm = room_tone(lm_d, 900, warm=False) * 0.7 + fluorescent(lm_d, 910) * 0.25
bed(lm, fr(1628), -29.0, [(0, 0), (0.1, 1), (3.5, 1), (lm_d - 0.3, 0.4), (lm_d, 0)], fout=0.2)

# =============================================================== SPOTS
# s01: he struts in through the doors; entry chime (f8)
put(with_space(glass_door(1000), IR_HALL, 0.25), 0.01, -16.0, "glass door pushed open", pan=-0.2,
    fin=0.001, fout=0.1)
put(with_space(door_chime(1010), IR_HALL, 0.3), E["doorChime"], -11.0, "bank door entry chime (ding-dong)", pan=-0.15,
    fin=0.001, fout=0.3)
for k, tt in enumerate((0.5, 1.0, 1.5)):
    put(with_space(step(1020 + k, "marble"), IR_HALL, 0.3), tt, -21.0, "sneaker steps on marble", pan=-0.1 + 0.08 * k,
        fin=0.0005, fout=0.08, log=k == 0)
# s02 CCTV POV (f56): REC beep, then the camera servo whirring
put(rec_beep(), E["cctvIn"], -14.0, "CCTV REC beep", pan=0.25, fin=0.001, fout=0.01)
put(with_space(servo_whir(1030, 0.6), IR_HALL, 0.15), E["cctvIn"] + 0.12, -17.0, "CCTV servo whir", pan=0.25,
    fin=0.01, fout=0.05)
# s04 voice pause (f150-206): a juice drop runs down his cheek (f160), eyes sting, the drop falls off his chin
put(with_space(drop_plink(1040, 1000, 2400), IR_HALL, 0.15), E["dripStart"], -9.0, "juice drop 'plink' on his cheek",
    fin=0.0005, fout=0.05)
put(rubber_squeak(1045, 2500, 0.16), fr(176), -13.0, "eyes-sting squint squeak", fin=0.003, fout=0.03)
put(with_space(drop_plink(1050, 700, 1700, 0.06), IR_HALL, 0.2), fr(192), -12.0, "drop falls off his chin 'plip'",
    fin=0.0005, fout=0.05)
# s05 the squeeze (f214) and juice drips
put(with_space(squish(1060, 0.55), IR_KITCHEN, 0.15), E["squeeze"], -11.0, "lemon squeeze squish", fin=0.005,
    fout=0.06)
for k, tt in enumerate((7.72, 7.98)):
    put(with_space(drop_plink(1070 + k, 800 + 100 * k, 1900), IR_KITCHEN, 0.2), tt, -18.0, "juice drips", fin=0.0005,
        fout=0.05, log=k == 0)
put(with_space(rub(1080, 0.35), IR_KITCHEN, 0.1), fr(236), -20.0, "lemon rubbed on his face", fin=0.01, fout=0.05)
# s06 idea (f300): lightbulb ding
put(with_space(bell(2093.0, 1100, 1.8, taus=(1.3, 0.8, 0.4, 0.2, 0.1)), IR_KITCHEN, 0.25), E["ideaDing"], -10.0,
    "idea DING (lightbulb bell, C7)", pan=0.1, fin=0.0005, fout=0.4)
# s07 invisible ink: paper lifted over the candle, rustle, browning crackle
put(crinkle(0.6, 1200, 120, shape=[(0, 0), (0.1, 1), (0.3, 0.6), (0.6, 0)]), fr(342), -17.0, "paper lifted (rustle)",
    pan=-0.1, fin=0.01, fout=0.05)
put(crinkle(1.2, 1210, 60, 2500, 9000, shape=[(0, 0), (0.3, 1), (0.9, 0.7), (1.2, 0)]), E["inkReveal"], -19.0,
    "ink browning: crackle", fin=0.05, fout=0.1)
# s08 mirror: rubbing both cheeks, then the invisibility fantasy sparkle (f482)
for k, tt in enumerate((14.15, 14.55, 14.95, 15.35)):
    put(with_space(rub(1300 + k, 0.3), IR_KITCHEN, 0.1), tt, -21.0, "cheek rubs (lemon halves)", pan=(-0.2, 0.2)[k % 2],
        fin=0.01, fout=0.05, log=k == 0)
put(with_space(stereo_widen(sparkle(1400, 1.4), 1401, 0.8), IR_HALL, 0.4), E["invisible"] - 0.6, -14.0,
    "invisibility sparkle (peak at f482)", fin=0.05, fout=0.3)
# s09-s10 the Polaroid: pick up (f530), charging whine, SHUTTER + FLASH (f610), eject whirr (f616), photo shakes
put(with_space(plastic_clack(1500) + np.concatenate([np.zeros(secs(0.09)), plastic_clack(1501, 0.6)])[:secs(0.12)],
               IR_KITCHEN, 0.2), E["pickCamera"], -15.0, "Polaroid picked up (plastic clack)", pan=0.1, fin=0.0005)
put(flash_whine(0.7), E["flash"] - 0.7, -17.0, "flash charging whine (19.63-20.33)", pan=0.05, fin=0.05, fout=0.005)
put(flash_pop(1600), E["flash"], -5.0, "SHUTTER + FLASH pop (ka-chunk, zap, thump, glassy ring)", fin=0.0005, fout=0.3)
put(eject_whirr(1700, 0.8), E["photoEject"], -14.0, "photo eject whirr 20.53-21.33", pan=0.05, fin=0.01, fout=0.05)
for k, tt in enumerate((21.45, 21.62, 21.79, 21.96)):
    put(flap(1750 + k), tt, -21.0, "photo shaken (flaps)", pan=0.1, fin=0.002, fout=0.03, log=k == 0)
# s12 "Bad aim?" (f746): record scratch - the music stops dead
put(record_scratch(1800), E["badAim"] - 0.03, -7.0, "RECORD SCRATCH (score cut)", fin=0.002, fout=0.05)
# s13 shrug (f776): windbreaker rustle
put(cloth(1850, 0.35), E["shrug"], -21.0, "windbreaker shrug rustle", fin=0.01, fout=0.05)
# s14 street strut, the bank door (f850)
for k, tt in enumerate((26.92, 27.42, 27.92)):
    put(step(1900 + k, "street"), tt, -20.0, "strut steps (sidewalk)", pan=0.3 - 0.15 * k, fin=0.0005, fout=0.06,
        log=k == 0)
put(horn(1950), 27.55, -24.0, "far car horn", pan=-0.7, fin=0.005, fout=0.05)
put(with_space(glass_door(1960), IR_OUT, 0.2), E["bankDoor"] - 0.25, -16.0, "bank door pushed", pan=-0.1, fin=0.001,
    fout=0.1)
put(with_space(door_chime(1970, (86, 81)), IR_HALL, 0.3), E["bankDoor"], -16.0, "second door chime (inside)",
    pan=-0.1, fin=0.001, fout=0.3)
# s15-s16: the CCTV catches him smiling (f925), REC beep, servo; thumbs-up gleam (f940)
put(rec_beep(), fr(925) + 0.01, -14.0, "CCTV REC beep", pan=0.25, fin=0.001, fout=0.01)
put(with_space(servo_whir(2030, 0.5, 160, 280), IR_HALL, 0.15), E["cctvSmile"], -18.0, "CCTV servo zoom whir",
    pan=0.25, fin=0.01, fout=0.05)
gl_ = bell(4186.0, 2040, 1.0, ratios=(1.0, 1.5, 2.0), amps=(1, 0.4, 0.3), taus=(0.5, 0.3, 0.2))
gl_[:secs(0.5)] += sparkle(2041, 0.5, 5000, 10000) * 0.3
put(with_space(gl_, IR_HALL, 0.3),
    E["thumbsUp"], -10.0, "thumbs-up / grin gleam 'ting!'", pan=0.1, fin=0.0005, fout=0.2)
# s17 second bank: skipping out with the money bag (f985)
for k, tt in enumerate((32.50, 32.66, 33.12, 33.28, 33.74, 33.90)):
    put(step(2100 + k, "street", 0.8), tt, -21.0, "skip steps", pan=-0.2 + 0.08 * k, fin=0.0005, fout=0.06, log=k == 0)
put(coins(2200, 0.55), E["moneyBag"], -10.0, "cash bag jingle (coins + cloth)", pan=0.05, fin=0.002, fout=0.1)
for k, tt in enumerate((33.14, 33.76)):
    put(coins(2210 + k, 0.3, 12), tt, -16.0, "bag jingles on the skips", pan=0.05, fin=0.002, fout=0.1, log=k == 0)
# s18 the 11 o'clock news: news fanfare (f1024) from the TV speaker (the CRT hum is in the beds)
put(news_jingle(2310), E["newsJingle"], -12.0, "TV NEWS JINGLE (synth brass + timpani, TV speaker)", pan=0.1,
    fin=0.003, fout=0.3)
# s19 police at night (f1110): siren from down the street, knocks on the door, radio squelch
put(siren(2.17, 2400), fr(1110) - 0.4, -16.0, "police siren wail (distant) 36.6-38.77, out on the cut",
    pan=0.2, fin=0.3, fout=0.12)
for k, tt in enumerate((37.02, 37.24, 37.46)):
    put(with_space(knock(2500 + k, 1.0 - 0.05 * k), IR_ROOM, 0.25), tt, -13.0, "door knocks (x3)", pan=-0.2,
        fin=0.0005, fout=0.08, log=k == 0)
put(radio_squelch(2550, 0.8), 38.2, -20.0, "police radio squelch + garbled dispatcher", pan=0.4, fin=0.002, fout=0.05)
# s20 the tape: remote click, VCR clunk (f1180), motor; play
put(plastic_clack(2600, 0.5), fr(1180) - 0.25, -21.0, "remote button click", pan=-0.2, fin=0.0005)
put(with_space(vcr_insert(2610), IR_ROOM, 0.2), E["vcrPlay"], -11.0, "VCR clunk, carriage down, motor spin-up",
    pan=0.15, fin=0.0005, fout=0.2)
# s20 jaw drop (f1230): slide whistle
put(with_space(slide_whistle(2700, 0.46), IR_ROOM, 0.15), E["jawDrop"], -9.0, "JAW-DROP SLIDE WHISTLE (41.0-41.46)",
    fin=0.003, fout=0.03)
# s21 "But... I wore the juice!" - the big hit on 'juice!' (f1317)
put(juice_hit(2800), E["juiceKick"], -3.0, "BIG COMIC HIT on 'juice!' (boom, falling brass stab, crash)", fin=0.0005,
    fout=0.4)
# s22 the scientists: newspaper (f1340)
put(with_space(crinkle(0.75, 2900, 260, 900, 8000, shape=[(0, 1), (0.05, 1), (0.2, 0.4), (0.35, 0.9), (0.75, 0)], snap=1.5),
               IR_ROOM, 0.15), E["newspaper"], -12.0, "newspaper shaken open", pan=-0.15, fin=0.003, fout=0.08)
for k, tt in enumerate((45.0, 45.5, 46.0, 46.5)):  # office wall clock
    put(with_space(tick(2950 + k), IR_ROOM, 0.3), tt, -30.0, "office wall clock ticks", pan=0.5, fin=0.0003,
        fout=0.1, log=k == 0)
# s23 the graph draws in chalk (f1430 -> f1490 peak): scratching strokes, squeaks, a tap at the peak
ch_d = fr(1490) - fr(1430) + 0.3
put(chalk(ch_d, 3000, squeaks=((0.02, 2600, 0.14), (0.9, 2300, 0.12), (1.6, 2900, 0.1), (ch_d - 0.32, 3100, 0.2))),
    E["graphDraw"], -15.0, "chalk drawing the curve 47.67-49.97 (squeaks)", pan=0.1, fin=0.005, fout=0.05)
put(with_space(chalk_tap(3010), IR_ROOM, 0.2), E["graphPeak"], -14.0, "chalk tap at the peak", pan=0.1, fin=0.0003)
for k, tt in enumerate((50.6, 51.05)):
    put(chalk(0.35, 3020 + k), tt, -21.0, "chalk stroke (dip, rise)", pan=0.1, fin=0.01, fout=0.05, log=k == 0)
# s25 the lemon in the spotlight (f1628), the final soft ting (f1690)
put(spotlight_clunk(3100), E["lemonPush"] - 0.03, -13.0, "spotlight on: KA-CHUNK + lamp hum", fin=0.0005, fout=0.3)
ting = bell(2349.3, 3200, 2.5, ratios=(1.0, 2.0, 3.0, 4.2), amps=(1.0, 0.25, 0.12, 0.05), taus=(1.6, 0.9, 0.5, 0.3))
ting[:secs(0.8)] += sparkle(3201, 0.8, 4000, 9000) * 0.15
put(with_space(stereo_widen(ting, 3202, 0.4), IR_HALL, 0.35), fr(1690), -9.0, "lemon 'ting' (soft D7 bell + sparkle)",
    fin=0.0005, fout=0.6)

# =============================================================== OUTPUT
with open(f"{STEMS}/sfx_cues.txt", "w") as f:
    for t, rel, label in sorted(CUES):
        f.write(f"{t:7.3f}  f{t * 30:6.1f}  {rel:+6.1f} LU  {label}\n")
for t, rel, label in sorted(CUES):
    print(f"{t:7.3f}  {rel:+6.1f}  {label}")
for name, x in (("sfx_beds", beds), ("sfx_spots", spots), ("sfx", beds + spots)):
    x = x - np.mean(x, axis=0)
    x[:secs(0.003)] *= np.linspace(0, 1, secs(0.003))[:, None]
    x[-secs(0.05):] *= np.linspace(1, 0, secs(0.05))[:, None]
    write(f"{STEMS}/{name}.wav", x)
    print(name, "peak", round(float(np.abs(x).max()), 3))
