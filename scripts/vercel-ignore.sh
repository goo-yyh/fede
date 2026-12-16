#!/bin/sh
# Vercel skips a deployment on status 0.
[ "$VERCEL_GIT_COMMIT_REF" = main ] || exit 0
base=$VERCEL_GIT_PREVIOUS_SHA
[ -n "$base" ] && git cat-file -e "$base^{commit}" 2>/dev/null || exit 1
git diff --quiet "$base" HEAD -- . ':(exclude)AGENTS.md' ':(exclude)README.md' ':(exclude)specs/**' ':(exclude)editorial/**' ':(exclude)tests/**' ':(exclude).agents/**' ':(exclude).github/**' || exit 1
echo 'Skipping documentation or test-only changes.'
exit 0
