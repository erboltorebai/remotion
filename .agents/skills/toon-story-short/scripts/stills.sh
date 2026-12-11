#!/bin/bash
# Render a few test stills of a composition (bundles once, then one still per frame).
# usage: stills.sh <video project dir> <out prefix> <frames comma-separated> [scale=0.4] [comp]
# e.g.   stills.sh shorts/my-short/video $SCRATCH/x_ 30,200,640 0.4 MyShort
# Look at the PNGs with the Read tool, or tile them:
#   ffmpeg -i x_%d.png ... or: ffmpeg -pattern_type glob -i 'x_*.png' -vf scale=270:-1,tile=8x1 sheet.jpg
set -e
P0=$PWD
PROJ=$(realpath "$1"); OUT=$(realpath -m "$2"); FR=$3; SC=${4:-0.4}; COMP=$5
cd "$PROJ"
[ -z "$COMP" ] && COMP=$(npx remotion compositions src/index.ts 2>/dev/null | grep -oE '^[A-Za-z0-9-]+' | head -1)
B=$(dirname "$OUT")/_bundle
npx remotion bundle src/index.ts --out-dir "$B" >/dev/null 2>&1 || { echo "BUNDLE FAILED"; exit 1; }
for f in ${FR//,/ }; do
  npx remotion still "$B" "$COMP" "${OUT}$f.png" --frame=$f --gl=angle \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=$SC 2>&1 | grep -iE "error" | head -3 || true
done
echo "stills: ${OUT}<frame>.png"
