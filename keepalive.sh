#!/bin/bash
# One-shot keepalive: starts dev server + realtime if not running
cd /home/z/my-project
if ! pgrep -f "next-server" >/dev/null 2>&1; then
  cd /home/z/my-project
  nohup setsid bash -c 'cd /home/z/my-project && exec bun run dev' </dev/null >>/home/z/my-project/dev.log 2>&1 &
  disown
  echo "[$(date)] dev server (re)started" >> /home/z/my-project/keepalive.log
fi
if ! pgrep -f "realtime/index.ts" >/dev/null 2>&1; then
  cd /home/z/my-project/mini-services/realtime
  nohup setsid bash -c 'cd /home/z/my-project/mini-services/realtime && exec bun run dev' </dev/null >>/home/z/my-project/realtime.log 2>&1 &
  disown
  echo "[$(date)] realtime (re)started" >> /home/z/my-project/keepalive.log
fi
