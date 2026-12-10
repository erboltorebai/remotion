"""Final mix for "The Invisible Robber": voice (unchanged, centre) + SFX beds/spots + ducked heist-comedy score.

Outputs (48 kHz, stereo, 24-bit PCM, exactly 59.500 s, -14 LUFS integrated, TP <= -1 dBTP):
  video/public/audio/mix_music.wav
  video/public/audio/mix_nomusic.wav
Stems at mix level: audio/stems/mix_*.wav
"""
import os
import subprocess

import numpy as np
from scipy import ndimage, signal

from common import (
    BUILD, N, PUBLIC_AUDIO, REF_LUFS, SR, STEMS, VOICE_OFFSET_S, bp, db, integrated_lufs, peak_eq, read, secs,
    undb, write,
)

TARGET_LUFS = -14.0
TP_CEIL_DB = -1.1  # limiter ceiling (true peak, 4x oversampled) -> under -1 dBTP; the voice itself peaks here

# ------------------------------------------------------------------ load
voice_mp3 = os.path.join(PUBLIC_AUDIO, "voice.mp3")
voice_wav = os.path.join(BUILD, "voice48.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", voice_mp3, "-ar", str(SR), "-ac", "1",
                "-c:a", "pcm_f32le", voice_wav], check=True)
v = read(voice_wav)
voice = np.zeros(N)
i0 = secs(VOICE_OFFSET_S)
k = min(len(v), N - i0)
voice[i0:i0 + k] = v[:k]
voice_st = np.stack([voice, voice], axis=1)  # centre, unchanged

beds = read(f"{STEMS}/sfx_beds.wav")
spots = read(f"{STEMS}/sfx_spots.wav")
music = read(f"{STEMS}/music.wav")
for a in (beds, spots, music):
    assert a.shape == (N, 2), a.shape

# ------------------------------------------------------------------ voice activity -> duck envelopes
frame = secs(0.01)
nf = N // frame
vr = np.sqrt(np.mean(voice[:nf * frame].reshape(nf, frame) ** 2, axis=1))
active = (db(vr) > -42).astype(float)
# bridge tiny gaps inside words (< 120 ms) so the duck does not flutter
active = ndimage.binary_closing(active, structure=np.ones(12)).astype(float)
# lookahead 60 ms: the duck starts just before the word
la = 6
active = np.concatenate([active[la:], np.zeros(la)])
# attack 40 ms / release 380 ms one-pole smoothing at frame rate
sm = np.zeros(nf)
a_att = np.exp(-1 / 4.0)
a_rel = np.exp(-1 / 38.0)
s = 0.0
for i in range(nf):
    target = active[i]
    s = target + (s - target) * (a_att if target > s else a_rel)
    sm[i] = s
duck_ctrl = np.interp(np.arange(N), np.arange(nf) * frame + frame / 2, sm)
MUSIC_DUCK_DB = -9.0
BED_DUCK_DB = -3.0
music_duck = undb(MUSIC_DUCK_DB * duck_ctrl)
bed_duck = undb(BED_DUCK_DB * duck_ctrl)

PHRASES = [  # from video/src/robber/timing.ts (seconds, voice offset included)
    (0.2, 3.27), (3.65, 4.79), (6.88, 8.2), (8.62, 11.13), (11.56, 13.21), (14.06, 17.19), (17.5, 18.34),
    (18.6, 20.17), (20.62, 22.79), (23.23, 25.3), (25.63, 26.38), (26.75, 30.61), (30.96, 31.77), (32.17, 34.1),
    (34.1, 36.73), (37.0, 38.56), (38.89, 41.82), (42.35, 44.1), (44.64, 47.09), (47.5, 51.8), (52.13, 53.94),
    (54.2, 56.31),
]

# ------------------------------------------------------------------ levels (relative to the voice)
Lv = integrated_lufs(voice_st)
Lm = integrated_lufs(music)
# music: un-ducked integrated loudness 6 LU under the voice
g_music = undb((Lv - 6.0) - Lm)
# SFX stems were levelled in sfx.py against REF_LUFS (= "the voice"): one gain maps REF to the voice loudness.
# Spots: featured events sit ~5-12 LU under the voice (the "juice!" hit 3 LU under); beds ~19-30 LU under.
g_sfx = undb(Lv - REF_LUFS)
g_beds = g_sfx
g_spots = g_sfx
print(f"voice {Lv:.1f} LUFS, music {Lm:.1f}; gains music {db(g_music):+.1f} dB, sfx {db(g_sfx):+.1f} dB")


def ms_width(x, w):
    m = (x[:, 0] + x[:, 1]) / 2
    s = (x[:, 0] - x[:, 1]) / 2 * w
    return np.stack([m + s, m - s], axis=1)


# during words: also carve a gentle presence dip (2.2 kHz, -5 dB) out of the score
music_carved = peak_eq(music, 2200, -5.0, 0.7)
dc = duck_ctrl[:, None]
music_dyn = music * (1 - dc) + music_carved * dc
mus = ms_width(music_dyn, 1.1) * g_music * music_duck[:, None]
bed = ms_width(beds, 1.15) * g_beds * bed_duck[:, None]
spt = spots * g_spots

# phrase-adaptive trim: per phrase, extra music attenuation (up to 6 dB) so that the score's voice band sits
# >= 14 dB under the words on average and >= 6 dB under them in 80 % of the 100 ms windows.
vb_v = bp(voice, 300, 4000, 4)
vb_m = bp(mus.mean(axis=1), 300, 4000, 4)
trim_db = np.zeros(N)
tt = np.arange(N) / SR
w100 = secs(0.1)
for a, b in PHRASES:
    s_, e_ = secs(a), secs(b)
    mean_snr = db(np.sqrt(np.mean(vb_v[s_:e_] ** 2))) - db(np.sqrt(np.mean(vb_m[s_:e_] ** 2)))
    win = []
    for j in range(s_, e_ - w100, w100 // 2):
        ve = db(np.sqrt(np.mean(vb_v[j:j + w100] ** 2)))
        if ve > -40:
            win.append(ve - db(np.sqrt(np.mean(vb_m[j:j + w100] ** 2))))
    p20 = np.percentile(win, 20) if win else 99
    need = float(np.clip(max(14.0 - mean_snr, 6.0 - p20), 0, 6))
    if need > 0:
        ramp = np.clip(np.minimum(tt - (a - 0.35), (b + 0.35) - tt) / 0.3, 0, 1)
        trim_db = np.minimum(trim_db, -need * (0.5 - 0.5 * np.cos(np.pi * ramp)))
        print(f"  phrase {a:.2f}s: extra music trim {-need:.1f} dB")
mus = mus * undb(trim_db)[:, None]

for name, x in (("mix_voice", voice_st), ("mix_music_ducked", mus), ("mix_beds", bed), ("mix_spots", spt)):
    write(f"{STEMS}/{name}.wav", x)


# ------------------------------------------------------------------ mastering
def true_peak_limit(v, x, ceil_db):
    """Voice-preserving look-ahead true-peak limiter (4x oversampled detection, smooth gain, 120 ms release).
    Only the background x (music + SFX) is turned down where voice + background would pass the ceiling;
    the voice v is never touched (it only gets the single master gain)."""
    vo = signal.resample_poly(v, 4, 1, axis=0)
    xo = signal.resample_poly(x, 4, 1, axis=0)
    tot = vo + xo
    ceil = undb(ceil_db)
    over = np.abs(tot) > ceil
    k = np.ones_like(tot)
    with np.errstate(divide="ignore", invalid="ignore"):
        k[over] = np.clip((np.sign(tot[over]) * ceil - vo[over]) / xo[over], 0.0, 1.0)
    k = np.nan_to_num(k, nan=0.0).min(axis=1)
    req = k[:len(x) * 4].reshape(-1, 4).min(axis=1)
    req = np.concatenate([req, np.ones(len(x) - len(req))])
    L = secs(0.004)
    g = ndimage.minimum_filter1d(req, size=2 * L + 1, mode="nearest")
    g = ndimage.uniform_filter1d(g, size=L, mode="nearest")
    # release: gain can only recover at a limited rate (block-wise at 1 ms)
    blk = secs(0.001)
    nb = len(g) // blk + 1
    gb = np.array([g[i * blk:(i + 1) * blk].min() if i * blk < len(g) else 1.0 for i in range(nb)])
    rel = np.exp(-1 / 120.0)
    out = np.empty(nb)
    s = 1.0
    for i in range(nb):
        s = min(gb[i], gb[i] + (s - gb[i]) * rel) if gb[i] < s else gb[i] + (s - gb[i]) * rel
        out[i] = s
    gs = np.interp(np.arange(len(g)), np.arange(nb) * blk + blk / 2, out)
    gs = np.minimum(gs, g)
    return v + x * gs[:, None], db(gs.min())


def ffmpeg_loudness(path):
    """Integrated loudness and true peak as measured by ffmpeg's ebur128 filter."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = r[r.rindex("Summary:"):]
    return float(tail.split("I:")[1].split("LUFS")[0]), float(tail.split("Peak:")[1].split("dBFS")[0])


def master(v, x, name):
    x = x - x.mean(axis=0)
    gain_db = TARGET_LUFS - integrated_lufs(v + x)
    vtp = db(np.abs(signal.resample_poly(v, 4, 1, axis=0)).max())
    tmp = os.path.join(BUILD, f"{name}_tmp.wav")
    for it in range(6):
        g = undb(gain_db)
        y, gr = true_peak_limit(v * g, x * g, TP_CEIL_DB)
        y[:secs(0.002)] *= np.linspace(0, 1, secs(0.002))[:, None]
        y[-secs(0.02):] *= np.linspace(1, 0, secs(0.02))[:, None]
        write(tmp, y, subtype="PCM_24")
        li, tp = ffmpeg_loudness(tmp)
        print(f"  {name} iter {it}: gain {gain_db:+.2f} dB (voice TP {vtp + gain_db:.2f} dBTP), background limiter "
              f"max GR {gr:.1f} dB -> {li:.2f} LUFS, TP {tp:.2f}")
        if abs(li - TARGET_LUFS) < 0.04 and tp <= -1.0:
            break
        gain_db += TARGET_LUFS - li
    out = os.path.join(PUBLIC_AUDIO, f"{name}.wav")
    write(out, y, subtype="PCM_24")
    return y


ym = master(voice_st, mus + bed + spt, "mix_music")
yn = master(voice_st, bed + spt, "mix_nomusic")

# ------------------------------------------------------------------ intelligibility check
vb = bp(voice_st[:, 0], 300, 4000, 4)
other = mus + bed + spt
ob = bp(other.mean(axis=1), 300, 4000, 4)
snrs = []
for a, b in PHRASES:
    s_, e_ = secs(a), secs(b)
    snr = db(np.sqrt(np.mean(vb[s_:e_] ** 2))) - db(np.sqrt(np.mean(ob[s_:e_] ** 2)))
    # worst 100 ms window inside the phrase (only where the voice is talking)
    w = secs(0.1)
    worst = 99
    for j in range(s_, e_ - w, w // 2):
        ve = np.sqrt(np.mean(vb[j:j + w] ** 2))
        if db(ve) < -40:
            continue
        worst = min(worst, db(ve) - db(np.sqrt(np.mean(ob[j:j + w] ** 2))))
    snrs.append((a, snr, worst))
print("voice-band SNR per phrase (mean / worst 100 ms):")
print("  " + "  ".join(f"{a:.1f}s {s:+.0f}/{w:+.0f}" for a, s, w in snrs))
print(f"  min mean {min(s for _, s, _ in snrs):+.1f} dB, min worst {min(w for _, _, w in snrs):+.1f} dB")
