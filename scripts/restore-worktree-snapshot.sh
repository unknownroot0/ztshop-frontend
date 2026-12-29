#!/bin/bash
# Rehydrate THIS worktree's development environment from the GitHub snapshot
# branch "snapshot/worktree-full" (created by scripts/export-worktree-snapshot.sh):
# vendor/ + node_modules/ + seeded demo sqlite db + built frontend assets,
# then recreate .env (APP_KEY) and start the dev server on :3000.
#
# Runs in ~1 minute instead of a full composer/npm rebuild. Safe to re-run at
# any time; it never touches source files — only dependency paths. If the
# snapshot commit's base differs from HEAD, migrate/build re-run automatically.
#
# NOTE: when the whole worktree is missing, run the self-sufficient copy at
# /home/z/my-project/scripts/restore-worktree-snapshot.sh instead (it can
# recreate the worktree itself).
set -e

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APPDIR="zerotwo-shop"
APP="$REPO_ROOT/$APPDIR"
BRANCH="snapshot/worktree-full"
PHP=/home/z/my-project/bin/php
export PATH="/home/z/my-project/bin:$PATH"

cd "$REPO_ROOT"

# 1. Locate the snapshot: local ref first (offline), else a shallow fetch.
SRC=""
if git cat-file -e "refs/heads/$BRANCH^{tree}" 2>/dev/null; then
  SRC="refs/heads/$BRANCH"
elif git fetch --depth=1 origin "refs/heads/$BRANCH:refs/remotes/origin/$BRANCH" 2>/dev/null; then
  SRC="origin/$BRANCH"
fi
if [ -z "$SRC" ]; then
  echo "!! snapshot branch $BRANCH not available — falling back to full rebuild"
  exec bash "$REPO_ROOT/../scripts/rebuild-laravel-env.sh"
fi

# 2. Extract dependency paths from the snapshot (source files come from git).
echo "== extracting vendor/ + node_modules/ from $SRC =="
git restore --source="$SRC" --overlay -- "$APPDIR/vendor" "$APPDIR/node_modules"
if git cat-file -e "$SRC:$APPDIR/public/build" 2>/dev/null; then
  git restore --source="$SRC" --overlay -- "$APPDIR/public/build"
fi
if git cat-file -e "$SRC:$APPDIR/database/database.sqlite" 2>/dev/null; then
  git restore --source="$SRC" --overlay -- "$APPDIR/database/database.sqlite"
fi

# 3. .env (never stored in the snapshot) + freshness check.
BASE="$(git log -1 --format=%s "$SRC" | sed -n 's/.*@ \([0-9a-f]\{10\}\).*/\1/p')"
HEADSHA="$(git rev-parse --short=10 HEAD)"

if [ ! -f "$APP/.env" ]; then
  cp "$APP/.env.example" "$APP/.env"
  (cd "$APP" && "$PHP" artisan key:generate --force >/dev/null 2>&1)
fi
if [ "$BASE" != "$HEADSHA" ]; then
  echo "== snapshot base $BASE != HEAD $HEADSHA — re-running migrate/build =="
  (cd "$APP" && mkdir -p database && touch database/database.sqlite \
    && "$PHP" artisan migrate --seed --force 2>&1 | tail -1)
  (cd "$APP" && npm run build 2>&1 | tail -1) || true
fi

# 4. Dev server on :3000 (dual-stack, same as rebuild-laravel-env.sh).
pkill -f "artisan serve" 2>/dev/null || true
sleep 1
cd "$APP"
setsid nohup "$PHP" artisan serve --host="[::]" --port=3000 > /tmp/laravel-serve.log 2>&1 < /dev/null &
sleep 4
printf "local check: %s\n" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 8 http://127.0.0.1:3000/)"
echo "DONE — environment restored from snapshot (base $BASE, HEAD $HEADSHA)."
echo "If anything is broken, full fallback: bash /home/z/my-project/scripts/rebuild-laravel-env.sh"
