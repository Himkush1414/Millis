#!/usr/bin/env bash
# Runs a command in a copy of this project on the Linux disk. Under WSL a Windows drive is many
# times slower for thousands of small files, and Metro does not notice edits on it.
#   scripts/fast.sh scripts/check.sh --full
# The copy never holds .env or .git. It is disposable: delete ~/.millis-check at any time.
set -euo pipefail
cd "$(dirname "$0")/.."
WORK="${MILLIS_CACHE:-$HOME/.millis-check}/work"; mkdir -p "$WORK"
rsync -a --delete --exclude=/node_modules --exclude=/.git --exclude='/.env' --exclude=/.expo --exclude=/dist --exclude=/dist-android --include=/docs/ '--include=/docs/store/***' '--include=/docs/privacy/***' '--exclude=/docs/*' ./ "$WORK/"
# Packages are copied only when the lock file changed, eight folders at a time: one by one, the
# Windows drive takes minutes. Folders that are gone from the original go from the copy first.
if ! cmp -s package-lock.json "$WORK/node_modules/.millis-lock"; then
  mkdir -p "$WORK/node_modules"; rm -f "$WORK/node_modules/.millis-lock"
  comm -13 <(ls -A node_modules | sort) <(ls -A "$WORK/node_modules" | sort) | while IFS= read -r gone; do rm -rf -- "${WORK:?}/node_modules/${gone:?}"; done
  find node_modules -mindepth 1 -maxdepth 1 -printf '%f\0' | xargs -0 -P 8 -I{} rsync -a --delete "node_modules/{}" "$WORK/node_modules/"
  cp package-lock.json "$WORK/node_modules/.millis-lock"
fi
[[ $# -gt 0 ]] || exit 0
cd "$WORK" && exec "$@"
