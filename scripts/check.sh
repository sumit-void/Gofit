#!/usr/bin/env bash
# Everything that must pass before a change is done. Usage: scripts/check.sh [--fast]   (--fast skips the browser tests)
set -uo pipefail
cd "$(dirname "$0")/.."
logs=$(mktemp -d); trap 'rm -rf "$logs"' EXIT
names=(); pids=()
start() { local name=$1; shift; "$@" >"$logs/$name" 2>&1 & names+=("$name"); pids+=($!); }

start types npm run -s typecheck
start lint npm run -s lint -- --quiet
start unit npm run -s test
[[ ${1:-} == --fast ]] || start browser bash -c 'EXPO_OFFLINE=1 npm run -s e2e:build && npm run -s e2e -- --trace off'

failed=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then echo "ok    ${names[$i]}"; else echo "FAIL  ${names[$i]}"; tail -40 "$logs/${names[$i]}"; failed=1; fi
done
exit $failed
