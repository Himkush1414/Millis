#!/usr/bin/env bash
# Type check, lint and tests, side by side. Calls the tools directly (npx adds many seconds
# on slow drives).
#   scripts/check.sh          fast checks
#   scripts/check.sh --full   also the production exports for web and Android, and expo-doctor
# CHECK_JOBS=3 runs at most three at a time, for a computer that is busy with other work.
set -uo pipefail
cd "$(dirname "$0")/.."
# Millis's own caches live on the Linux disk: on a Windows drive under WSL they cost half the run.
CACHE="${MILLIS_CACHE:-$HOME/.millis-check}"; mkdir -p "$CACHE"
LOG="${CHECK_LOG_DIR:-.expo/check}"; mkdir -p "$LOG"
fail=0
# A slot is one byte in a pipe: a check takes one before it starts and puts it back when it ends.
JOBS="${CHECK_JOBS:-16}"; exec 9<> <(:); for ((i = 0; i < JOBS; i++)); do printf . >&9; done
run() { local slot; read -r -n1 -u9 slot; check "$@"; local code=$?; printf . >&9; return $code; }
check() { local name=$1; shift; local t0=$SECONDS; if "$@" > "$LOG/$name.log" 2>&1; then echo "ok    $name ($((SECONDS - t0))s)"; else echo "FAIL  $name ($((SECONDS - t0))s), see $LOG/$name.log"; tail -n 40 "$LOG/$name.log"; return 1; fi; }
wait_all() { for p in "$@"; do wait "$p" || fail=1; done; }
run tsc node node_modules/typescript/bin/tsc --noEmit --incremental --tsBuildInfoFile "$CACHE/tsbuildinfo" & a=$!
lint() { node node_modules/eslint/bin/eslint.js "$1" --max-warnings 0 --cache --cache-strategy content --cache-location "$CACHE/eslint-$1"; }
run lint lint src & b=$!
run lint-scripts lint scripts & g=$!
# The three long suites (human-speed players, random play, crowds of people) are cut into four files each, by level.
# Every part runs in its own process; unit-3 and unit-4 take whatever the others leave, so no test is missed.
# Capped: left alone, each one grows past a gigabyte before it cleans up, and other projects need memory too.
JEST="node --max-old-space-size=900 node_modules/jest/bin/jest.js --maxWorkers=1 --cacheDirectory $CACHE/jest"
run unit-1 $JEST src/games/__tests__/registry & c=$!
run unit-4 $JEST src/games --testPathIgnorePatterns 'bots-' 'strict-captures-' 'people-' 'registry' & w=$!
run unit-2 $JEST 'src/(engine|store|stage|anim)/' & u=$!
run unit-3 $JEST --testPathIgnorePatterns 'src/(games|engine|store|stage|anim)/' & v=$!
q=(); for i in 1 2 3 4; do for kind in bots strict-captures people; do run "$kind-$i" $JEST "$kind-$i" & q+=($!); done; done
run audio node scripts/check-audio.mjs & h=$!
run release node scripts/check-release.mjs & r=$!
wait_all $a $b $g $c $u $v $w $h $r "${q[@]}"
if [[ "${1:-}" == "--full" ]]; then
  # Second group, so the machine never holds everything in memory at once.
  OUT="${EXPORT_DIR:-dist}"
  run export node node_modules/expo/bin/cli export -p web --max-workers 4 --output-dir "$OUT" & d=$!
  # As text instead of bytecode, so that it can be read.
  run export-app node node_modules/expo/bin/cli export -p android --no-bytecode --max-workers 4 --output-dir "$OUT-android" & k=$!
  run doctor npx --yes expo-doctor & e=$!
  wait_all $d $e $k
  # What a player would download: no debug, test shop, unfinished text or secrets, within budget.
  for p in "" -android; do
    run "production$p" node scripts/check-production.mjs "$OUT$p" || fail=1
    tail -n 1 "$LOG/production$p.log"
  done
fi
exit $fail
