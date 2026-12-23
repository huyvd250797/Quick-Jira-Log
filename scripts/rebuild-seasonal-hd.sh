#!/usr/bin/env bash
# Optional media build. Not required by Vercel or npm install.
# Requires Bash, C++17 compiler and FFmpeg on a development computer.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
c++ -O3 -std=c++17 scripts/seasonal-hd-render.cpp -o "$tmp/render"
for id in birthday halloween newyear lantern vulan programmer moon qixi eve; do
  ffmpeg -y -loglevel error -i "scripts/seasonal-masters/$id.webp" -vf scale=1536:536:flags=lanczos -pix_fmt rgb24 -f rawvideo "$tmp/$id.rgb"
  "$tmp/render" "$id" "$tmp/$id.rgb" | ffmpeg -y -loglevel error -f rawvideo -video_size 1536x536 -pix_fmt rgb24 -framerate 60 -i - -an -c:v libx264 -threads 2 -crf 17 -preset medium -pix_fmt yuv420p -profile:v high -level:v 4.2 -movflags +faststart "seasonal-motion/gentle/$id.mp4"
  ffmpeg -y -loglevel error -ss 1 -i "seasonal-motion/gentle/$id.mp4" -frames:v 1 -quality 97 "seasonal-motion/gentle/$id.webp"
done
