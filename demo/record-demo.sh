#!/bin/bash
# Record the Watchtower demo video: Xvfb + xterm + ffmpeg x11grab.
# One continuous take. Output: ~/workspace/agentware-2026/demo/demo.mp4
set -u
DEMO_DIR=/tmp/demo-watchtower
OUT=~/workspace/agentware-2026/demo/demo.mp4
mkdir -p ~/workspace/agentware-2026/demo

rm -rf "$DEMO_DIR"
git clone -q https://github.com/roses-flower/watchtower "$DEMO_DIR"
cp "$DEMO_DIR/topics.example.json" "$DEMO_DIR/topics.json"

Xvfb :99 -screen 0 1280x720x24 >/tmp/demo-xvfb.log 2>&1 &
XVFB_PID=$!
sleep 2

ffmpeg -y -video_size 1280x720 -framerate 10 -f x11grab -i :99 \
  -c:v libx264 -pix_fmt yuv420p -preset veryfast -movflags +faststart \
  "$OUT" >/tmp/demo-ffmpeg.log 2>&1 &
FF_PID=$!
sleep 1

DISPLAY=:99 xterm -fa "DejaVu Sans Mono" -fs 14 -bg black -fg "#e6e6e6" \
  -geometry 150x42+0+0 -e "bash /home/hatch/workspace/agentware-2026/demo/run-demo.sh"
sleep 2

kill -INT "$FF_PID"
wait "$FF_PID" 2>/dev/null || true
kill "$XVFB_PID" 2>/dev/null || true

echo "=== verification ==="
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=width,height,r_frame_rate,codec_name \
  -of default=noprint_wrappers=1 "$OUT"
ls -la "$OUT"
