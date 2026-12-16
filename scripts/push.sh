#!/usr/bin/env bash
# Push the current branch to origin using the token stored in .env.
# The token is never written to the remote URL, .git/config, or output.
# Usage: scripts/push.sh [extra git push args]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "push.sh: .env not found (copy .env.example to .env and fill GITHUB_ACCESS_TOKEN)" >&2
  exit 1
fi
if ! git check-ignore -q .env; then
  echo "push.sh: refusing to run, .env is not git-ignored" >&2
  exit 1
fi

# Read only the one variable we need, without sourcing the file.
TOKEN="$(grep -E '^GITHUB_ACCESS_TOKEN=' .env | head -n1 | cut -d= -f2- | tr -d '\r' || true)"
if [[ -z "$TOKEN" ]]; then
  echo "push.sh: GITHUB_ACCESS_TOKEN is empty in .env" >&2
  exit 1
fi

# Run the secret scan on everything that is about to be pushed.
"$ROOT/scripts/check-secrets.sh" --range "@{u}..HEAD" 2>/dev/null || "$ROOT/scripts/check-secrets.sh" --all-tracked

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
chmod +x "$ROOT/scripts/git-askpass.sh"

GITHUB_ACCESS_TOKEN="$TOKEN" \
MILLIS_GIT_USER="Himkush1414" \
GIT_ASKPASS="$ROOT/scripts/git-askpass.sh" \
GIT_TERMINAL_PROMPT=0 \
  git -c credential.helper= push -u origin "$BRANCH" "$@" 2>&1 | sed -E 's/(github_pat_|gh[pousr]_)[A-Za-z0-9_]+/\1***REDACTED***/g'
exit "${PIPESTATUS[0]}"
