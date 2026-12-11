"""Word timestamps for a finished voice-over (does NOT change the voice).

usage: python transcribe.py <voice.mp3|wav> <out words.json> [offset_s=0.2]
Writes [{"w","s","e"}] with offset_s added (the voice starts offset_s into the video).
Setup (once per session): python3 -m venv $V && $V/bin/pip install faster-whisper numpy
Hand-fix the words afterwards: names, merged numbers ("11 o'clock"), hyphenated terms.
"""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

src, out = sys.argv[1], sys.argv[2]
off = float(sys.argv[3]) if len(sys.argv) > 3 else 0.2
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                     check=True, capture_output=True).stdout
audio = np.frombuffer(raw, dtype=np.float32)
m = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = m.transcribe(audio, word_timestamps=True, vad_filter=False)
words = []
for s in segs:
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start + off, 2), "e": round(w.end + off, 2)})
json.dump(words, open(out, "w"), indent=0)
for w in words:
    print(f"{w['s']:6.2f}-{w['e']:6.2f} {w['w']}")
print(f"{len(words)} words, voice length {len(audio) / 16000:.2f} s")
