#!/usr/bin/env bash
# Blocks commits/pushes that contain GitHub tokens or the literal token from .env.
# Modes:
#   (default)        scan staged changes (used by the pre-commit hook)
#   --all-tracked    scan every tracked file
#   --range A..B     scan the diff of a commit range
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

# Token-shaped patterns. They need 20+ token characters after the prefix, so
# documentation that merely names a prefix does not trip the check.
PATTERN='(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})'

case "${1:-}" in
  --all-tracked) CONTENT="$(git grep -I -h -e '' -- . 2>/dev/null || true)" ;;
  --range)       CONTENT="$(git diff "${2}" 2>/dev/null)" ;;
  *)             CONTENT="$(git diff --cached --no-color -U0 | grep -E '^\+' || true)" ;;
esac

fail=0
if printf '%s' "$CONTENT" | grep -Eq "$PATTERN"; then
  echo "check-secrets: a GitHub token pattern was found in the changes. Commit blocked." >&2
  fail=1
fi
if [[ -f .env ]]; then
  while IFS='=' read -r key value; do
    value="${value%$'\r'}"
    [[ -z "${key}" || "${key}" == \#* || ${#value} -lt 8 ]] && continue
    if printf '%s' "$CONTENT" | grep -Fq -- "$value"; then
      echo "check-secrets: the value of ${key} from .env appears in the changes. Commit blocked." >&2
      fail=1
    fi
  done < .env
fi
if git diff --cached --name-only 2>/dev/null | grep -Eq '(^|/)\.env($|\.)' ; then
  if git diff --cached --name-only | grep -Ev '\.env\.example$' | grep -Eq '(^|/)\.env($|\.)'; then
    echo "check-secrets: a .env file is staged. Commit blocked." >&2
    fail=1
  fi
fi
exit $fail
