#!/bin/bash
# Watchdog: keeps the Next.js dev server running
cd /home/z/my-project
while true; do
  if ! pgrep -f "next-server" >/dev/null 2>&1; then
    echo "[$(date)] Starting dev server..." >> /home/z/my-project/watchdog.log
    bun run dev >> /home/z/my-project/dev.log 2>&1 &
    SERVER_PID=$!
    echo "[$(date)] Started PID $SERVER_PID" >> /home/z/my-project/watchdog.log
    wait $SERVER_PID
    echo "[$(date)] Server exited (code $?), restarting in 3s..." >> /home/z/my-project/watchdog.log
    sleep 3
  else
    sleep 5
  fi
done
