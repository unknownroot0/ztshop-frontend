#!/bin/bash
# Export the current feat/laravel-inertia worktree — INCLUDING vendor/ and
# node_modules/ — to the GitHub branch "snapshot/worktree-full".
#
# Why: a recycled dev sandbox normally needs composer install + npm ci +
# migrate + build (~3-4 min). Restoring from the snapshot branch takes ~1 min
# (scripts/restore-worktree-snapshot.sh).
#
# How it works (plumbing only — the live worktree and index are never touched):
#   1. build a TEMP index (GIT_INDEX_FILE) holding every file, ignored or not
#   2. stage 1 commit: everything except node_modules -> pushed first (small)
#   3. stage 2 commit: + node_modules                 -> pushed incrementally
#   4. publish the local ref refs/heads/snapshot/worktree-full
#
# The snapshot commit message carries the base commit it was taken from, so
# the restore script knows whether migrate/build need to re-run.
#
# Excluded on purpose (regenerated locally / never versioned):
#   .env, public/hot, storage/logs, node_modules caches, and any file over
#   90 MB (GitHub rejects blobs above 100 MB).
#
# When the project ships, delete the branch:
#   git push origin --delete snapshot/worktree-full
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APPDIR="zerotwo-shop"
BRANCH="snapshot/worktree-full"
STAMP="$(date -u '+%Y-%m-%d %H:%M UTC')"
BASE="$(git -C "$REPO_ROOT" rev-parse --short=10 HEAD)"

cd "$REPO_ROOT"
git config http.postBuffer 524288000

EXCLUDES=(
  ":(exclude)$APPDIR/.env"
  ":(exclude)$APPDIR/public/hot"
  ":(exclude)$APPDIR/storage/logs"
  ":(exclude)$APPDIR/node_modules/.cache"
  ":(exclude)$APPDIR/node_modules/.vite"
)

# GitHub hard limit: no blob over 100 MB — exclude anything close to it.
BIG="$(find "$APPDIR/vendor" "$APPDIR/node_modules" -type f -size +90M 2>/dev/null | head -10 || true)"
if [ -n "$BIG" ]; then
  echo "Excluding files over GitHub's 100 MB blob limit:"
  echo "$BIG"
  while IFS= read -r f; do EXCLUDES+=(":(exclude)$f"); done <<< "$BIG"
fi

INDEX="$(mktemp)"
trap 'rm -f "$INDEX"' EXIT
export GIT_INDEX_FILE="$INDEX"
git read-tree --empty

# Stage 1 — whole worktree except node_modules (vendor, lockfiles, docs, the
# seeded demo sqlite db, built frontend assets, scripts, README).
git add -A -f -- . "${EXCLUDES[@]}" ":(exclude)$APPDIR/node_modules"
T1="$(git write-tree)"
C1="$(git commit-tree "$T1" -m "snapshot: worktree + vendor/ (no node_modules) @ $BASE — $STAMP")"

# Stage 2 — add node_modules on top of stage 1.
git add -f -- "$APPDIR/node_modules" "${EXCLUDES[@]}"
T2="$(git write-tree)"
C2="$(git commit-tree "$T2" -p "$C1" -m "snapshot: full worktree (+node_modules) @ $BASE — $STAMP")"
unset GIT_INDEX_FILE

# Publish: vendor pack first (usable on its own), then the node_modules delta.
# SKIP_PUSH=1 refreshes only the LOCAL ref (offline) — used between commits so
# a recycled sandbox can still restore the latest state without credentials.
git update-ref "refs/heads/$BRANCH" "$C1"
if [ "${SKIP_PUSH:-0}" = "1" ]; then
  git update-ref "refs/heads/$BRANCH" "$C2"
  echo "Local snapshot updated: $BRANCH = $(git rev-parse --short=10 "$BRANCH") (base $BASE) — not pushed (SKIP_PUSH=1)"
  exit 0
fi
git push --force origin "refs/heads/$BRANCH"
git update-ref "refs/heads/$BRANCH" "$C2"
git push --force origin "refs/heads/$BRANCH"

REMOTE_SHA="$(git ls-remote origin "refs/heads/$BRANCH" | cut -f1)"
echo "Published origin/$BRANCH = ${REMOTE_SHA:0:10} (base $BASE)"
echo "Delete it when the project ships: git push origin --delete $BRANCH"
