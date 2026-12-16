#!/usr/bin/env sh
# GIT_ASKPASS helper used only by scripts/push.sh.
# It holds no secret: it answers git's prompts from environment variables
# that push.sh sets for a single git invocation.
case "$1" in
  Username*) printf '%s\n' "${MILLIS_GIT_USER:-Himkush1414}" ;;
  *)         printf '%s\n' "${GITHUB_ACCESS_TOKEN:?GITHUB_ACCESS_TOKEN not set}" ;;
esac
