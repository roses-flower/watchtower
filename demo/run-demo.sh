#!/bin/bash
# Watchtower demo — one continuous take, no cuts.
# Runs inside xterm: config -> real run -> digest -> kill switch -> trace.
cd /tmp/demo-watchtower || exit 1
clear
echo "=================================================="
echo "  WATCHTOWER - topic-watch + digest agent"
echo "  Agentware 2026 - Research & Study track"
echo "  github.com/roses-flower/watchtower"
echo "=================================================="
sleep 3
echo ""
echo "$ cat topics.json"
cat topics.json
sleep 4
echo ""
echo "$ node watchtower.mjs"
node watchtower.mjs
RC=$?
echo "--- exit code: $RC  (0 = run complete)"
sleep 2
echo ""
echo "$ head -25 out/digest-*.md"
head -25 out/digest-*.md
sleep 5
echo ""
echo "$ touch STOP && node watchtower.mjs   # kill switch"
touch STOP
node watchtower.mjs
RC=$?
echo "--- exit code: $RC  (3 = stopped by kill switch)"
rm -f STOP
sleep 2
echo ""
echo "$ tail -3 out/trace.jsonl   # audit trail"
tail -3 out/trace.jsonl
sleep 4
clear
echo "=================================================="
echo "  WATCHTOWER - done."
echo "  Full run + kill switch + audit trail, on screen."
echo "  Runs in under 2 minutes, no API key, \$0."
echo "  github.com/roses-flower/watchtower"
echo "=================================================="
sleep 4
