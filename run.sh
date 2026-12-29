#!/usr/bin/env bash
# Starts loomis: the backend, then the website. Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$0")"

export LOOMIS_PORT="${LOOMIS_PORT:-8000}"
API="http://127.0.0.1:$LOOMIS_PORT"
WEB_PORT=5173
WEB="http://localhost:$WEB_PORT"
pids=()

fail() { echo "loomis: $1" >&2; exit 1; }

stop() {
  trap - EXIT INT TERM
  if ((${#pids[@]})); then
    kill "${pids[@]}" 2>/dev/null || true
    wait "${pids[@]}" 2>/dev/null || true
    echo "loomis: stopped."
  fi
}
trap stop EXIT
trap 'exit 130' INT TERM

# wait_for NAME URL PID: returns once URL answers, or fails if the program ended.
wait_for() {
  for _ in $(seq 120); do
    kill -0 "$3" 2>/dev/null || fail "the $1 stopped. The reason is above."
    curl -sf -o /dev/null --max-time 5 "$2" && return
    sleep 0.5
  done
  fail "the $1 did not answer within a minute."
}

for tool in uv node npm curl; do
  command -v "$tool" >/dev/null || fail "$tool is not installed."
done
[[ -f backend/.env ]] || fail "backend/.env is missing. See docs/backend-setup.md."
for url in "$API" "$WEB"; do
  ! curl -s -o /dev/null --max-time 2 "$url" || fail "something is already running at $url."
done

uv sync --quiet --directory backend
[[ -d node_modules ]] || npm install

# Both are started directly, not through uv or npm, so that stopping them is reliable.
(cd backend && exec .venv/Scripts/loomis) &
pids+=($!)
wait_for backend "$API/health" "$!"

node node_modules/vite/bin/vite.js --port "$WEB_PORT" --strictPort &
pids+=($!)
wait_for website "$WEB" "$!"

echo
echo "loomis is running. Press Ctrl+C to stop."
echo "  Website   $WEB"
echo "  Backend   $API/health"
echo "  API docs  $API/docs"
echo

# If either one ends, stop the other too.
wait -n || true
fail "one part stopped, so the other was stopped too."
