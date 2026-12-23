#!/usr/bin/env bash
# Merges the current branch's open pull request into main with a merge commit, only if GitHub
# reports no conflict and its head is exactly the local commit. Run the full check first.
# The token comes from .env on stdin, so it shows up neither in the output nor in the process list.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="Himkush1414/Millis"
API="https://api.github.com/repos/$REPO/pulls"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
HEAD="$(git rev-parse HEAD)"
[[ "$BRANCH" != main ]] || { echo "on main: nothing to merge"; exit 1; }
[[ -z "$(git status --porcelain --untracked-files=no)" ]] || { echo "uncommitted changes: commit first"; exit 1; }
TOKEN="$(grep -E '^GITHUB_ACCESS_TOKEN=' .env | head -n1 | cut -d= -f2- | tr -d '\r')"
call() { printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -sS -K - -H 'Accept: application/vnd.github+json' "$@"; }
field() { python3 -c 'import json,sys; d=json.load(sys.stdin); d=d[0] if isinstance(d, list) and d else d; print(d.get(sys.argv[1], "") if isinstance(d, dict) else "")' "$1"; }
NUM="$(call "$API?state=open&head=${REPO%%/*}:$BRANCH" | field number)"
[[ -n "$NUM" ]] || { echo "no open pull request for $BRANCH"; exit 1; }
for _ in 1 2 3 4 5 6; do STATE="$(call "$API/$NUM" | field mergeable)"; [[ "$STATE" == None ]] || break; sleep 2; done
[[ "$STATE" == True ]] || { echo "PR $NUM cannot be merged cleanly: mergeable=$STATE"; exit 1; }
call -X PUT "$API/$NUM/merge" -d "{\"merge_method\":\"merge\",\"sha\":\"$HEAD\"}" | field message
