"""Synthesized SFX + ambience beds for "The Same Order Every Friday".

Writes:
  stems/sfx_beds.wav   continuous ambiences (rain, room tone, shop, wind, crickets ...)
  stems/sfx_spots.wav  discrete events (scooter, steps, knocks, door, clinks, ticks ...)
  stems/sfx.wav        sum of both
All 48 kHz stereo float. Every event gets short raised-cosine fades (see common.place).
"""
import numpy as np

from common import (
    N, SR, bp, brown, convolve_stereo, env_points, expdecay, fades, gate_env, hp, lp,
    make_ir, new_track, peak_eq, pink, place, resonator, rng, secs, smooth_random,
    stereo_widen, t_axis, white, write, STEMS,
)

from common import place as _place

EVENTS = []


def place(track, sig, t, gain=1.0, pan=0.0, fin=0.002, fout=0.01):
    if track is spots:
        EVENTS.append((t, 20 * np.log10(np.abs(sig).max() * gain + 1e-12)))
    _place(track, sig, t, gain, pan, fin, fout)


beds = new_track()
spots = new_track()
R = rng(1234)

# shared spaces
IR_PORCH = make_ir(rt60=0.45, seed=11, bright=7000, width=0.8)
IR_ROOM = make_ir(rt60=0.6, seed=12, bright=6000, width=0.7)
IR_SHOP = make_ir(rt60=0.9, seed=13, bright=6500, width=0.9)
IR_EMPTY = make_ir(rt60=1.3, seed=14, bright=5000, width=1.0)
IR_HALL = make_ir(rt60=2.6, seed=15, bright=8000, width=1.0)


def resonator_tv(x, f_arr, q, block=256):
    """Resonator with slowly time-varying centre frequency (block-wise, state carried)."""
    from scipy import signal as sg
    out = np.zeros_like(x)
    zi = np.zeros(2)
    for i in range(0, len(x), block):
        b, a = sg.iirpeak(float(f_arr[i]), q, fs=SR)
        out[i:i + block], zi = sg.lfilter(b, a, x[i:i + block], zi=zi)
    return out


def with_space(x, ir, wet):
    dry = np.stack([x, x], axis=1) if x.ndim == 1 else x
    tail = len(ir)
    padded = np.concatenate([dry, np.zeros((tail, 2))])
    w = convolve_stereo(padded, ir)
    return np.concatenate([dry, np.zeros((tail, 2))]) * (1 - wet * 0.5) + w * wet


def place_st(track, sig, t, gain=1.0, pan=0.0, fin=0.002, fout=0.02):
    """Place stereo (after panning a mono source first if needed)."""
    if sig.ndim == 1:
        place(track, sig, t, gain, pan, fin, fout)
        return
    if pan != 0.0:
        th = (pan + 1) * np.pi / 4
        sig = sig * np.array([np.cos(th), np.sin(th)]) * np.sqrt(2)
    place(track, sig, t, gain, 0.0, fin, fout)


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


# =============================================================== RAIN
def rain_layer(dur, seed, density=140, muffled=False):
    n = secs(dur)
    r = rng(seed)
    hissL = pink(n, seed + 1)
    hissR = pink(n, seed + 2)
    out = np.zeros((n, 2))
    for ch, h in enumerate((hissL, hissR)):
        h = bp(h, 400, 9000)
        h = peak_eq(h, 3000, 3, 0.7)
        mod = 1 + 0.12 * smooth_random(n, 0.4, seed + 10 + ch)
        out[:, ch] = h * 0.05 * mod
    # individual drops
    count = int(dur * density)
    for k in range(count):
        t0 = r.uniform(0, dur - 0.05)
        f = r.uniform(1500, 6500)
        L = secs(0.012)
        tt = t_axis(L)
        d = np.sin(2 * np.pi * f * tt) * np.exp(-tt / r.uniform(0.0015, 0.004))
        d += 0.5 * r.standard_normal(L) * np.exp(-tt / 0.001)
        a = 0.035 * min(r.lognormal(0, 0.45), 2.5)
        p = r.uniform(-0.9, 0.9)
        i = secs(t0)
        out[i:i + L, 0] += d * a * np.cos((p + 1) * np.pi / 4) * 1.4
        out[i:i + L, 1] += d * a * np.sin((p + 1) * np.pi / 4) * 1.4
    # gutter drips / puddle bubbles (Minnaert-like rising blips)
    for k in range(int(dur * 2.5)):
        t0 = r.uniform(0, dur - 0.1)
        f0 = r.uniform(700, 1500)
        L = secs(0.06)
        tt = t_axis(L)
        ph = 2 * np.pi * np.cumsum(f0 * (1 + 6 * tt)) / SR
        d = np.sin(ph) * np.exp(-tt / 0.012) * np.clip(tt / 0.001, 0, 1)
        a = 0.03 * r.uniform(0.4, 1.0)
        p = r.uniform(-0.7, 0.7)
        i = secs(t0)
        out[i:i + L, 0] += d * a * np.cos((p + 1) * np.pi / 4) * 1.4
        out[i:i + L, 1] += d * a * np.sin((p + 1) * np.pi / 4) * 1.4
    wash = lp(brown(n, seed + 3), 250) * 0.03
    out += np.stack([wash, wash], axis=1)
    if muffled:
        out = lp(out, 1800, 2)
        # glass taps
        for k in range(int(dur * 9)):
            t0 = r.uniform(0, dur - 0.03)
            L = secs(0.02)
            tt = t_axis(L)
            f = r.uniform(2200, 3600)
            d = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.003) * 0.02 * r.uniform(0.3, 1)
            p = r.uniform(-0.5, 0.5)
            i = secs(t0)
            out[i:i + L, 0] += d * np.cos((p + 1) * np.pi / 4)
            out[i:i + L, 1] += d * np.sin((p + 1) * np.pi / 4)
    return out


rain_out = rain_layer(9.8, 100)
e = env_points(len(rain_out), [(0, 1), (7.73, 1), (9.25, 0.9), (9.55, 0.0), (9.8, 0)])
place(beds, rain_out * e[:, None], 0.0, 1.0, fin=0.03, fout=0.05)

rain_in = rain_layer(2.4, 200, density=90, muffled=True)
e = env_points(len(rain_in), [(0, 0), (0.15, 1), (1.85, 1), (2.15, 0), (2.4, 0)])
place(beds, rain_in * e[:, None], 9.3, 0.55, fin=0.05, fout=0.05)


# =============================================================== ROOM TONES
def room_tone(dur, seed, warm=True):
    n = secs(dur)
    a = lp(brown(n, seed), 320 if warm else 220) * (0.03 if warm else 0.022)
    b = bp(pink(n, seed + 1), 200, 2500 if warm else 5000) * (0.006 if warm else 0.004)
    return stereo_widen(a + b, seed, 0.6)


# warm interior spilling out of the open door (4.75-7.73)
rt = room_tone(3.2, 300)
place(beds, rt * env_points(len(rt), [(0, 0), (0.5, 0.6), (2.6, 0.6), (3.2, 0)])[:, None], 4.75, 1.0)
# warm room tone 9.4-16.67
rt = room_tone(7.4, 310)
place(beds, rt * env_points(len(rt), [(0, 0), (0.2, 1), (7.0, 1), (7.27, 0), (7.4, 0)])[:, None], 9.4, 1.0)
# flashback 25.0-26.67 (warm, soft)
rt = room_tone(1.8, 320)
place(beds, rt * env_points(len(rt), [(0, 0), (0.4, 0.7), (1.5, 0.7), (1.75, 0), (1.8, 0)])[:, None], 25.0, 1.0)
# golden memory 36.67-38.83 (very soft)
rt = room_tone(2.25, 330)
place(beds, rt * env_points(len(rt), [(0, 0), (0.4, 0.5), (1.9, 0.5), (2.2, 0), (2.25, 0)])[:, None], 36.67, 1.0)


# =============================================================== SCOOTER (0-1.6)
def scooter():
    dur = 1.65
    n = secs(dur)
    t = t_axis(n)
    r = rng(400)
    # firing rate: decelerating putter -> idle -> cut
    rate = np.interp(t, [0, 0.9, 1.25, 1.65], [36, 23, 19, 15])
    rate *= 1 + 0.06 * smooth_random(n, 12, 401)
    ph = np.cumsum(rate) / SR
    fires = np.where(np.diff(np.floor(ph)) > 0)[0]
    pulses = np.zeros(n)
    for i in fires:
        if t[i] > 1.52:
            continue
        pulses[i] = r.uniform(0.65, 1.0)
    kl = secs(0.03)
    kt = t_axis(kl)
    kernel = (0.6 * r.standard_normal(kl) * np.exp(-kt / 0.004) +
              np.sin(2 * np.pi * 85 * kt) * np.exp(-kt / 0.012))
    eng = np.convolve(pulses, kernel)[:n]
    eng = 0.9 * resonator(eng, 160, 2.5) + 0.6 * resonator(eng, 430, 4) + 0.25 * lp(eng, 2200)
    whine_f = np.interp(t, [0, 1.1, 1.65], [780, 420, 380])
    whine = np.sin(2 * np.pi * np.cumsum(whine_f) / SR) * 0.03 * np.interp(t, [0, 1.1, 1.3], [1, 0.3, 0])
    speed = np.interp(t, [0, 0.9, 1.35, 1.65], [1, 0.45, 0.0, 0.0])
    tyre = bp(white(n, 402), 900, 6000) * 0.05 * speed
    tyre += bp(white(n, 403), 200, 900) * 0.04 * speed  # wet road swish
    x = eng * 0.5 + whine + tyre
    dist = np.interp(t, [0, 0.8, 1.2], [0.25, 0.85, 1.0])
    near = x * dist
    far = lp(x, 1200) * (1 - dist)
    x = near + far * 0.6
    x = fades(x, 0.25, 0.08)
    pan = np.interp(t, [0, 1.2], [-0.65, -0.05])
    th = (pan + 1) * np.pi / 4
    st = np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * np.sqrt(2)
    return st


sc = scooter()
place(spots, with_space(sc, IR_PORCH, 0.25), 0.0, 0.95, fin=0.2, fout=0.1)


def squeak(dur=0.32, seed=410):
    n = secs(dur)
    t = t_axis(n)
    f = np.interp(t, [0, dur], [2350, 2520]) * (1 + 0.006 * np.sin(2 * np.pi * 17 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.25 * np.sin(2 * ph + 0.3) + 0.08 * np.sin(3 * ph)
    am = 1 + 0.25 * smooth_random(n, 30, seed)
    env = env_points(n, [(0, 0), (0.04, 1), (0.2, 0.8), (dur, 0)])
    fr = bp(white(n, seed + 1), 2000, 5000) * 0.15
    return (tone * am * 0.8 + fr) * env


place(spots, with_space(squeak(), IR_PORCH, 0.35), 1.3, 0.055, pan=-0.1, fin=0.01, fout=0.05)


# =============================================================== FOOTSTEPS (wood porch)
def wood_step(seed, heavy=1.0):
    r = rng(seed)
    L = 0.25
    heel = modes([92, 160, 238, 405, 690, 1150], [1, 0.7, 0.6, 0.35, 0.25, 0.12],
                 [0.06, 0.045, 0.04, 0.025, 0.018, 0.01], L, seed)
    heel += burst(L, 500, 3500, 0.004, seed + 1) * 0.8
    heel += burst(L, 1200, 5000, 0.025, seed + 2) * 0.12  # wet sole
    heel *= np.clip(t_axis(secs(L)) / 0.0015, 0, 1)
    toe = modes([120, 210, 330, 560], [0.6, 0.5, 0.3, 0.2], [0.04, 0.03, 0.02, 0.012], L, seed + 3)
    toe += burst(L, 700, 4000, 0.003, seed + 4) * 0.4
    toe *= np.clip(t_axis(secs(L)) / 0.0015, 0, 1)
    out = np.zeros(secs(L + 0.08))
    out[:len(heel)] += heel * heavy
    d = secs(r.uniform(0.05, 0.075))
    out[d:d + len(toe)] += toe * 0.45 * heavy
    return out


def creak(dur, seed, f_pts, res=(820, 1460, 2300)):
    """Stick-slip creak: irregular pulse train through wood resonances."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    f = np.interp(t, np.linspace(0, dur, len(f_pts)), f_pts)
    f *= 1 + 0.15 * smooth_random(n, 25, seed + 1)
    ph = np.cumsum(f) / SR
    idx = np.where(np.diff(np.floor(ph)) > 0)[0]
    p = np.zeros(n)
    p[idx] = r.uniform(0.5, 1.0, len(idx))
    x = sum(resonator(p, fr, 9) * g for fr, g in zip(res, (1.0, 0.7, 0.4)))
    x += lp(p, 600) * 0.6
    x = bp(x, 250, 4500)
    env = env_points(n, [(0, 0), (dur * 0.2, 1), (dur * 0.7, 0.8), (dur, 0)])
    return x * env / (np.max(np.abs(x)) + 1e-9)


steps = [(1.63, -0.2, 0.8), (1.93, -0.12, 0.9), (2.23, -0.05, 1.0), (2.53, 0.02, 1.0), (2.83, 0.06, 0.85)]
for k, (tt, p, g) in enumerate(steps):
    s = wood_step(500 + k * 7, g)
    place(spots, with_space(s, IR_PORCH, 0.3), tt, 0.11, pan=p)
place(spots, creak(0.22, 560, [140, 220, 170]), 2.27, 0.06, pan=0.0, fin=0.02, fout=0.05)


# =============================================================== KNOCKS
def rap(seed, strength=1.0):
    L = 0.3
    x = modes([108, 182, 262, 395, 615, 980, 1480], [1, 0.85, 0.7, 0.5, 0.35, 0.22, 0.12],
              [0.09, 0.07, 0.05, 0.035, 0.022, 0.014, 0.009], L, seed)
    x += burst(L, 1500, 6000, 0.0018, seed + 1) * 1.2 * strength  # knuckle click
    x += modes([62], [0.8], [0.03], L, seed + 2)
    x *= np.clip(t_axis(secs(L)) / 0.0008, 0, 1)
    return x / np.abs(x).max() * strength


def knock_pair(t, gain, pan, ir, wet, seed, lowpass=None, gap=0.125):
    for k, (dt, s) in enumerate(((0.0, 1.0), (gap, 0.85))):
        x = rap(seed + k * 3, s)
        if lowpass:
            x = lp(x, lowpass)
        place(spots, with_space(x, ir, wet), t + dt, gain, pan=pan, fin=0.0005)


knock_pair(3.85, 0.42, 0.05, IR_HALL, 0.22, 600)
knock_pair(4.15, 0.45, 0.05, IR_HALL, 0.22, 610)


# =============================================================== DOOR UNLATCH + CREAK
def latch(seed, strength=1.0):
    L = 0.12
    x = modes([1850, 3120, 4410, 6230], [1, 0.7, 0.5, 0.3], [0.03, 0.02, 0.014, 0.01], L, seed, 0.05)
    x += burst(L, 2000, 8000, 0.0015, seed + 1) * 1.5
    x += modes([310, 520], [0.6, 0.4], [0.02, 0.015], L, seed + 2) * strength
    x *= np.clip(t_axis(secs(L)) / 0.0005, 0, 1)
    return x * strength


def door_open(t0, seed, gain=1.0, dur=0.6):
    place(spots, with_space(latch(seed, 0.6), IR_PORCH, 0.25), t0, 0.08 * gain, pan=0.08, fin=0.0005)
    place(spots, with_space(latch(seed + 5, 1.0), IR_PORCH, 0.25), t0 + 0.045, 0.11 * gain, pan=0.08, fin=0.0005)
    c = creak(dur, seed + 10, [70, 120, 185, 150, 110, 90])
    place(spots, with_space(c, IR_ROOM, 0.3), t0 + 0.1, 0.12 * gain, pan=0.1, fin=0.02, fout=0.06)
    n = secs(dur + 0.1)
    air = lp(brown(n, seed + 20), 400) * env_points(n, [(0, 0), (dur * 0.5, 1), (dur + 0.1, 0)])
    place(spots, air, t0 + 0.12, 0.03 * gain, fin=0.05, fout=0.05)


door_open(4.65, 700, 1.0, dur=0.55)


# =============================================================== PLATE CLINKS
def clink(seed, strength=1.0):
    L = 0.6
    x = modes([2650, 4120, 5360, 7610, 9150], [1, 0.8, 0.55, 0.35, 0.2],
              [0.35, 0.22, 0.15, 0.08, 0.05], L, seed, 0.03)
    x += modes([1180], [0.25], [0.08], L, seed + 1)
    x += burst(L, 3000, 12000, 0.0012, seed + 2) * 0.8
    x *= np.clip(t_axis(secs(L)) / 0.0005, 0, 1)
    return x * strength


for t0, sd in ((9.6, 800), (11.35, 820)):
    place(spots, with_space(clink(sd, 1.0), IR_ROOM, 0.25), t0, 0.07, pan=0.12, fin=0.0005, fout=0.1)
    place(spots, with_space(clink(sd + 5, 0.5), IR_ROOM, 0.25), t0 + 0.085, 0.07, pan=0.12, fin=0.0005, fout=0.1)


# =============================================================== PIZZA SHOP (16.67-19.67)
def shop_bed(dur, seed):
    n = secs(dur)
    t = t_axis(n)
    roar = bp(brown(n, seed), 70, 450) * 0.05 * (1 + 0.15 * smooth_random(n, 3, seed + 1))
    fan = bp(pink(n, seed + 2), 300, 2200) * 0.012
    hum = (np.sin(2 * np.pi * 100 * t) * 0.012 + np.sin(2 * np.pi * 200 * t) * 0.004 +
           np.sin(2 * np.pi * 300 * t) * 0.002)
    # fridge compressor buzz: soft pulse wave at 60 Hz
    saw = 2 * ((t * 60) % 1) - 1
    buzz = lp(np.tanh(3 * np.sin(2 * np.pi * 60 * t)) + 0.2 * saw, 700) * 0.01
    buzz *= 1 + 0.2 * np.sin(2 * np.pi * 0.31 * t)
    left = roar + fan + hum * 0.8 + buzz * 0.4
    right = roar * 0.8 + fan + hum * 0.6 + buzz * 1.2
    return stereo_widen(left, seed, 0.4) * 0.5 + stereo_widen(right, seed + 7, 0.4)[:, ::-1] * 0.5


sb = shop_bed(1.85, 900)
place(beds, sb * env_points(len(sb), [(0, 0), (0.12, 1), (1.62, 1), (1.76, 0), (1.85, 0)])[:, None],
      16.67, 1.0, fin=0.01, fout=0.01)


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


for k, tt in enumerate((16.8, 17.8, 18.8)):
    loud = tt > 18.4
    x = with_space(tick(950 + k), IR_EMPTY if loud else IR_SHOP, 0.45 if loud else 0.25)
    place(spots, x, tt, 0.42 if loud else 0.19, pan=0.25, fin=0.0003, fout=0.2)


# =============================================================== GRAY DAY WIND + DRIZZLE
def wind_bed(dur, seed):
    n = secs(dur)
    gust = 0.55 + 0.45 * smooth_random(n, 0.35, seed)
    gust2 = 0.5 + 0.5 * smooth_random(n, 0.6, seed + 1)
    out = np.zeros((n, 2))
    for ch in range(2):
        base = pink(n, seed + 10 + ch)
        b1 = bp(base, 120, 380) * 1.0
        b2 = bp(base, 300, 800) * 0.6 * gust
        b3 = bp(base, 700, 1700) * 0.35 * gust ** 2
        b4 = resonator_tv(base, 520 + 160 * gust2, 18) * 0.15 * gust ** 3  # faint whistle
        out[:, ch] = (b1 * (0.6 + 0.4 * gust) + b2 + b3 + b4) * 0.04
    # drizzle: sparse fine drops + soft hiss
    r = rng(seed + 50)
    hiss = np.stack([hp(white(n, seed + 51), 2500), hp(white(n, seed + 52), 2500)], axis=1)
    out += lp(hiss, 9000) * 0.004
    for k in range(int(dur * 45)):
        t0 = r.uniform(0, dur - 0.02)
        L = secs(0.01)
        tt = t_axis(L)
        d = np.sin(2 * np.pi * r.uniform(2500, 7000) * tt) * np.exp(-tt / 0.0018) * 0.02 * r.lognormal(0, 0.5)
        p = r.uniform(-0.9, 0.9)
        i = secs(t0)
        out[i:i + L, 0] += d * np.cos((p + 1) * np.pi / 4) * 1.4
        out[i:i + L, 1] += d * np.sin((p + 1) * np.pi / 4) * 1.4
    return out


wb = wind_bed(5.45, 1000)
place(beds, wb * env_points(len(wb), [(0, 0), (0.12, 1), (4.95, 1), (5.4, 0), (5.45, 0)])[:, None],
      19.67, 1.0, fin=0.02, fout=0.02)
wb = wind_bed(3.25, 1100)
place(beds, wb * env_points(len(wb), [(0, 0), (0.2, 0.9), (2.7, 0.9), (3.2, 0), (3.25, 0)])[:, None],
      33.67, 1.0, fin=0.02, fout=0.02)


# =============================================================== RUNNING FOOTSTEPS (pavement)
def pave_step(seed, g=1.0):
    L = 0.18
    x = burst(L, 1000, 5000, 0.0025, seed) * 1.0
    x += modes([75, 120, 190], [1, 0.6, 0.3], [0.035, 0.025, 0.015], L, seed + 1)
    x += burst(L, 2000, 6500, 0.015, seed + 2) * 0.25  # grit scuff
    x += burst(L, 1500, 6000, 0.03, seed + 3) * 0.12  # wet splash
    x *= np.clip(t_axis(secs(L)) / 0.001, 0, 1)
    return x * g


for k, (tt, p, g) in enumerate(((19.82, -0.4, 0.6), (20.03, -0.3, 0.72), (20.24, -0.2, 0.85),
                                  (20.44, -0.1, 0.95), (20.6, -0.05, 0.7))):
    place(spots, with_space(pave_step(1200 + k * 5, g), IR_PORCH, 0.2), tt, 0.2, pan=p, fin=0.0005)


# =============================================================== PAPER
def paper(dur, seed, rate=350, swish=0.3, shape=None):
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    env = env_points(n, shape) if shape else env_points(n, [(0, 0), (dur * 0.2, 1), (dur * 0.6, 0.8), (dur, 0)])
    out = np.zeros(n)
    count = int(dur * rate)
    for k in range(count):
        t0 = r.uniform(0, dur - 0.004)
        L = secs(r.uniform(0.0004, 0.003))
        i = secs(t0)
        c = r.standard_normal(L) * np.hanning(L) * r.lognormal(0, 0.7)
        out[i:i + L] += c * env[i]
    out = bp(out, 1400, 10000) * 0.5
    out += bp(white(n, seed + 1), 600, 4000) * swish * 0.25 * env
    return out


place(spots, with_space(paper(0.45, 1300, 300, 0.4, [(0, 0), (0.015, 1), (0.25, 0.7), (0.45, 0)]), IR_PORCH, 0.15), 21.58, 0.04, pan=-0.05, fin=0.01, fout=0.05)
place(spots, with_space(paper(0.25, 1310, 450, 0.5, [(0, 0), (0.03, 1), (0.12, 0.7), (0.25, 0)]), IR_PORCH, 0.15),
      22.82, 0.055, pan=0.03, fin=0.005, fout=0.04)
place(spots, with_space(paper(0.3, 1320, 450, 0.6, [(0, 0), (0.04, 1), (0.15, 0.6), (0.3, 0)]), IR_PORCH, 0.15),
      23.1, 0.045, pan=0.03, fin=0.005, fout=0.04)
fl = lp(brown(secs(0.12), 1330), 900) * env_points(secs(0.12), [(0, 0), (0.03, 1), (0.12, 0)])
place(spots, fl, 23.3, 0.06, fin=0.005, fout=0.03)


# =============================================================== FLASHBACK WHOOSH + SHIMMER (25.0)
def whoosh(pre=0.6, post=0.7, seed=1400):
    n = secs(pre + post)
    t = t_axis(n)
    base = pink(n, seed)
    # reverse swell into 25.0 then quick fall-off
    rise = np.clip(t / pre, 0, 1) ** 3
    fall = np.exp(-np.clip(t - pre, 0, None) / 0.18)
    env = np.where(t < pre, rise, fall)
    lowb = bp(base, 150, 900)
    midb = bp(base, 700, 3000)
    hib = bp(base, 2500, 10000)
    mix = np.clip(t / pre, 0, 1)
    x = lowb * (1 - mix) * 0.6 + midb * 0.5 + hib * mix * 0.6
    return stereo_widen(x * env, seed, 0.9)


def shimmer(seed=1450, dur=2.0):
    n = secs(dur)
    t = t_axis(n)
    out = np.zeros(n)
    for k, (f, dt) in enumerate(((1396.9, 0.0), (1760.0, 0.07), (2093.0, 0.14), (2793.8, 0.22), (3520.0, 0.3))):
        tt = np.clip(t - dt, 0, None)
        e = np.clip(tt / 0.02, 0, 1) * np.exp(-tt / 0.6) * (t >= dt)
        trem = 1 + 0.15 * np.sin(2 * np.pi * (5.5 + k * 0.4) * t)
        out += (np.sin(2 * np.pi * f * t) + 0.12 * np.sin(2 * np.pi * f * 2.76 * t)) * e * trem / (1 + 0.3 * k)
    return out


wh = whoosh()
place(spots, wh, 25.0 - 0.6, 0.11, fin=0.02, fout=0.1)
sh = with_space(shimmer(), IR_HALL, 0.7)
place(spots, sh[:secs(2.3)], 24.99, 0.04, fin=0.005, fout=0.4)


# =============================================================== EMPTY ROOM (26.67-33.67)
def fridge(dur, seed):
    n = secs(dur)
    t = t_axis(n)
    b = lp(np.tanh(2.5 * np.sin(2 * np.pi * 60 * t)), 350) * 0.012
    b += np.sin(2 * np.pi * 120 * t) * 0.004
    b *= 1 + 0.15 * smooth_random(n, 0.5, seed)
    return b


er = room_tone(7.1, 1500, warm=False)
fz = fridge(7.1, 1501)
er = er + np.stack([fz * 0.7, fz * 1.0], axis=1)
place(beds, er * env_points(len(er), [(0, 0), (0.25, 1), (3.3, 1), (3.6, 0.75), (6.75, 0.75), (7.0, 0), (7.1, 0)])[:, None],
      26.67, 1.0, fin=0.02, fout=0.02)
for k, tt in enumerate((26.8, 27.8, 28.8, 29.8)):
    place(spots, with_space(tick(1550 + k, 1.0), IR_EMPTY, 0.4), tt, 0.08, pan=-0.3, fin=0.0003, fout=0.2)


# =============================================================== ROTARY PHONE (30.1-32.6)
def plastic_clunk(seed, g=1.0):
    L = 0.15
    x = modes([480, 830, 1240, 1900], [1, 0.7, 0.45, 0.25], [0.03, 0.02, 0.014, 0.01], L, seed, 0.04)
    x += burst(L, 800, 5000, 0.002, seed + 1)
    x *= np.clip(t_axis(secs(L)) / 0.0005, 0, 1)
    return x * g


def dial_click(seed, g=1.0):
    L = 0.04
    x = modes([2900, 4300, 5800], [1, 0.6, 0.3], [0.006, 0.004, 0.003], L, seed, 0.05)
    x += burst(L, 1500, 8000, 0.0008, seed + 1) * 1.2
    x += resonator(burst(L, 300, 2000, 0.002, seed + 2), 700, 4) * 0.8
    x *= np.clip(t_axis(secs(L)) / 0.0003, 0, 1)
    return x * g


def dial_digit(t_wind, wind_dur, clicks, seed):
    # winding: finger pulls the dial -> fine ratchet + friction
    n = secs(wind_dur)
    fr = bp(white(n, seed), 1500, 4500) * 0.04 * env_points(n, [(0, 0), (0.05, 1), (wind_dur - 0.05, 1), (wind_dur, 0)])
    place(spots, fr, t_wind, 0.35, pan=0.12, fin=0.01, fout=0.02)
    r = rng(seed)
    k = 0
    tt = t_wind + 0.03
    while tt < t_wind + wind_dur - 0.02:
        place(spots, dial_click(seed + 10 + k, 0.25 * r.uniform(0.7, 1.0)), tt, 0.17, pan=0.12, fin=0.0003)
        tt += r.uniform(0.035, 0.05)
        k += 1
    # return: governor whir + loop-disconnect pulses at 10 pps
    t_ret = t_wind + wind_dur + 0.04
    ret_dur = clicks * 0.1 + 0.06
    n = secs(ret_dur)
    tw = t_axis(n)
    gov = (2 * ((tw * 155) % 1) - 1)
    whir = bp(gov, 400, 2800) * 0.05 + bp(white(n, seed + 3), 800, 3000) * 0.02
    whir *= 1 + 0.2 * np.sin(2 * np.pi * 10 * tw)
    place(spots, whir, t_ret, 0.3, pan=0.12, fin=0.02, fout=0.02)
    for c in range(clicks):
        place(spots, dial_click(seed + 50 + c, 1.0), t_ret + 0.03 + c * 0.1, 0.08, pan=0.12, fin=0.0003)
    place(spots, plastic_clunk(seed + 80, 0.6), t_ret + ret_dur, 0.07, pan=0.12, fin=0.0005)


place(spots, with_space(plastic_clunk(1600, 1.0), IR_ROOM, 0.3), 30.12, 0.12, pan=0.12, fin=0.0005)
bell = modes([2210, 2215, 4420], [1, 0.8, 0.2], [0.35, 0.3, 0.1], 0.9, 1601)
place(spots, with_space(bell, IR_ROOM, 0.3), 30.13, 0.006, pan=0.12, fin=0.002, fout=0.2)
dial_digit(30.4, 0.38, 7, 1700)
dial_digit(31.68, 0.3, 5, 1800)


# =============================================================== DISTANT SOFT KNOCK (33.3)
knock_pair(33.3, 0.17, -0.25, IR_HALL, 0.32, 1900, lowpass=1900, gap=0.14)


# =============================================================== NIGHT CRICKETS + CALM STREET (38.83-42.5)
def crickets(dur, seed):
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c, (f, period, pan, g, far) in enumerate(((4300, 0.62, -0.6, 1.0, False), (4700, 0.81, 0.55, 0.8, False),
                                                    (3950, 0.53, 0.2, 0.5, True), (5100, 0.95, -0.2, 0.4, True))):
        sig = np.zeros(n)
        tc = r.uniform(0, period)
        while tc < dur - 0.1:
            for p in range(3):
                t0 = tc + p * 0.024
                L = secs(0.014)
                i = secs(t0)
                tt = t_axis(L)
                sig[i:i + L] += np.sin(2 * np.pi * f * (t0 + tt)) * np.hanning(L)
            tc += period * r.uniform(0.93, 1.07)
        if far:
            sig = lp(sig, 4500) * 0.7
        th = (pan + 1) * np.pi / 4
        out[:, 0] += sig * g * np.cos(th) * 0.03
        out[:, 1] += sig * g * np.sin(th) * 0.03
    traffic = lp(brown(n, seed + 5), 220) * 0.025 * (1 + 0.3 * smooth_random(n, 0.2, seed + 6))
    leaves = bp(pink(n, seed + 7), 1200, 5000) * 0.004 * (0.6 + 0.4 * smooth_random(n, 0.3, seed + 8))
    out += stereo_widen(traffic + leaves, seed + 9, 0.7)
    return out


cr = crickets(3.67, 2000)
place(beds, cr * env_points(len(cr), [(0, 0), (0.3, 1), (2.6, 1), (3.62, 0), (3.67, 0)])[:, None],
      38.83, 1.0, fin=0.02, fout=0.02)
knock_pair(39.3, 0.38, 0.2, IR_HALL, 0.2, 2100)
door_open(39.9, 2200, 0.9, dur=0.65)
rt = room_tone(2.5, 2300)
place(beds, rt * env_points(len(rt), [(0, 0), (0.6, 0.5), (1.4, 0.5), (2.5, 0)])[:, None], 40.0, 1.0)


# =============================================================== OUTPUT
for t, pk in sorted(EVENTS):
    if pk > -40:
        print(f"event {t:6.2f}s peak {pk:6.1f} dB")
for name, x in (("sfx_beds", beds), ("sfx_spots", spots), ("sfx", beds + spots)):
    x = x - np.mean(x, axis=0)
    x[:secs(0.003)] *= np.linspace(0, 1, secs(0.003))[:, None]
    x[-secs(0.05):] *= np.linspace(1, 0, secs(0.05))[:, None]
    write(f"{STEMS}/{name}.wav", x)
    print(name, "peak", np.abs(x).max(), "rms", np.sqrt(np.mean(x ** 2)))
