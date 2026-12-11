#!/bin/bash
# Mux, QA and make the shareable copies of a finished short.
# usage: finish.sh <video project dir> <slug> [video=out/video-2k.mp4]
# Needs public/audio/mix_music.wav and mix_nomusic.wav (exact video length).
# Outputs in <proj>/out/:  <slug>-2k-music.mp4, <slug>-2k-nomusic.mp4   (1440x2560, crf 16 picture)
#                          page/<slug>-music.mp4, page/<slug>-nomusic.mp4 (1080x1920, crf 23, < 32 MiB for artifacts)
#                          qa_sheet.jpg (2 frames/s contact sheet)
set -e
cd "$1"; S=$2; V=${3:-out/video-2k.mp4}; mkdir -p out/page
for m in music nomusic; do
  ffmpeg -y -v error -i "$V" -i public/audio/mix_$m.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k \
    -shortest -movflags +faststart out/$S-2k-$m.mp4
  ffmpeg -y -v error -i out/$S-2k-$m.mp4 -vf scale=1080:1920:flags=lanczos -c:v libx264 -crf 23 -preset slow \
    -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart out/page/$S-$m.mp4
done
ls -la out/$S-2k-*.mp4 out/page/$S-*.mp4
ffprobe -v error -select_streams v -show_entries stream=width,height,nb_frames -of csv=p=0 out/$S-2k-music.mp4
for m in music nomusic; do echo "$m:"; ffmpeg -nostats -i out/$S-2k-$m.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)"; done
echo "black/freeze (empty = OK):"
ffmpeg -nostats -i out/$S-2k-music.mp4 -vf "blackdetect=d=0.3,freezedetect=n=0.003:d=1.5" -an -f null - 2>&1 | grep -E "black_start|freeze_start" || true
ffmpeg -y -v error -i out/page/$S-music.mp4 -vf "fps=2,scale=180:-1,tile=12x10" -frames:v 1 out/qa_sheet.jpg
echo "contact sheet: $PWD/out/qa_sheet.jpg"
