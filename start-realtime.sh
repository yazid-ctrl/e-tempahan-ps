#!/bin/bash
cd /home/z/my-project/mini-services/realtime
while true; do
  if ! pgrep -f "realtime/index.ts" >/dev/null 2>&1; then
    bun run dev >> /home/z/my-project/realtime.log 2>&1 &
    PID=$!
    wait $PID
    sleep 2
  else
    sleep 5
  fi
done
