#!/usr/bin/env bash
# test-phase5-auth.sh — end-to-end test of the server-side admin authentication:
#   guarded admin pages/API, first-run ADMIN_SETUP_TOKEN bootstrap (super admin
#   claims his own password), super-admin-issued staff passwords (with forced
#   change at next sign-in), suspension, rate limiting, own-password change.
# Re-runnable: resets every staff account back to the seeded first-run state
# at the start AND at the end (unusable random passwords, password_set_at NULL).
# Run with the app serving on $BASE (default http://[::1]:3000).
set -uo pipefail
BASE="${BASE:-http://[::1]:3000}"
PHP=/home/z/my-project/bin/php
APP=/home/z/my-project/ztshop-laravel/zerotwo-shop
TOKEN=$(grep -E '^ADMIN_SETUP_TOKEN=' "$APP/.env" | cut -d= -f2)
ADMIN_PASS='Zt-Setup-2026x'   # super admin password claimed in step 3
PASS=0; FAIL=0

reset_staff() {
  ( cd "$APP" && "$PHP" artisan tinker --execute="App\Models\User::where('role','admin')->update(['password'=>Illuminate\Support\Facades\Hash::make(Illuminate\Support\Str::random(24)),'password_set_at'=>null,'admin_status'=>'active']); Illuminate\Support\Facades\DB::table('sessions')->truncate();" >/dev/null 2>&1) 
}

new_jar() { # prime a cookie jar + return the decoded XSRF token via stdout
  local JAR="$1"
  rm -f "$JAR"
  curl -s -c "$JAR" -o /dev/null "$BASE/admin/login"
  local X=$(grep -P '\tXSRF-TOKEN\t' "$JAR" | awk '{print $NF}')
  printf '%b' "${X//%/\\x}"
}

xsrf_of() { # jar — decode the CURRENT XSRF-TOKEN cookie (rotates on session regenerate)
  local X=$(grep -P '\tXSRF-TOKEN\t' "$1" | awk '{print $NF}')
  printf '%b' "${X//%/\\x}"
}

post_as() { # jar path body — XSRF token is re-read from the jar on every call
  curl -s -b "$1" -c "$1" -X POST "$BASE$2" -H "Content-Type: application/json" \
    -H "X-XSRF-TOKEN: $(xsrf_of "$1")" -H "Accept: application/json" -d "$3"
}
get_as() { # jar path
  curl -s -b "$1" "$BASE$2" -H "Accept: application/json"
}
loc_of() { # jar path — the Location header of a redirect
  curl -sI -b "$1" "$BASE$2" | grep -i '^location:' | awk '{print $2}' | tr -d '\r'
}

check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "PASS: $1"; PASS=$((PASS+1)); else echo "FAIL: $1 — expected [$2] got [$3]"; FAIL=$((FAIL+1)); fi
}

echo "== 0. reset staff to seeded first-run state (no password claimed yet) =="
reset_staff

echo "== 1. the console is locked without a session =="
rm -f /tmp/zt-janon.txt
curl -s -c /tmp/zt-janon.txt -o /dev/null "$BASE/admin/login"
check "admin API without session → 401 JSON" "401" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-janon.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-janon.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/admin/products" -d '{}')"
check "GET /admin redirect target is the admin login" "yes" \
  "$(L=$(curl -sI "$BASE/admin" | grep -i '^location:' | awk '{print $2}' | tr -d '\r'); case "$L" in */admin/login) echo yes;; *) echo "no ($L)";; esac)"
check "login page itself is public" "200" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/admin/login")"

echo "== 2. first-run discovery (public, no secrets) =="
XS=$(new_jar /tmp/zt-j0.txt)
BE=$(get_as /tmp/zt-j0.txt /api/auth/bootstrap-emails)
check "super admin email listed" "admin@zerotwoshop.com" \
  "$(echo "$BE" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['emails'][0] if d.get('emails') else 'NONE')")"
check "token reports configured" "True" "$(echo "$BE" | python3 -c "import json,sys; print(json.load(sys.stdin).get('tokenConfigured', False))")"

echo "== 3. bootstrap: the Super Admin claims the console =="
XS0=$(new_jar /tmp/zt-jsuper.txt)
check "wrong token rejected" "Setup token does not match ADMIN_SETUP_TOKEN." \
  "$(post_as /tmp/zt-jsuper.txt /api/auth/bootstrap '{"email":"admin@zerotwoshop.com","token":"wrong-token","password":"'"$ADMIN_PASS"'"}' | python3 -c "import json,sys; print(json.load(sys.stdin)['errors']['token'][0])")"
check "weak password rejected (min 10 + letters + numbers)" "no" \
  "$(post_as /tmp/zt-jsuper.txt /api/auth/bootstrap '{"email":"admin@zerotwoshop.com","token":"'"$TOKEN"'","password":"short1"}' | python3 -c "import json,sys; print('yes' if json.load(sys.stdin).get('ok') else 'no')")"
check "non-super-admin email rejected" "no" \
  "$(post_as /tmp/zt-jsuper.txt /api/auth/bootstrap '{"email":"viewer@zerotwoshop.com","token":"'"$TOKEN"'","password":"'"$ADMIN_PASS"'"}' | python3 -c "import json,sys; print('yes' if json.load(sys.stdin).get('ok') else 'no')")"
B=$(post_as /tmp/zt-jsuper.txt /api/auth/bootstrap '{"email":"admin@zerotwoshop.com","token":"'"$TOKEN"'","password":"'"$ADMIN_PASS"'"}')
check "bootstrap ok" "True" "$(echo "$B" | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
check "bootstrap signs the super admin in (mustSetPassword false)" "False" \
  "$(echo "$B" | python3 -c "import json,sys; print(json.load(sys.stdin)['user']['mustSetPassword'])")"
check "second bootstrap attempt now blocked (409)" "409" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jsuper.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-jsuper.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/bootstrap" -d '{"email":"admin@zerotwoshop.com","token":"'"$TOKEN"'","password":"'"$ADMIN_PASS"'"}')"
check "admin console opens for the super admin (200)" "200" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jsuper.txt "$BASE/admin")"

echo "== 4. staff roster (super admin only) =="
ST=$(get_as /tmp/zt-jsuper.txt /api/auth/staff)
check "7 admin rows" "7" "$(echo "$ST" | python3 -c "import json,sys; print(len(json.load(sys.stdin)['staff']))")"
check "super admin password claimed" "True" "$(echo "$ST" | python3 -c "import json,sys; d=json.load(sys.stdin); print([s['passwordSet'] for s in d['staff'] if s['adminRole']=='super_admin'][0])")"
check "other admins still locked" "0" "$(echo "$ST" | python3 -c "import json,sys; d=json.load(sys.stdin); print(sum(1 for s in d['staff'] if s['adminRole']!='super_admin' and s['passwordSet']))")"
echo "== 5. super admin issues a password to the store manager =="
MID=$(echo "$ST" | python3 -c "import json,sys; d=json.load(sys.stdin); print([s['id'] for s in d['staff'] if s['adminRole']=='store_manager'][0])")
check "self-password via staff endpoint rejected (422)" "422" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jsuper.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-jsuper.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/staff/1/password" -d '{"password":"Whatever-123"}')"
SP=$(post_as /tmp/zt-jsuper.txt "/api/auth/staff/$MID/password" '{"password":"Mgr-Temp-2026","must_change":false}')
check "manager password set (passwordSet true)" "True" "$(echo "$SP" | python3 -c "import json,sys; print(json.load(sys.stdin)['staff']['passwordSet'])")"

XM=$(new_jar /tmp/zt-jmgr.txt)
LM=$(post_as /tmp/zt-jmgr.txt /api/auth/login '{"email":"manager@zerotwoshop.com","password":"Mgr-Temp-2026"}')
check "manager signs in with the issued password" "True" "$(echo "$LM" | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
check "manager does not need a password change" "False" "$(echo "$LM" | python3 -c "import json,sys; print(json.load(sys.stdin)['mustSetPassword'])")"
check "staff endpoint refused for an authenticated non-super admin (403)" "403" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jmgr.txt -H 'Accept: application/json' "$BASE/api/auth/staff")"

echo "== 6. forced password change at next sign-in =="
PMID=$(echo "$ST" | python3 -c "import json,sys; d=json.load(sys.stdin); print([s['id'] for s in d['staff'] if s['adminRole']=='product_manager'][0])")
post_as /tmp/zt-jsuper.txt "/api/auth/staff/$PMID/password" '{"password":"Pm-Temp-2026","must_change":true}' >/dev/null
XP=$(new_jar /tmp/zt-jpm.txt)
LP=$(post_as /tmp/zt-jpm.txt /api/auth/login '{"email":"catalog@zerotwoshop.com","password":"Pm-Temp-2026"}')
check "product manager signs in with temp password" "True" "$(echo "$LP" | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
check "mustSetPassword true" "True" "$(echo "$LP" | python3 -c "import json,sys; print(json.load(sys.stdin)['mustSetPassword'])")"
check "admin API blocked until own password is set (409)" "409" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jpm.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-jpm.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/admin/products" -d '{}')"
check "GET /admin redirects to the setup screen" "yes" \
  "$(L=$(loc_of /tmp/zt-jpm.txt /admin); case "$L" in */admin/setup-password) echo yes;; *) echo "no ($L)";; esac)"
OP=$(post_as /tmp/zt-jpm.txt /api/auth/password '{"password":"Pm-Own-2026x"}')
check "own password set" "True" "$(echo "$OP" | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
check "admin API unblocked (403 = role, no longer 409)" "403" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jpm.txt -H 'Accept: application/json' "$BASE/api/auth/staff")"
check "changing own password again now needs the current one (422)" "422" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jpm.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-jpm.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/password" -d '{"password":"Pm-Own-9999z"}')"

echo "== 7. wrong credentials + rate limiting =="
XJ=/tmp/zt-jthr.txt
new_jar "$XJ" >/dev/null
check "wrong password rejected (422)" "422" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b "$XJ" -c "$XJ" -H "X-XSRF-TOKEN: $(xsrf_of "$XJ")" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/login" -d '{"email":"admin@zerotwoshop.com","password":"not-the-password"}')"
for i in 2 3 4 5 6; do
  curl -s -o /dev/null -b "$XJ" -c "$XJ" -H "X-XSRF-TOKEN: $(xsrf_of "$XJ")" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/login" -d '{"email":"admin@zerotwoshop.com","password":"not-the-password"}'
done
check "6th consecutive failure throttled (429)" "429" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b "$XJ" -H "X-XSRF-TOKEN: $(xsrf_of "$XJ")" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/login" -d '{"email":"admin@zerotwoshop.com","password":"not-the-password"}')"
sleep 61  # decay window
check "after decay the correct password still works" "True" \
  "$(post_as "$XJ" /api/auth/login '{"email":"admin@zerotwoshop.com","password":"'"$ADMIN_PASS"'"}' | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"

echo "== 8. suspension blocks sign-in =="
( cd "$APP" && "$PHP" artisan tinker --execute="App\Models\User::where('email','support@zerotwoshop.com')->update(['password'=>Illuminate\Support\Facades\Hash::make('Known-2026x'),'admin_status'=>'suspended']);" >/dev/null 2>&1 )
XSUP=$(new_jar /tmp/zt-jsusp.txt)
check "suspended admin refused at login (403)" "403" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jsusp.txt -H "X-XSRF-TOKEN: $(xsrf_of /tmp/zt-jsusp.txt)" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/auth/login" -d '{"email":"support@zerotwoshop.com","password":"Known-2026x"}')"
"$PHP" artisan tinker --execute="App\Models\User::where('email','support@zerotwoshop.com')->update(['admin_status'=>'active']);" >/dev/null 2>&1

echo "== 9. logout destroys the session =="
check "logout ok" "True" "$(post_as /tmp/zt-jsuper.txt /api/auth/logout '{}' | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
check "staff endpoint after logout → 401" "401" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-jsuper.txt -H 'Accept: application/json' "$BASE/api/auth/staff")"

echo "== 10. restore seeded first-run state =="
reset_staff
BE2=$(curl -s "$BASE/api/auth/bootstrap-emails")
check "needsBootstrap back to true (complete=false)" "False" "$(echo "$BE2" | python3 -c "import json,sys; print(json.load(sys.stdin).get('complete', True))")"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] || exit 1
