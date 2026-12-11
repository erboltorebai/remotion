"""Original synthesized score for "Hello, Petey".

Eight cues, played to the picture (EVENTS in video/src/petey/timing.ts):
  A  0.00-17.2   gospel-revival shuffle in F (Hammond organ + Leslie, boogie bass, hand claps, tambourine, kick),
                 choir "aah" on "God" (f282), stop-time on "and the crowd", the big hit on "wild" (f484),
                 then the organ motor dies ("But...").
  B 17.2-27.40   sneaky detective cue in D minor (pizzicato strings, muted bass, ticking hat, finger snaps),
                 a hit on the 1986 stamp (f668); radio-static textures over the scanner (f700-768); a chromatic
                 crescendo that STOPS DEAD at notGod (f822). True silence until 28.45 s.
  C 28.45-37.8   tense low heartbeat pulse + dark drone under the backstage reveal; the pulse drops out for
                 "Hello, Petey. Can you hear me?" and comes back for "you're in trouble" (low hit).
  D 37.8-46.0    bouncy exposé funk in G (bass, clav, synth brass, drums): stabs on the TV pops (f1206/1220/1236),
                 the accusation (f1262), a stop-time stab on "real" (f1364).
  E 47.75-49.1   sad trombone "wah wah wah waaah" on "bankrupt" (f1433, on the light clunks), then silence.
  F 49.97-53.5   cheesy 80s infomercial jingle in F (synth-brass "ta-daa", DX bells, glockenspiel, gated snare)
                 with a "ba-DAA" button after "water."
  G 53.0-63.45   warm, sly resolve in F (Rhodes, upright bass, brushes, vibes), sly chromatic turn under the
                 whisper, an organ "amen" (Bbm6 -> F6/9) on the end card.
Every instrument is synthesized here (additive / subtractive / FM). Beat grids are chosen so the events land on beats.
Writes stems/music.wav (48 kHz stereo float), stems/music_<group>.wav and stems/music_events.txt.
"""
import numpy as np

from common import (
    EVENTS, N, SR, STEMS, bell, bp, choir, convolve_stereo, fr, hp, lp, make_ir, mtof, new_track, pan_gains,
    peak_eq, pink, resonator, rng, secs, shelf_low, smooth_random, t_axis, undb, white, write, WORDS,
)

R = rng(1986)
LOG = []
GROUPS = ("organ", "bass", "keys", "drums", "brass", "choir", "fx")
TR = {g: new_track() for g in GROUPS}
ORGAN = np.zeros(N)  # mono organ bus -> Leslie
STOPS = []  # (start, end): hard silence windows (gate after reverb)


def word(w, after=0.0):
    """Start time (s) of the first word `w` after time `after`."""
    return next(s for x, s, e in WORDS if x.strip(".,?!").lower() == w.lower() and s >= after)


def put(group, t, x, pan=0.0, label=None):
    """Mix a mono or stereo signal into a group track at time t (s)."""
    i0 = secs(t)
    if i0 >= N:
        return
    if i0 < 0:
        x = x[-i0:]
        i0 = 0
    k = min(len(x), N - i0)
    if x.ndim == 1:
        gl, gr = pan_gains(pan)
        TR[group][i0:i0 + k, 0] += x[:k] * gl
        TR[group][i0:i0 + k, 1] += x[:k] * gr
    else:
        TR[group][i0:i0 + k] += x[:k]
    if label:
        LOG.append((t, group, label))


def grid(origin, beat, swing=0.5):
    """Beat position b (x.5 = off-beat, swung) -> seconds."""
    def f(b):
        k = np.floor(b)
        q = b - k
        q2 = q / 0.5 * swing if q < 0.5 else swing + (q - 0.5) / 0.5 * (1 - swing)
        return origin + (k + q2) * beat
    return f


def env_ar(n, att, rel_start, rel):
    t = t_axis(n)
    return np.clip(t / max(att, 1e-4), 0, 1) * np.clip((rel_start + rel - t) / rel, 0, 1)


# ================================================================== SYNTHS
def organ_note(m, vel, dur, seed, perc=0.0, reg=None):
    """Tonewheel organ: drawbar sines (16', 5 1/3', 8', 4', 2 2/3', 2', 1'), percussion, key click."""
    r = rng(seed)
    f0 = mtof(m)
    n = secs(dur + 0.06)
    t = t_axis(n)
    reg = reg or {0.5: 0.75, 1: 1.0, 1.5: 0.55, 2: 0.55, 3: 0.22, 4: 0.28, 8: 0.07}
    x = np.zeros(n)
    for k, a in reg.items():
        if f0 * k < 12000:
            x += a * np.sin(2 * np.pi * f0 * k * t + r.uniform(0, 6))
    if perc:
        x += perc * np.sin(2 * np.pi * f0 * 3 * t) * np.exp(-t / 0.22)
    x += bp(r.standard_normal(n), 1500, 7000) * np.exp(-t / 0.003) * 0.25
    return x * env_ar(n, 0.006, dur, 0.05) * vel


def leslie(x, speed):
    """Rotary speaker: horn (>800 Hz) and drum rotors with AM + doppler, stereo mics, slight drive."""
    lo = lp(x, 800, 2)
    hi = x - lo
    out = np.zeros((len(x), 2))
    idx = np.arange(len(x), dtype=np.float64)
    for part, sp, am, dop in ((hi, speed, 0.32, 0.00028), (lo, speed * 0.86, 0.14, 0.00012)):
        ph = 2 * np.pi * np.cumsum(sp) / SR
        for ch, off in ((0, 0.0), (1, np.pi * 0.6)):
            d = dop * SR * (1 + np.sin(ph + off))
            y = np.interp(idx - d, idx, part)
            out[:, ch] += y * (1 + am * np.sin(ph + off + 0.4))
    return np.tanh(out * 1.6) / 1.6


def bass_note(m, vel, dur, seed, tau0=None, bright=1.0, thump=0.5):
    """Bass guitar / upright pizzicato: plucked-string partials, pitch settle, finger thump, damping."""
    r = rng(seed)
    f0 = mtof(m)
    n = secs(dur + 0.2)
    t = t_axis(n)
    tau0 = tau0 or 1.3 * (1 - 0.35 * np.clip((m - 28) / 24, 0, 1))
    ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.007 * np.exp(-t / 0.03))) / SR
    out = np.zeros(n)
    pos = 0.2 + r.uniform(-0.02, 0.02)
    for k in range(1, 26):
        fk = k * f0
        if fk > 4500:
            break
        a = abs(np.sin(np.pi * k * pos)) / k ** 0.85 * np.exp(-fk / ((600 + 1400 * vel) * bright))
        out += a * np.sin(k * ph + r.uniform(0, 6.28)) * np.exp(-t / (tau0 / (1 + 0.45 * (k - 1))))
    out *= np.clip(t / 0.003, 0, 1)
    out += (lp(r.standard_normal(n), 350) * np.exp(-t / 0.01) * 0.5) * thump * vel
    rel = t > dur
    out[rel] *= np.exp(-(t[rel] - dur) / 0.04)
    out = np.tanh(1.4 * out) / np.tanh(1.4)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * (0.2 + vel) ** 1.4


def pizz(m, vel, seed, players=3):
    """Pizzicato string section: a few detuned plucked strings with a wooden body resonance."""
    r = rng(seed)
    f0 = mtof(m)
    n = secs(0.9)
    t = t_axis(n)
    out = np.zeros(n)
    tau0 = 0.42 * (440 / f0) ** 0.35
    for p in range(players):
        fp = f0 * 2 ** (r.uniform(-7, 7) / 1200)
        d = secs(r.uniform(0, 0.014))
        pos = r.uniform(0.12, 0.2)
        x = np.zeros(n)
        for k in range(1, 16):
            if fp * k > 7000:
                break
            x += abs(np.sin(np.pi * k * pos)) / k * np.sin(2 * np.pi * fp * k * t + r.uniform(0, 6)) \
                * np.exp(-t / (tau0 / (1 + 0.7 * (k - 1))))
        out[d:] += x[:n - d] * r.uniform(0.8, 1.0)
    out += resonator(out, 290, 3) * 0.6 + resonator(out, 470, 4) * 0.35
    out += bp(r.standard_normal(n), 800, 4000) * np.exp(-t / 0.004) * 0.25
    out *= np.clip(t / 0.0015, 0, 1)
    out[-secs(0.02):] *= np.linspace(1, 0, secs(0.02))
    return out * vel


def ep_note(m, vel, dur, seed, bell_amt=0.12):
    """FM electric piano (tine): 1:1 FM with decaying index, a tine ping, soft drive."""
    r = rng(seed)
    f0 = mtof(m)
    tau = float(np.clip(2.2 * 2 ** (-(m - 60) / 18), 0.5, 3.0))
    n = secs(dur + 0.25)
    t = t_axis(n)
    idx = (0.5 + 1.8 * vel) * np.exp(-t / 0.22) + 0.25
    y = np.sin(2 * np.pi * f0 * t + idx * np.sin(2 * np.pi * f0 * t + r.uniform(0, 6))) * np.exp(-t / tau)
    y += bell_amt * (0.4 + vel) * np.sin(2 * np.pi * f0 * 7.07 * t) * np.exp(-t / 0.03)
    y *= np.clip(t / 0.002, 0, 1)
    rel = t > dur
    y[rel] *= np.exp(-(t[rel] - dur) / 0.08)
    y = np.tanh(1.3 * y)
    y[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return y * vel ** 1.2


def vib_note(m, vel, dur, seed, t0):
    """Vibraphone: bar modes (1, 3.98, 9.2), motor tremolo."""
    r = rng(seed)
    f0 = mtof(m)
    T1 = float(np.clip(3.2 * 2 ** (-(m - 60) / 24), 1.0, 5.0))
    n = secs(min(dur + 0.6, T1 * 1.5))
    t = t_axis(n)
    motor = 1 + 0.28 * np.sin(2 * np.pi * 5.2 * (t0 + t))
    out = np.sin(2 * np.pi * f0 * t) * np.exp(-t / T1) * motor
    out += (0.22 * vel + 0.05) * np.sin(2 * np.pi * f0 * 3.98 * t + r.uniform(0, 6)) * np.exp(-t / 0.35)
    out += 0.05 * vel * np.sin(2 * np.pi * f0 * 9.2 * t) * np.exp(-t / 0.07)
    out *= np.clip(t / 0.0015, 0, 1)
    rel = t > dur
    out[rel] *= np.exp(-(t[rel] - dur) / 0.12)
    out[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return out * vel ** 1.3


def glock(m, vel, seed, dur=1.1):
    return bell(mtof(m), seed, dur, ratios=(1.0, 2.76, 5.4, 8.9), amps=(1.0, 0.3, 0.12, 0.05),
                taus=(0.7, 0.2, 0.08, 0.04)) * vel


def dx_bell(m, vel, seed, dur=1.2):
    """80s FM 'bell piano': 1:3.5 FM, bright attack."""
    r = rng(seed)
    f0 = mtof(m)
    n = secs(dur)
    t = t_axis(n)
    idx = 2.2 * np.exp(-t / 0.15) + 0.3
    y = np.sin(2 * np.pi * f0 * t + idx * np.sin(2 * np.pi * f0 * 3.5 * t + r.uniform(0, 6))) * np.exp(-t / 0.6)
    y += 0.5 * np.sin(2 * np.pi * f0 * t) * np.exp(-t / 1.0)
    return y * np.clip(t / 0.001, 0, 1) * vel


def clav(notes, vel, dur, seed):
    """Clavinet chop: bright pulse-ish string through a wah-ish band, fast damp."""
    r = rng(seed)
    n = secs(dur + 0.05)
    t = t_axis(n)
    out = np.zeros(n)
    for m in notes:
        f0 = mtof(m)
        for k in range(1, 30):
            if f0 * k > 7000:
                break
            a = abs(np.sin(np.pi * k * 0.1)) / k ** 0.7
            out += a * np.sin(2 * np.pi * f0 * k * t + r.uniform(0, 6)) * np.exp(-t / (0.5 / (1 + 0.15 * k)))
    out = resonator(out, 1400, 1.2) * 0.8 + out * 0.3
    out *= env_ar(n, 0.001, dur, 0.03) / len(notes)
    return np.tanh(out * 1.2) * vel


def brass(notes, vel, dur, seed, fall=0.0, bright=1.0, att=0.015):
    """Synth brass (two detuned saws per note, additive with a filter-envelope tilt), optional fall-off."""
    r = rng(seed)
    n = secs(dur + 0.12)
    t = t_axis(n)
    fenv = np.clip(t / 0.03, 0, 1) * (0.55 + 0.45 * np.exp(-np.maximum(t - 0.03, 0) / 0.18))
    fc = (350 + 3300 * fenv * vel) * bright
    bend = 2 ** (-fall / 12 * np.clip((t - dur * 0.55) / (dur * 0.5), 0, 1) ** 1.5) if fall else 1.0
    out = np.zeros(n)
    for m in notes:
        for det in (-6, 6):
            f = mtof(m) * 2 ** (det / 1200) * bend
            ph = 2 * np.pi * np.cumsum(f * np.ones(n)) / SR + r.uniform(0, 6)
            f_ = mtof(m)
            for k in range(1, 40):
                if f_ * k > 9000:
                    break
                out += np.sin(k * ph) / k * np.exp(-k * f_ / fc)
    out *= env_ar(n, att, dur, 0.1) / (2 * len(notes))
    return np.tanh(out * 1.3) * vel


def trombone(m, vel, dur, seed, wobble=False, fall=0.0):
    """Muted (plunger) trombone 'wah': harmonic stack through a formant that opens and closes."""
    r = rng(seed)
    n = secs(dur + 0.12)
    t = t_axis(n)
    f = mtof(m) * (1 - 0.03 * np.exp(-t / 0.03))
    if wobble:
        f = f * 2 ** ((0.45 * np.sin(2 * np.pi * 6.0 * t) * np.clip((t - 0.12) / 0.15, 0, 1)) / 12)
    if fall:
        f = f * 2 ** (-fall / 12 * np.clip((t - dur * 0.45) / (dur * 0.6), 0, 1) ** 2)
    ph = 2 * np.pi * np.cumsum(f) / SR + r.uniform(0, 6)
    if wobble:
        fc = 380 + 900 * (0.5 + 0.5 * np.sin(2 * np.pi * 3.0 * t - np.pi / 2)) * np.clip(t / 0.1, 0, 1)
    else:
        fc = 330 + 1000 * np.sin(np.pi * np.clip(t / (dur * 0.95), 0, 1)) ** 1.2
    out = np.zeros(n)
    f0 = mtof(m)
    for k in range(1, 40):
        fk = k * f0
        if fk > 6000:
            break
        w = 1 / k ** 0.5 * np.exp(-((k * f - fc) / (0.55 * fc)) ** 2) + 0.06 / k
        out += w * np.sin(k * ph)
    out += bp(r.standard_normal(n), 300, 2500) * 0.02
    env = np.clip(t / 0.035, 0, 1) * np.clip((dur + 0.08 - t) / 0.1, 0, 1)
    return np.tanh(1.8 * out * env) * vel


RIDE_F = np.sort(rng(77).uniform(2900, 9800, 14))
RIDE_A = rng(78).uniform(0.3, 1.0, 14)


def drum_hit(kind, vel, seed):
    r = rng(seed)
    if kind == "kick":
        n = secs(0.45)
        t = t_axis(n)
        f = 48 + 70 * np.exp(-t / 0.025)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
        x += bp(r.standard_normal(n), 1500, 5000) * np.exp(-t / 0.004) * 0.25
        x = np.tanh(1.6 * x)
        return x * np.clip(t / 0.001, 0, 1) * vel
    if kind in ("snare", "gsnare"):
        L = 0.5
        n = secs(L)
        t = t_axis(n)
        body = np.sin(2 * np.pi * np.cumsum(195 + 40 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.06) * 0.8
        wires = bp(r.standard_normal(n), 1800, 9000) * np.exp(-t / 0.11) * 0.75
        x = body + wires + bp(r.standard_normal(n), 400, 3000) * np.exp(-t / 0.02) * 0.5
        if kind == "gsnare":  # 80s gated reverb: a flat noise plateau, then cut
            x += bp(r.standard_normal(n), 500, 7000) * 0.35 * np.clip((0.26 - t) / 0.02, 0, 1) * np.clip(t / 0.01, 0, 1)
        return x * np.clip(t / 0.0007, 0, 1) * vel
    if kind == "clap":  # several hands, a few ms apart, plus a short room
        n = secs(0.35)
        t = t_axis(n)
        x = np.zeros(n)
        for j in range(5):
            d = secs(r.uniform(0, 0.022)) if j else 0
            b = bp(r.standard_normal(n), r.uniform(900, 1300), r.uniform(2600, 4200)) * np.exp(-t / 0.007)
            x[d:] += b[:n - d] * r.uniform(0.6, 1.0)
        x += bp(r.standard_normal(n), 800, 4500) * np.exp(-t / 0.07) * 0.25
        return x * vel
    if kind in ("tamb", "tambs"):  # tambourine hit (jingles) / soft shake
        n = secs(0.35)
        t = t_axis(n)
        jf = r.uniform(5000, 11000, 8)
        x = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) for f in jf) / 4
        x = x * np.exp(-t / (0.06 if kind == "tamb" else 0.035))
        x += hp(r.standard_normal(n), 6000) * np.exp(-t / (0.03 if kind == "tamb" else 0.02)) * 0.8
        if kind == "tambs":
            x *= np.clip(t / 0.012, 0, 1)
        else:
            x += bp(r.standard_normal(n), 400, 1500) * np.exp(-t / 0.01) * 0.3
        return x * vel
    if kind == "hat":  # tight closed hat tick
        n = secs(0.09)
        t = t_axis(n)
        x = hp(r.standard_normal(n), 7000) * np.exp(-t / 0.014) + bp(r.standard_normal(n), 3000, 7000) * np.exp(-t / 0.004) * 0.4
        return x * np.clip(t / 0.0004, 0, 1) * vel
    if kind == "ohat":
        n = secs(0.45)
        t = t_axis(n)
        x = hp(r.standard_normal(n), 6000) * np.exp(-t / 0.15)
        return x * np.clip(t / 0.0007, 0, 1) * vel
    if kind == "ride":
        n = secs(0.9)
        t = t_axis(n)
        x = np.zeros(n)
        for f, a in zip(RIDE_F, RIDE_A):
            x += a * np.sin(2 * np.pi * f * r.uniform(0.995, 1.005) * t + r.uniform(0, 6)) * np.exp(-t / (0.5 * 3000 / f + 0.1))
        x = x / 6 + hp(r.standard_normal(n), 5000) * np.exp(-t / 0.012) * 0.5
        return x * np.clip(t / 0.0007, 0, 1) * vel
    if kind == "brush":  # brush slap on the snare
        n = secs(0.3)
        t = t_axis(n)
        x = bp(r.standard_normal(n), 500, 8000) * (np.exp(-t / 0.035) * 0.9 + np.exp(-t / 0.12) * 0.2)
        x += np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.04) * 0.3
        return x * np.clip(t / 0.005, 0, 1) * vel
    if kind == "snap":  # finger snap
        n = secs(0.12)
        t = t_axis(n)
        x = bp(r.standard_normal(n), 1800, 5500) * np.exp(-t / 0.006) + np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.01) * 0.3
        return x * np.clip(t / 0.0003, 0, 1) * vel
    if kind == "crash":
        n = secs(2.2)
        t = t_axis(n)
        cf = np.sort(r.uniform(3000, 11000, 24))
        x = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(0.6, 1.4)) for f in cf) / 8
        x += hp(r.standard_normal(n), 3500) * (np.exp(-t / 0.05) * 0.8 + np.exp(-t / 0.9) * 0.35)
        return x * np.clip(t / 0.0007, 0, 1) * vel
    if kind == "tom":  # low tom / timpani-ish "dunk"
        n = secs(0.8)
        t = t_axis(n)
        f = 80 + 40 * np.exp(-t / 0.05)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.3) + lp(r.standard_normal(n), 1500) * np.exp(-t / 0.015) * 0.4
        return np.tanh(1.5 * x) * vel
    if kind == "timp":
        n = secs(1.8)
        t = t_axis(n)
        f = 73.4 * (1 + 0.05 * np.exp(-t / 0.06))
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.5 * np.sin(1.5 * ph) * np.exp(-t / 0.3) + 0.3 * np.sin(1.99 * ph) * np.exp(-t / 0.4)) * np.exp(-t / 0.7)
        x += lp(r.standard_normal(n), 900) * np.exp(-t / 0.02) * 0.5
        return np.tanh(1.3 * x) * vel
    raise ValueError(kind)


def drum(t, kind, v, pan=0.0):
    seed = int(t * 1000) * 7 + len(kind)
    put("drums", t + R.uniform(-0.003, 0.003), drum_hit(kind, float(v * R.uniform(0.9, 1.05)), seed), pan)


def heartbeat(vel, seed):
    """Low 'lub-dub' pulse; driven so it still reads on a phone speaker."""
    n = secs(0.75)
    t = t_axis(n)
    x = np.zeros(n)
    for d, a in ((0.0, 1.0), (0.2, 0.62)):
        i = secs(d)
        tt = t_axis(n - i)
        f = 52 + 28 * np.exp(-tt / 0.03)
        x[i:] += a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.13) * np.clip(tt / 0.004, 0, 1)
    x = np.tanh(2.2 * x)
    x += lp(rng(seed).standard_normal(n), 300) * np.exp(-t / 0.02) * 0.15
    return x * vel


def drone(notes, dur, seed, cutoff=650, att=1.2, rel=1.5):
    """Dark detuned-saw pad, slow swell."""
    r = rng(seed)
    n = secs(dur + rel)
    t = t_axis(n)
    out = np.zeros((n, 2))
    for m in notes:
        for v in range(3):
            f = mtof(m) * 2 ** (r.uniform(-10, 10) / 1200)
            ph = np.cumsum(f * (1 + 0.002 * smooth_random(n, 0.7, seed + v))) / SR + r.uniform(0, 1)
            gl, gr = pan_gains(r.uniform(-0.7, 0.7))
            s = 2 * (ph % 1) - 1
            out[:, 0] += s * gl
            out[:, 1] += s * gr
    out = lp(out, cutoff, 2)
    env = np.clip(t / att, 0, 1) ** 2 * np.clip((dur + rel - t) / rel, 0, 1)
    return out * env[:, None] / (len(notes) * 3)


def static_tex(dur, seed, tune=None):
    """Radio-scanner static: band-limited hiss with crackle, flutter and the odd heterodyne whistle."""
    r = rng(seed)
    n = secs(dur)
    t = t_axis(n)
    hiss = bp(white(n, seed), 500, 4500) * (0.6 + 0.4 * smooth_random(n, 9, seed + 1))
    cr = np.zeros(n)
    idx = r.integers(0, n, int(dur * 120))
    cr[idx] = r.lognormal(0, 0.8, len(idx))
    cr = bp(cr, 1000, 6000)
    wf = 1800 + 900 * smooth_random(n, 1.5, seed + 2) if tune is None else tune
    whistle = np.sin(2 * np.pi * np.cumsum(wf) / SR) * (0.5 + 0.5 * smooth_random(n, 2, seed + 3)) * 0.18
    return hiss * 0.5 + cr * 0.6 + whistle


# ================================================================== A. GOSPEL REVIVAL (0.0 - 17.2), F major shuffle
B1 = 202 / 14 / 30  # 0.48095 s: "God" (f282) and "wild" (f484) both on the beat
O1 = fr(EVENTS["godRay"]) - 20 * B1
gA = grid(O1, B1, 0.667)
VO = {"F": [57, 60, 65, 69], "Bb": [58, 62, 65, 70], "C7": [58, 60, 64, 67], "Dm7": [57, 60, 62, 65],
      "G7": [59, 62, 65, 67], "Bbmaj7": [57, 62, 65, 69], "C7sus": [58, 60, 65, 67], "Bbm6": [56, 61, 65, 67]}
ROOT = {"F": 41, "Bb": 34, "C7": 36, "Dm7": 38, "G7": 43, "Bbmaj7": 34, "C7sus": 36, "Bbm6": 34}
BOOG = {"F": [0, 4, 7, 9, 10, 9, 7, 4], "Bb": [0, 4, 7, 9, 10, 9, 7, 4], "C7": [0, 4, 7, 9, 10, 9, 7, 4],
        "Dm7": [0, 3, 7, 9, 10, 9, 7, 3], "G7": [0, 4, 7, 9, 10, 9, 7, 4], "Bbmaj7": [0, 4, 7, 9, 11, 9, 7, 4],
        "C7sus": [0, 5, 7, 9, 10, 9, 7, 5]}
CHA = [(0, "F", 4), (4, "Bb", 4), (8, "F", 4), (12, "C7", 4), (16, "Dm7", 2), (18, "G7", 2), (20, "Bbmaj7", 4),
       (24, "F", 2), (26, "Bb", 2), (28, "C7sus", 2), (30, "C7", 2)]

# intro: the organ swells in on a big F chord with a tambourine shake, the band falls in on beat 1
for k, m in enumerate([41, 53] + VO["F"] + [72, 77]):
    x = organ_note(m, 0.55, gA(4) - 0.0 - 0.05, 10 + k)
    x *= np.clip(t_axis(len(x)) / 0.35, 0, 1)
    ORGAN[:len(x)] += x
LOG.append((0.0, "organ", "intro swell F"))
for b0, ch, nb in CHA:
    # held organ chord (big wash under the voice) + upbeat stabs (shuffle) on the "and" of 2 and 4
    t0 = max(gA(b0), 0.0)
    if b0 >= 4:
        for k, m in enumerate(VO[ch]):
            x = organ_note(m, 0.34, gA(b0 + nb) - t0 - 0.03, 100 + b0 * 10 + k)
            ORGAN[secs(t0):secs(t0) + len(x)] += x[:N - secs(t0)]
    for b in range(b0, b0 + nb):
        if b % 2 == 1:
            for k, m in enumerate(VO[ch]):
                x = organ_note(m + 12, 0.42, 0.16, 200 + b * 10 + k, perc=0.5)
                i = secs(gA(b + 0.5))
                ORGAN[i:i + len(x)] += x
    # boogie bass on shuffled 8ths
    pat = BOOG[ch]
    for j in range(nb * 2):
        b = b0 + j / 2
        if b < 1:
            continue
        m = ROOT[ch] + pat[j % 8 if nb == 4 else j]
        put("bass", gA(b), bass_note(m, 0.78 if j % 2 == 0 else 0.6, B1 * (0.55 if j % 2 == 0 else 0.3), 300 + int(b * 2),
                                     tau0=1.0, bright=1.3, thump=0.3), 0.0)
    LOG.append((gA(b0), "chord", ch))
for b in range(1, 32):
    t = gA(b)
    if b % 2 == 0:
        drum(t, "kick", 0.75)
    else:
        drum(t, "clap", 0.85, -0.15)
        drum(t + 0.012, "clap", 0.6, 0.3)
        drum(t, "snare", 0.35)
    drum(t, "tamb" if b % 2 else "tambs", 0.5 if b % 2 else 0.32, 0.45)
    drum(gA(b + 0.5), "tambs", 0.3, 0.45)
    if b % 4 == 3:
        drum(gA(b + 0.5), "kick", 0.45)
drum(gA(1) - 0.01, "crash", 0.45, -0.3)
# the voice gap 5.74-6.4 (bar 3): an organ run up into "His name"
for k, m in enumerate([60, 62, 64, 65, 67, 69, 70, 72]):
    x = organ_note(m + 12, 0.38, 0.07, 400 + k, perc=0.6)
    i = secs(5.76 + k * 0.055)
    ORGAN[i:i + len(x)] += x
LOG.append((5.76, "organ", "run up into 'His name'"))
# "God" (f282 = beat 20): heavenly choir 'aah' on Bbmaj7 + crash + organ swell
tg = word("God") - fr(1)
put("choir", tg, choir([62, 65, 69, 74, 77], 2.2, 500, "a", attack=0.12, release=1.4, voices=4) * 0.9,
    label="choir AAH on 'God'")
drum(tg, "crash", 0.6, 0.3)
drum(tg, "kick", 0.9)
# bar 7 build: snare roll crescendo into the stop
for j in range(16):
    b = 28 + j / 4
    drum(gA(b), "snare", 0.12 + 0.35 * j / 15, 0.1)
# stop-time on "and the crowd" (beat 32), BIG hit on "wild" (beat 34)
tstop = gA(32)
for k, m in enumerate(VO["C7"] + [72]):
    x = organ_note(m, 0.55, 0.22, 600 + k, perc=0.6)
    ORGAN[secs(tstop):secs(tstop) + len(x)] += x
put("bass", tstop, bass_note(36, 0.9, 0.25, 610, bright=1.3), 0.0)
drum(tstop, "kick", 0.9)
drum(tstop, "clap", 0.9)
LOG.append((tstop, "stop", "stop-time stab ('and the crowd')"))
tw = word("wild") - fr(1)
for k, m in enumerate([41, 53] + VO["F"] + [72, 77]):
    x = organ_note(m, 0.6, gA(36) - tw, 620 + k, perc=0.7)
    ORGAN[secs(tw):secs(tw) + len(x)] += x
put("bass", tw, bass_note(29, 1.0, 0.6, 640, bright=1.2), 0.0)
drum(tw, "crash", 0.85, -0.2)
drum(tw, "crash", 0.6, 0.4)
drum(tw, "kick", 1.0)
put("choir", tw, choir([65, 69, 72, 77], 1.0, 650, "a", attack=0.05, release=0.9, voices=4) * 0.7, label="WILD hit")
for b in (34.5, 35, 35.5):
    drum(gA(b), "tamb", 0.6, 0.45)
    drum(gA(b), "clap", 0.7 if b % 1 == 0 else 0.4)
drum(gA(35), "kick", 0.7)
put("bass", gA(35), bass_note(41, 0.8, 0.3, 641, bright=1.3), 0.0)
# "But..." : the organ motor dies (pitch + level dive) under 'But a magician'
t_die = gA(35.75)
die_n = secs(0.6)
td = t_axis(die_n)
dive = 2 ** (-14 / 12 * np.clip(td / 0.55, 0, 1) ** 1.6)
x = np.zeros(die_n)
for k, m in enumerate([53] + VO["F"]):
    ph = 2 * np.pi * np.cumsum(mtof(m) * dive) / SR
    x += (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(0.5 * ph)) * 0.55
x *= np.clip((0.6 - td) / 0.25, 0, 1) * np.clip(td / 0.01, 0, 1)
ORGAN[secs(t_die):secs(t_die) + die_n] += x * 0.6
LOG.append((t_die, "organ", "organ motor dies (power-down)"))
GOSPEL_END = t_die + 0.6

# ================================================================== B. DETECTIVE (17.2 - 27.40), D minor, straight 8ths
B2 = 15.2 / 30  # 0.5067 s: the 1986 stamp (f668) lands on beat 10, signal lock (f758) on beat 16
O2 = fr(EVENTS["randi"])
gB = grid(O2, B2)
T_STOP = fr(EVENTS["notGod"])  # music stops dead here
# muted bass + low pizz "tiptoe" (bars 0-2), ticking hat throughout, finger snaps on 2 and 4
LOWP = {0: (50, 45), 1: (50, 45), 2: (43, 50), 3: (45, 52), 4: (50, 45), 5: (46, 53), 6: (45, 52), 7: (45, 49)}
BASSB = {0: 38, 1: 38, 2: 31, 3: 33, 4: 38, 5: 34, 6: 33, 7: 33}
for b in range(0, 12):
    hb = b // 2  # chord per half bar
    t = gB(b)
    put("bass", t, bass_note(BASSB[hb % 8], 0.7, 0.16, 700 + b, tau0=0.22, bright=0.6, thump=0.8), 0.0)
    if b % 2 == 0:
        put("keys", t, pizz(LOWP[hb % 8][0], 0.55, 720 + b), -0.3)
    else:
        put("keys", t, pizz(LOWP[hb % 8][1], 0.45, 740 + b), -0.3)
        drum(t, "snap", 0.5 if b < 10 else 0.0, 0.35)
    if b % 4 == 1:
        put("bass", gB(b + 0.5), bass_note(BASSB[hb % 8] + 12, 0.35, 0.1, 760 + b, tau0=0.15, bright=0.6), 0.0)
for b2 in np.arange(0, 20, 0.5):
    drum(gB(b2), "hat", 0.32 if b2 % 1 else 0.2, 0.25)
# the sneaky line (pizz, higher), answering the voice
MEL = [(3.5, 69), (4.0, 70), (4.5, 69), (5.0, 68), (5.5, 69), (7.0, 74), (7.5, 73),
       (8.0, 74), (8.5, 77), (9.0, 76), (9.5, 73)]
for b, m in MEL:
    put("keys", gB(b), pizz(m, 0.42, 800 + int(b * 2)), 0.25)
LOG.append((gB(3.5), "pizz", "sneaky line"))
# glint (f622, beat 7): a vibraphone 'ting' doubles the SFX
put("keys", fr(EVENTS["earGlint"]), vib_note(93, 0.35, 0.6, 850, 0.0), 0.3, label="vib ting (glint)")
# the 1986 stamp (beat 10): low tom + pizz chord + bass
ts = gB(10)
drum(ts, "tom", 0.9)
drum(ts, "kick", 0.6)
for k, m in enumerate((50, 57, 62, 65)):
    put("keys", ts + 0.004 * k, pizz(m, 0.6, 860 + k), -0.1)
put("bass", ts, bass_note(26, 0.9, 0.3, 870, tau0=0.4, bright=0.7), 0.0, label="1986 stamp hit")
for b in (10.5, 11, 11.5):
    put("keys", gB(b), pizz({10.5: 62, 11: 65, 11.5: 68}[b], 0.4, 880 + int(b * 2)), 0.25)
# scanner insert (beats 12-16, f700-758): band thins to hat + bass pedal + radio static textures
for b in range(12, 16):
    put("bass", gB(b), bass_note(38, 0.5, 0.14, 900 + b, tau0=0.2, bright=0.5, thump=0.9), 0.0)
st = static_tex(gB(16) - gB(12) + 0.1, 910)
st *= (0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * t_axis(len(st)) / (B2 * 2) - np.pi / 2))) [:]
st *= np.clip(t_axis(len(st)) / 0.25, 0, 1) * np.clip((len(st) / SR - t_axis(len(st))) / 0.06, 0, 1)
put("fx", gB(12), st * 0.5, 0.0, label="radio static texture")
# signal locks (beat 16, f758): listening tension - chromatic pizz climb + hat 16ths + bass pedal, crescendo
CLIMB = [50, 51, 52, 53, 54, 55, 56, 57]
for j, b in enumerate(np.arange(16, 20.01, 0.5)):
    v = 0.3 + 0.45 * j / 8
    put("keys", gB(b), pizz(CLIMB[min(j, 7)], v, 950 + j), -0.25)
    put("keys", gB(b), pizz(CLIMB[min(j, 7)] + 12, v * 0.7, 960 + j), 0.3)
    put("bass", gB(b), bass_note(38, 0.4 + 0.3 * j / 8, 0.12, 970 + j, tau0=0.2, bright=0.6), 0.0)
for b2 in np.arange(16, 20.2, 0.25):
    drum(gB(b2), "hat", 0.12 + 0.25 * (b2 - 16) / 4, 0.25)
put("fx", gB(16), drone([50, 51, 62, 63], T_STOP - gB(16) + 0.5, 990, cutoff=1500, att=1.8, rel=0.2) * 1.4,
    label="tension swell")
STOPS.append((T_STOP, 28.45, 0.012))
LOG.append((T_STOP, "STOP", "music stops dead (notGod f822)"))

# ================================================================== C. TENSE PULSE (28.45 - 37.8)
B3 = 20 / 30
O3 = fr(EVENTS["wife"])
gC = grid(O3, B3)
put("fx", 28.45, drone([38, 45, 51], 37.6 - 28.45, 1000, cutoff=550, att=1.0, rel=0.8) * 1.6, label="dark drone")
put("fx", 28.45, drone([74, 75], 37.4 - 28.45, 1010, cutoff=4000, att=2.5, rel=1.0) * 0.12)
for b in list(range(0, 7)) + list(range(10, 13)):
    v = 0.75 if b < 7 else 0.55 + 0.1 * (b - 10)
    put("bass", gC(b) - 0.01, heartbeat(v, 1020 + b), 0.0)
LOG.append((gC(0), "pulse", "heartbeat pulse (drops out for 'Hello, Petey')"))
# "trouble" (f1105): a low timpani + pizz 'dunn'
tt_ = word("trouble") - fr(1)
drum(tt_, "timp", 0.9)
put("keys", tt_, pizz(38, 0.6, 1050) + pizz(50, 0.4, 1051), 0.0, label="low hit on 'trouble'")
# nod (f1112): a tiny pizz 'plink'
put("keys", fr(EVENTS["nod"]), pizz(74, 0.35, 1060), 0.3)

# ================================================================== D. EXPOSÉ FUNK (37.8 - 46.0), G
B4 = 14.4 / 30  # 0.48 s: tape up (f1148) beat 0, TV pops on beats 4/5/6, accuse beat 8, "real" beat 15
O4 = fr(EVENTS["tapeUp"])
gD = grid(O4, B4)
# pickup fill (beat -1, the cut to the studio)
for j, b in enumerate((-1, -0.75, -0.5, -0.25)):
    drum(gD(b), "snare", 0.35 + 0.15 * j, 0.1)
FUNK = [(0, 0, 0.9), (0.75, 0, 0.35), (1.0, 12, 0.5), (1.5, 10, 0.6), (2.0, 0, 0.8), (2.5, 3, 0.5), (2.75, 4, 0.6),
        (3.0, 7, 0.7), (3.5, 10, 0.55)]
BARS_D = [(0, 43, "G"), (4, 36, "C"), (8, 43, "G"), (12, 43, "Gq")]
CLAVV = {"G": [53, 59, 64], "C": [52, 58, 62], "Gq": [53, 59, 64]}
for b0, root, ch in BARS_D:
    for pb, iv, v in FUNK:
        b = b0 + pb
        if ch == "Gq" and pb in (1.0, 2.5, 2.75):
            continue
        if b >= 15:
            break
        put("bass", gD(b), bass_note(root + iv, v, B4 * (0.45 if pb % 1 else 0.7), 1100 + int(b * 4), tau0=0.7,
                                     bright=1.4, thump=0.6), 0.0)
    if ch != "Gq":
        for pb in (0.25, 0.75, 1.5, 2.25, 2.75, 3.5):
            put("keys", gD(b0 + pb), clav(CLAVV[ch], 0.45 if pb % 1 == 0.5 else 0.35, 0.09, 1200 + int((b0 + pb) * 4)), -0.4)
    for b in range(b0, b0 + 4):
        if b >= 15:
            break
        if b % 2 == 1:
            drum(gD(b), "snare", 0.75 if ch != "Gq" else 0.4, 0.1)
        if b % 4 in (0,) or (b % 4 == 2 and ch != "Gq"):
            drum(gD(b), "kick", 0.8)
        for s in (0, 0.25, 0.5, 0.75):
            drum(gD(b + s), "hat", (0.3 if s == 0.5 else 0.2) * (0.7 if ch == "Gq" else 1.0), 0.3)
    if ch != "Gq":
        drum(gD(b0 + 2.75), "kick", 0.55)
drum(gD(0), "crash", 0.5, -0.3)
put("brass", gD(0), brass([62, 67, 71, 74], 0.8, 0.35, 1300), 0.1, label="brass: tape up")
# the TV pops: rising stabs (1 > 4 > 16 > 64 TVs)
for k, (b, ch) in enumerate(((4, [60, 64, 70]), (5, [62, 65, 71]), (6, [64, 67, 72, 76]))):
    tb = gD(b) if k else min(gD(b), word("Millions") - fr(0.5))
    put("brass", tb, brass(ch, 0.75 + 0.1 * k, 0.18 + 0.05 * k, 1310 + k), 0.1, label=f"TV stab {k + 1}")
    drum(tb, "kick", 0.6)
# the accusation (beat 8): indignant stab with a fall
put("brass", gD(8), brass([59, 65, 68, 74], 0.9, 0.5, 1320, fall=1.5), 0.1, label="accuse stab")
drum(gD(8), "crash", 0.45, 0.3)
put("brass", gD(10.5), brass([62, 67], 0.5, 0.12, 1321), 0.1)
put("brass", gD(11), brass([62, 67], 0.6, 0.2, 1322), 0.1)
# "real" (f1364): stop-time hit, then the band is gone
tr_ = word("real") - fr(1)
put("brass", tr_, brass([55, 62, 67, 71, 74], 1.0, 0.25, 1330), 0.0, label="stop-time stab on 'real'")
put("bass", tr_, bass_note(31, 1.0, 0.3, 1331, bright=1.3), 0.0)
drum(tr_, "kick", 1.0)
drum(tr_, "snare", 0.9)
drum(tr_, "crash", 0.7, -0.2)
STOPS.append((tr_ + 1.6, word("bankrupt") - fr(1) - 0.005, 0.5))

# ================================================================== E. SAD TROMBONE on "bankrupt" (f1433)
tb0 = word("bankrupt") - fr(1)
for k, (m, d) in enumerate(((58, 0.22), (57, 0.22), (56, 0.22), (55, 0.62))):
    put("brass", tb0 + k * fr(8), trombone(m, 1.0, d, 1400 + k, wobble=k == 3, fall=0.6 if k == 3 else 0.0) * 2.2, 0.0)
LOG.append((tb0, "trombone", "sad trombone wah wah wah waaah (f1432/1440/1448/1456)"))
T_TROM_END = tb0 + 3 * fr(8) + 0.62 + 0.12
STOPS.append((T_TROM_END, word("came", 49.0) - fr(1) - 0.003, 0.05))

# ================================================================== F. INFOMERCIAL JINGLE (49.97 - 53.5), F major
B5 = 0.5
O5 = word("came", 49.0) - fr(1)  # "came back" -> TA-DAA
gF = grid(O5, B5)
put("brass", gF(0), brass([65, 69, 72, 77, 79], 1.0, 0.7, 1500, bright=1.3), 0.0, label="infomercial TA-DAA")
drum(gF(0), "crash", 0.75, 0.3)
drum(gF(0), "gsnare", 0.7)
drum(gF(0), "kick", 0.9)
for k, m in enumerate((77, 81, 84, 89)):
    put("keys", gF(0) + 0.05 * k, glock(m, 0.45, 1510 + k), 0.35)
CHF = [(0, 41, [65, 69, 72, 77]), (1, 41, [65, 69, 72, 77]), (2, 41, [65, 69, 72, 77]), (3, 41, [65, 69, 74, 77]),
       (4, 34, [65, 70, 74, 77]), (5, 36, [64, 67, 70, 76])]
for b, root, v in CHF:
    for h in (0, 0.5):
        put("bass", gF(b + h), bass_note(root + (12 if h else 0), 0.75, 0.2, 1520 + int(b * 4 + h * 2), tau0=0.4,
                                         bright=1.6, thump=0.4), 0.0)
        drum(gF(b + h), "hat", 0.35, 0.3)
    if b % 2 == 1:
        drum(gF(b), "gsnare", 0.6)
    else:
        drum(gF(b), "kick", 0.75)
    for k, m in enumerate(v):
        put("keys", gF(b + 0.5) + 0.003 * k, dx_bell(m + 12, 0.3, 1540 + b * 5 + k, 0.5), -0.35)
# sparkle on "miracle" (f1546): glockenspiel run up
tm = word("miracle") - fr(1) - 0.35
for k, m in enumerate((72, 74, 77, 79, 81, 84, 86, 89, 91)):
    put("keys", tm + k * 0.04, glock(m, 0.3 + 0.03 * k, 1560 + k, 0.8), 0.4)
LOG.append((tm, "glock", "glock run into 'miracle'"))
# "ba-DAA" button after "water." (lands on the cut to s29, f1590)
tbt = fr(1589)
put("brass", tbt - B5 / 2, brass([67, 70, 72, 76], 0.75, 0.12, 1580), 0.0)
put("brass", tbt, brass([65, 69, 72, 77, 81], 1.0, 0.55, 1581, bright=1.2), 0.0, label="jingle button ba-DAA")
drum(tbt, "crash", 0.6, -0.3)
drum(tbt, "kick", 0.9)
drum(tbt - B5 / 2, "gsnare", 0.5)
put("bass", tbt, bass_note(29, 0.9, 0.5, 1582, bright=1.4), 0.0)
put("keys", tbt, glock(89, 0.5, 1583, 1.5), 0.3)

# ================================================================== G. WARM SLY RESOLVE (53.0 - 63.45), F, 75 bpm swing
B6 = 24 / 30  # 0.8 s: s30 (f1686) on beat 4, the last "Hello, Petey" (f1782) on beat 8
O6 = fr(1590)
gG = grid(O6, B6, 0.62)
CHG = [(0.5, "Fmaj7", [57, 60, 64, 69], 41, 1.5), (2, "Gm7", [57, 62, 65, 70], 43, 1), (3, "C7", [58, 62, 64, 69], 36, 1),
       (4, "Dm7", [57, 60, 64, 65], 38, 2), (6, "Db7#11", [53, 59, 60, 67], 37, 1), (7, "C7sus", [55, 58, 60, 65], 36, 1),
       (8, "Bbmaj7", [57, 62, 65, 69], 34, 2), (10, "Bbm6", [56, 61, 65, 67], 34, 1), (11, "F6/9", [57, 62, 67, 69], 29, 2.2)]
for b, name, voi, root, nb in CHG:
    for k, m in enumerate(voi):
        put("keys", gG(b) + 0.012 * k, ep_note(m, 0.42, nb * B6 * 0.95, 1600 + int(b * 10) + k, bell_amt=0.06), -0.3)
    # upright bass: root, then a fifth / approach on the swung 8th
    put("bass", gG(b), bass_note(root, 0.62 if b != 8 else 0.4, B6 * 0.9, 1650 + int(b * 4), tau0=1.2, bright=0.8, thump=0.7), 0.0)
    if nb >= 2 and b < 11 and b != 8:
        put("bass", gG(b + 1), bass_note(root + 7, 0.5, B6 * 0.8, 1651 + int(b * 4), tau0=1.2, bright=0.8), 0.0)
    LOG.append((gG(b), "chord", name))
# brushes: soft ride taps on beats, brush slaps on 2 and 4 (beats 1, 3, ...) until the end card
for b in range(0, 11):
    if b in (8, 9):
        continue  # the last "Hello, Petey" sits in the clear
    drum(gG(b), "ride", 0.22, 0.4)
    drum(gG(b + 0.5), "ride", 0.12, 0.4)
    if b % 2 == 1:
        drum(gG(b), "brush", 0.3, -0.15)
# "you" (f1675): a knowing vib ting
put("keys", word("you", 55.5) - fr(1), vib_note(84, 0.5, 0.8, 1700, 0.0), 0.3, label="vib ting on 'you'")
# the sly line (vibes, the detective motif turned warm) under "check who's whispering in their ear"
SLY = [(4.5, 69), (5.0, 70), (5.5, 69), (6.0, 68), (6.5, 69), (7.0, 72), (7.5, 77)]
for b, m in SLY:
    put("keys", gG(b), vib_note(m + 12, 0.38, 0.5, 1710 + int(b * 2), gG(b)), 0.35)
LOG.append((gG(4.5), "vib", "sly line (detective motif, warm)"))
# the end: organ 'amen' (plagal, Bbm6 -> F6/9) with a slow Leslie, a vib on top
for b, voi, d in ((10, [49, 56, 61, 65, 67], B6), (11, [41, 57, 62, 67, 69, 72], 63.45 - gG(11))):
    for k, m in enumerate(voi):
        x = organ_note(m, 0.3, d, 1750 + b * 10 + k, reg={0.5: 0.4, 1: 1.0, 2: 0.5, 4: 0.15})
        x *= np.clip(t_axis(len(x)) / 0.15, 0, 1)
        i = secs(gG(b))
        ORGAN[i:i + len(x)] += x[:N - i]
LOG.append((gG(10), "organ", "AMEN Bbm6 -> F6/9"))
put("keys", gG(11), vib_note(81, 0.45, 1.6, 1790, gG(11)), 0.3)
T_END = 63.45

# ================================================================== RENDER / MIX
t = np.arange(N) / SR
speed = np.where(t < 30, 6.6, 0.9)  # fast Leslie (gospel), slow chorale (amen)
organ = leslie(ORGAN / np.abs(ORGAN).max() * 0.75, speed)  # gentle tube drive at the gospel peaks
TR["organ"] = organ
TR["bass"] = hp(shelf_low(peak_eq(TR["bass"], 750, 2.5, 1.0), 110, 1.0), 32)
TR["keys"] = hp(TR["keys"], 120)
TR["drums"] = hp(TR["drums"], 35)
TR["brass"] = lp(hp(TR["brass"], 90), 7000)
TR["choir"] = hp(TR["choir"], 150)
TR["fx"] = hp(TR["fx"], 30)
GAIN = {"organ": -2.0, "bass": 0.0, "keys": -1.0, "drums": -5.0, "brass": -4.0, "choir": -7.0, "fx": -4.0}
SEND = {"organ": 0.18, "bass": 0.04, "keys": 0.2, "drums": 0.14, "brass": 0.18, "choir": 0.4, "fx": 0.1}
ir = make_ir(rt60=1.5, seed=86, predelay=0.018, bright=7000, width=1.0)
# section balance (dB), piecewise linear: a bigger gospel opening, the infomercial jingle tucked under its words
SEC = [(0.0, 1.5), (17.0, 1.5), (17.4, 0.0), (49.9, 0.0), (49.95, -2.5), (53.2, -2.5), (53.6, 0.0), (63.5, 0.0)]
sec_gain = undb(np.interp(t, [a for a, _ in SEC], [b for _, b in SEC]))[:, None]
send = np.zeros((N, 2))
music = np.zeros((N, 2))
for g in GROUPS:
    TR[g] = TR[g] * sec_gain
    x = TR[g] * undb(GAIN[g])
    music += x
    send += x * SEND[g]
music += convolve_stereo(send, ir)

# hard stops (the score is truly silent) and the end fade
gate = np.ones(N)
for a, b, fo in STOPS:
    down = np.clip((t - a) / fo, 0, 1)
    g = 1 - (0.5 - 0.5 * np.cos(np.pi * down))
    g[t >= b] = 1.0
    g[(t >= a + fo) & (t < b)] = 0.0
    gate *= g
gate *= 0.5 - 0.5 * np.cos(np.pi * np.clip((T_END - t) / 1.2, 0, 1))
gate[:secs(0.004)] *= np.linspace(0, 1, secs(0.004))
music -= music.mean(axis=0)
music *= gate[:, None]
pk = np.abs(music).max()
music /= pk / 0.7
write(f"{STEMS}/music.wav", music)
for g in GROUPS:
    write(f"{STEMS}/music_{g}.wav", TR[g] * undb(GAIN[g]) / pk * 0.7)
with open(f"{STEMS}/music_events.txt", "w") as f:
    for tt, grp, lab in sorted(LOG, key=lambda e: e[0]):
        f.write(f"{tt:7.3f}  f{tt * 30:7.1f}  {grp:8s} {lab}\n")
    f.write("\nSTOPS (true silence windows):\n")
    for a, b, fo_ in STOPS:
        f.write(f"  {a:7.3f} - {b:7.3f}\n")
print("stops", [(round(a, 2), round(b, 2)) for a, b, _ in STOPS], "peak-normalised by", round(float(pk), 2))
