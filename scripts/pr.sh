#!/usr/bin/env bash
# Opens the pull request for the current branch into main, or updates it if it is open.
# Never merges. The token comes from .env and is passed to curl on stdin, so it shows up
# neither in the output nor in the process list.
# Usage: scripts/pr.sh "Title" path/to/body.md   (PR_BRANCH=name for another branch)
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="Himkush1414/Millis"
API="https://api.github.com/repos/$REPO/pulls"
BRANCH="${PR_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}"
TOKEN="$(grep -E '^GITHUB_ACCESS_TOKEN=' .env | head -n1 | cut -d= -f2- | tr -d '\r')"
call() { printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -sS -K - -H 'Accept: application/vnd.github+json' "$@"; }

BODY="$(TITLE="$1" BRANCH="$BRANCH" python3 -c 'import json,os,sys; print(json.dumps({"title": os.environ["TITLE"], "head": os.environ["BRANCH"], "base": "main", "body": open(sys.argv[1]).read()}))' "$2")"
NUM="$(call "$API?state=open&head=${REPO%%/*}:$BRANCH" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d[0]["number"] if isinstance(d, list) and d else "")')"
if [[ -n "$NUM" ]]; then OUT="$(call -X PATCH "$API/$NUM" -d "$BODY")"; else OUT="$(call -X POST "$API" -d "$BODY")"; fi
printf '%s' "$OUT" | BRANCH="$BRANCH" REPO="$REPO" python3 -c '
import json, os, sys
d = json.load(sys.stdin)
if d.get("html_url"):
    print(d["html_url"], d["state"])
else:
    print("could not open the PR:", d.get("message"))
    print("https://github.com/%s/compare/main...%s?expand=1" % (os.environ["REPO"], os.environ["BRANCH"]))
    sys.exit(1)'
