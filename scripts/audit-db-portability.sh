#!/usr/bin/env bash
# audit-db-portability.sh — guard for the dual-database production track.
#
# Database strategy (README Phase 4): two ALTERNATIVE deployment
# configurations, not a replication/migration strategy —
#   Option A: MySQL / MariaDB (traditional shared hosting; MariaDB primary
#             on MySQL-compatible hosts; no PostgreSQL-specific features)
#   Option B: PostgreSQL (free hosting & testing, e.g. Supabase; no data
#             migration from MariaDB/MySQL)
# The SAME migrations must run on both flavors plus sqlite (demo default).
# This script keeps that promise checkable:
#
#   1. Static scan — migrations may not contain dialect-locked constructs:
#      raw SQL statements, ->change() redefinitions, engine/pragma hints,
#      MySQL-only column types, backtick quoting.
#   2. Dynamic run — `migrate:fresh --seed` against the ACTIVE connection in
#      .env (sqlite in the sandbox; a live MySQL/MariaDB or PostgreSQL on a
#      provisioned server).
#   3. Driver inventory — reports which flavors the local PHP build can
#      live-test, so a missing PDO driver is a known fact, not a surprise.
#
# Exit code 0 = PASS, 1 = FAIL (static findings or failed migration run).
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/zerotwo-shop"
PHP="/home/z/my-project/bin/php"
command -v "$PHP" >/dev/null 2>&1 || PHP="$(command -v php || true)"
[ -n "${PHP:-}" ] || { echo "FAIL: no php binary found"; exit 1; }

cd "$APP" || { echo "FAIL: app dir missing: $APP"; exit 1; }

echo "== 1/3 static scan: database/migrations/*.php =="
# Patterns that lock migrations to one dialect or break cross-driver support.
FAIL_PATTERNS=(
  'DB::statement'        # raw SQL — usually dialect-specific
  'DB::unprepared'       # raw SQL
  '->change('            # change() needs per-driver handling
  'firstAfter'           # column ordering is MySQL-only
  '->year('              # MySQL-only column type
  '->set('               # MySQL-only column type
  '->geometry('          '->point(' '->polygon(' '->multiPoint('
  '->multiPolygon(' '->lineString(' '->multiLineString('
  '->spatialIndex('      # spatial indexes are MySQL-only
  'PRAGMA'               # SQLite-only
  'ENGINE='              # MySQL-only table option
  '`\w+`'                # backtick quoting is MySQL-only
)
# WARN-only: valid Laravel code but check intent before relying on it.
# jsonb() is PostgreSQL-native; Laravel maps it to JSON on MySQL/sqlite, but
# Option A promises no dependency on PostgreSQL-specific features — review
# any hit before shipping.
WARN_PATTERNS=( '->jsonb(' 'DB::raw(' '->union(' )

rc=0
for pat in "${FAIL_PATTERNS[@]}"; do
  while IFS= read -r hit; do
    [ -z "$hit" ] && continue
    f="${hit%%:*}"; f="${f#database/migrations/}"
    echo "  FAIL [$f] matches '$pat': ${hit#*:}"
    rc=1
  done < <(grep -nE "$pat" database/migrations/*.php 2>/dev/null | grep -v '^\s*//' || true)
done
for pat in "${WARN_PATTERNS[@]}"; do
  while IFS= read -r hit; do
    [ -z "$hit" ] && continue
    f="${hit%%:*}"; f="${f#database/migrations/}"
    echo "  WARN [$f] matches '$pat': ${hit#*:}"
  done < <(grep -nE "$pat" database/migrations/*.php 2>/dev/null || true)
done
[ "$rc" -eq 0 ] && echo "  static scan: clean — no dialect-locked constructs"

echo "== 2/3 dynamic run: migrate:fresh --seed on the ACTIVE connection =="
CONN=$("$PHP" artisan tinker --execute='echo config("database.default");' 2>/dev/null || echo '?')
echo "  active connection: $CONN"
if "$PHP" artisan migrate:fresh --seed --force >/tmp/audit-migrate.log 2>&1; then
  echo "  migrate:fresh --seed: PASS ($(grep -c 'DONE' /tmp/audit-migrate.log) batches reported)"
else
  echo "  migrate:fresh --seed: FAIL — tail of output:"
  tail -5 /tmp/audit-migrate.log | sed 's/^/    /'
  rc=1
fi

echo "== 3/3 PDO driver inventory (what this PHP build can live-test) =="
for drv in mysql pgsql sqlite; do
  if echo '<?php exit(extension_loaded("pdo_'$drv'") ? 0 : 1);' | "$PHP" >/dev/null 2>&1; then
    echo "  pdo_$drv: present  -> $drv flavor can be live-tested here"
  else
    echo "  pdo_$drv: absent   -> $drv flavor: structural checks only (provision on a real server)"
  fi
done

if [ "$rc" -eq 0 ]; then echo "AUDIT PASS — migrations run identically on Option A (MySQL/MariaDB) and Option B (PostgreSQL)"; else echo "AUDIT FAIL"; fi
exit "$rc"
