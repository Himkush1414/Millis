#!/usr/bin/env bash
# Type check, lint and tests, side by side. Calls the tools directly (npx adds many seconds
# on slow drives) and keeps lint and tsc caches in .expo/ (git-ignored).
#   scripts/check.sh          fast checks
#   scripts/check.sh --full   also the production web export and expo-doctor
set -uo pipefail
cd "$(dirname "$0")/.."
LOG="${CHECK_LOG_DIR:-.expo/check}"; mkdir -p "$LOG"
fail=0
run() { local name=$1; shift; local t0=$SECONDS; if "$@" > "$LOG/$name.log" 2>&1; then echo "ok    $name ($((SECONDS - t0))s)"; else echo "FAIL  $name ($((SECONDS - t0))s), see $LOG/$name.log"; tail -n 40 "$LOG/$name.log"; return 1; fi; }
wait_all() { for p in "$@"; do wait "$p" || fail=1; done; }
run tsc node node_modules/typescript/bin/tsc --noEmit --incremental --tsBuildInfoFile .expo/check/tsbuildinfo & a=$!
run lint node node_modules/eslint/bin/eslint.js src --max-warnings 0 --cache --cache-strategy content --cache-location .expo/check/eslintcache & b=$!
# Two processes, one worker each: on a slow drive, loading modules is the cost, so more workers
# are slower. The human-speed players simulate 18 minutes of play, so they get their own process.
JEST="node node_modules/jest/bin/jest.js --maxWorkers=1"
run jest $JEST --testPathIgnorePatterns bots.test & c=$!
run bots $JEST bots.test & g=$!
run audio node scripts/check-audio.mjs & h=$!
wait_all $a $b $c $g $h
if [[ "${1:-}" == "--full" ]]; then
  # Second group, so the machine never holds all five in memory at once.
  run export node node_modules/expo/bin/cli export -p web --max-workers 4 --output-dir "${EXPORT_DIR:-dist}" & d=$!
  run doctor npx --yes expo-doctor & e=$!
  wait_all $d $e
fi
exit $fail
