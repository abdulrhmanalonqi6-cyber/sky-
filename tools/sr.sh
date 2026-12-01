#!/usr/bin/env bash
# SKY RUNNER VERSE - run the multiplayer server and the game with ONE command.
# Both run in the background, so you never type into (or Ctrl+C) the server session by mistake.
#
#   sr start      stop anything old, start server + game, wait until both answer
#   sr stop       stop both
#   sr status     is the server up? is the game up?
#   sr logs       last lines of the server log   (sr logs vite for the game log)

ROOT="$HOME/sky-runner"
LOGS="$HOME/sr-logs"
mkdir -p "$LOGS"

health()  { curl -s -m 2 http://127.0.0.1:8787/health; }
vite_up() { curl -s -m 3 -o /dev/null -w '%{http_code}' http://127.0.0.1:5173/hub.html 2>/dev/null; }

stop_all() {
  pkill -f "src/index.ts" 2>/dev/null
  pkill -f "vite --host" 2>/dev/null
  pkill -f "npm run dev" 2>/dev/null
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if [ -z "$(health)" ] && [ "$(vite_up)" != "200" ]; then return 0; fi
    sleep 1
  done
  echo "WARNING: something is still holding port 8787 or 5173. Run: ps -ef | grep node"
  return 1
}

start_all() {
  if [ ! -d "$ROOT/server" ]; then echo "missing $ROOT/server"; return 1; fi
  echo "stopping anything old..."
  stop_all
  command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock

  echo "starting server..."
  (cd "$ROOT/server" && nohup npm start > "$LOGS/server.log" 2>&1 &)
  ok=0
  for i in $(seq 1 40); do
    if [ -n "$(health)" ]; then ok=1; break; fi
    sleep 0.5
  done
  if [ "$ok" -ne 1 ]; then
    echo "SERVER FAILED to start. Last log lines:"
    tail -n 15 "$LOGS/server.log"
    return 1
  fi
  echo "server OK: $(health)"

  echo "starting game (Vite)..."
  (cd "$ROOT" && NO_COLOR=1 nohup npm run dev -- --host --strictPort > "$LOGS/vite.log" 2>&1 &)
  ok=0
  for i in $(seq 1 80); do
    if [ "$(vite_up)" = "200" ]; then ok=1; break; fi
    sleep 0.5
  done
  if [ "$ok" -ne 1 ]; then
    echo "GAME FAILED to start. Last log lines:"
    tail -n 15 "$LOGS/vite.log"
    return 1
  fi
  echo "game OK"
  echo
  echo "Open in Chrome (use one of the Network addresses, add hub.html):"
  grep "Network" "$LOGS/vite.log" | sed 's/^ *//'
  echo "   e.g.  http://<address>:5173/hub.html?debug=1"
  echo
  echo "Stop with:  sr stop     Logs with:  sr logs"
}

case "${1:-help}" in
  start|restart) start_all ;;
  stop)          stop_all && echo "stopped" ;;
  status)
    h="$(health)"
    if [ -n "$h" ]; then echo "server: UP   $h"; else echo "server: DOWN"; fi
    echo "game:   HTTP $(vite_up)  (200 = UP)"
    ;;
  logs)
    tail -n 40 "$LOGS/${2:-server}.log"
    ;;
  *)
    echo "usage: sr start | stop | restart | status | logs [server|vite]"
    ;;
esac
