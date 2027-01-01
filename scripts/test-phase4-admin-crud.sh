#!/usr/bin/env bash
# test-phase4-admin-crud.sh — end-to-end test of the Phase 4 admin API
# (storefront hydration & admin CRUD over the API):
#   catalog hydration payload, product CRUD, team rename, demo-catalog reset,
#   coupon CRUD + uniqueness, banner CRUD, storefront review writes.
# Phase 5 hosting auth: the admin API now requires a signed-in admin — this
# suite bootstraps a Super Admin session first (ADMIN_SETUP_TOKEN), and
# restores the seeded first-run staff state on exit so it stays re-runnable.
# Run with the app serving on $BASE (default http://[::1]:3000).
set -uo pipefail
BASE="${BASE:-http://[::1]:3000}"
JAR=/tmp/zt-admin-cookies.txt
PHP=/home/z/my-project/bin/php
APP=/home/z/my-project/ztshop-laravel/zerotwo-shop
TOKEN=$(grep -E '^ADMIN_SETUP_TOKEN=' "$APP/.env" | cut -d= -f2)
PASS=0
FAIL=0
rm -f "$JAR"

reset_staff() {
  ( cd "$APP" && "$PHP" artisan tinker --execute="App\Models\User::where('role','admin')->update(['password'=>Illuminate\Support\Facades\Hash::make(Illuminate\Support\Str::random(24)),'password_set_at'=>null,'admin_status'=>'active']); Illuminate\Support\Facades\DB::table('sessions')->truncate();" >/dev/null 2>&1) 
}
reset_staff

# prime session + XSRF cookie
curl -s -c "$JAR" -o /dev/null "$BASE/"
XSRF=$(grep -P '\tXSRF-TOKEN\t' "$JAR" | awk '{print $NF}')
[ -n "$XSRF" ] || { echo "FAIL: no XSRF cookie"; exit 1; }
XSRF=$(printf '%b' "${XSRF//%/\\x}")

XSRF_OF() { local X=$(grep -P '\tXSRF-TOKEN\t' "$JAR" | awk '{print $NF}'); printf '%b' "${X//%/\\x}"; }
post() { curl -s -b "$JAR" -c "$JAR" -X POST "$BASE$1" \
  -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(XSRF_OF)" -H "Accept: application/json" -d "$2"; }
patch() { curl -s -b "$JAR" -c "$JAR" -X PATCH "$BASE$1" \
  -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(XSRF_OF)" -H "Accept: application/json" -d "$2"; }
del() { curl -s -b "$JAR" -c "$JAR" -X DELETE "$BASE$1" \
  -H "Accept: application/json" -H "X-XSRF-TOKEN: $(XSRF_OF)"; }
get() { curl -s -b "$JAR" "$BASE$1"; }

check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "PASS: $1"; PASS=$((PASS+1)); else echo "FAIL: $1 — expected [$2] got [$3]"; FAIL=$((FAIL+1)); fi
}

echo "== 0. auth: bootstrap a Super Admin session for the guarded admin API =="
B=$(curl -s -b "$JAR" -c "$JAR" -X POST "$BASE/api/auth/bootstrap" \
  -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(XSRF_OF)" -H "Accept: application/json" \
  -d '{"email":"admin@zerotwoshop.com","token":"'"$TOKEN"'","password":"Zt-Setup-2026x"}')
check "bootstrap super admin session" "True" "$(echo "$B" | python3 -c "import json,sys; print(json.load(sys.stdin).get('ok'))")"
rm -f /tmp/zt-anon-jar.txt
curl -s -c /tmp/zt-anon-jar.txt -o /dev/null "$BASE/"
AX=$(grep -P '\tXSRF-TOKEN\t' /tmp/zt-anon-jar.txt | awk '{print $NF}')
check "admin API rejects anonymous calls (401)" "401" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b /tmp/zt-anon-jar.txt -H "X-XSRF-TOKEN: $(printf '%b' "${AX//%/\\x}")" -H 'Content-Type: application/json' -H 'Accept: application/json' -X POST "$BASE/api/admin/products" -d '{}')"

echo "== 1. catalog hydration payload carries every slice the store boots from =="
CAT=$(get /api/catalog)
check "catalog ok" "True" "$(echo "$CAT" | python3 -c "import json,sys; print(json.load(sys.stdin)['ok'])")"
CATCOUNTS=$(echo "$CAT" | python3 -c "
import json,sys
d = json.load(sys.stdin)
print(len(d['products']), len(d['categories']), len(d['coupons']), len(d['banners']), len(d['reviews']), len(d['shipZones']), 'productLimits' in d, 'limits' in d, 'pricing' in d)")
check "catalog slices (60 products, 5 cats, 5 coupons, 5 banners, 10 reviews, 6 zones, limits+pricing present)" \
  "60 5 5 5 10 6 True True True" "$CATCOUNTS"

echo "== 2. product create via API =="
NEW=$(post /api/admin/products '{"slug":"e2e-prod","name":"E2E Test Kit","team":"E2E FC","category":"club","league":"La Liga","type":"Home Kit","basePrice":1499,"isJersey":true,"kit":{"primary":"#e5152c","secondary":"#101014","pattern":"stripes","numberColor":"#ffffff"},"sizes":["S","M","L"],"badge":"NEW","rating":4.5,"reviews":3,"stock":42,"desc":"E2E desc","season":"25/26","discountPct":0,"featured":true}')
check "create ok + canonical id=slug" "e2e-prod" "$(echo "$NEW" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['product']['id'] if d.get('ok') else 'FAIL')")"

echo "== 3. created product is in the hydration payload (storefront serves it) =="
check "hydrated catalog contains e2e-prod" "yes" "$(get /api/catalog | python3 -c "import json,sys; d=json.load(sys.stdin); print('yes' if any(p['id']=='e2e-prod' for p in d['products']) else 'no')")"

echo "== 4. product update (price 1499 → 1999) =="
UPD=$(patch /api/admin/products/e2e-prod '{"name":"E2E Test Kit","team":"E2E FC","category":"club","basePrice":1999,"kit":{"primary":"#e5152c","secondary":"#101014","pattern":"plain"},"sizes":["S","M"],"stock":10,"discountPct":0}')
check "update ok + new price" "1999" "$(echo "$UPD" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['product']['basePrice'] if d.get('ok') else 'FAIL')")"

echo "== 5. validation: unknown category rejected =="
check "unknown category → message" "unknown" "$(post /api/admin/products '{"name":"Nope","team":"T","category":"bogus","basePrice":100,"kit":{"primary":"#111111","secondary":"#ffffff","pattern":"plain"},"sizes":["OS"]}' | python3 -c "import json,sys; d=json.load(sys.stdin); print('unknown' if 'Unknown collection' in (d.get('message','')+d.get('error','')) else 'accepted')")"

echo "== 6. team rename propagates (E2E FC → Renamed FC) =="
REN=$(post /api/admin/catalog/rename-team '{"from":"E2E FC","to":"Renamed FC"}')
check "rename updated=1" "1" "$(echo "$REN" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('updated','FAIL') if d.get('ok') else 'FAIL')")"
check "hydration reflects rename" "Renamed FC" "$(get /api/catalog | python3 -c "import json,sys; d=json.load(sys.stdin); print([p['team'] for p in d['products'] if p['id']=='e2e-prod'][0])")"

echo "== 7. coupon CRUD + uniqueness =="
CO=$(post /api/admin/coupons '{"code":"E2E20","kind":"percent","value":20,"minOrder":1000,"active":true}')
check "coupon create ok" "E2E20" "$(echo "$CO" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['coupon']['code'] if d.get('ok') else 'FAIL')")"
check "duplicate code rejected" "yes" "$(post /api/admin/coupons '{"code":"e2e20","kind":"percent","value":5,"minOrder":0,"active":true}' | python3 -c "import json,sys; d=json.load(sys.stdin); print('yes' if not d.get('ok') and 'already exists' in d.get('error','') else 'no')")"
check "coupon toggle active=false" "False" "$(patch /api/admin/coupons/E2E20 '{"code":"E2E20","kind":"percent","value":20,"minOrder":1000,"active":false}' | python3 -c "import json,sys; print(json.load(sys.stdin)['coupon']['active'])")"
check "coupon delete ok" "True" "$(del /api/admin/coupons/E2E20 | python3 -c "import json,sys; print(json.load(sys.stdin)['ok'])")"

echo "== 8. banner CRUD =="
BN=$(post /api/admin/banners '{"slot":"announcement","title":"E2E banner","active":true}')
BID=$(echo "$BN" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['banner']['id'] if d.get('ok') else 'FAIL')")
check "banner create ok (canonical id b+pk)" "yes" "$(echo "$BID" | grep -q '^b[0-9]*$' && echo yes || echo no)"
check "banner update ok" "E2E banner v2" "$(patch "/api/admin/banners/${BID#b}" '{"slot":"announcement","title":"E2E banner v2","active":true}' | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['banner']['title'] if d.get('ok') else 'FAIL')")"
check "banner delete ok" "True" "$(del "/api/admin/banners/${BID#b}" | python3 -c "import json,sys; print(json.load(sys.stdin)['ok'])")"

echo "== 9. storefront review write + admin delete =="
RV=$(post /api/reviews '{"productId":"ban-odi-25","name":"E2E Tester","rating":5,"title":"E2E","body":"E2E body"}')
RID=$(echo "$RV" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['review']['id'] if d.get('ok') else 'FAIL')")
check "review create ok (canonical id r+pk)" "yes" "$(echo "$RID" | grep -q '^r[0-9]*$' && echo yes || echo no)"
check "review in hydration payload" "yes" "$(get /api/catalog | python3 -c "import json,sys; d=json.load(sys.stdin); print('yes' if any(r['id']=='$RID' for r in d['reviews']) else 'no')")"
check "review delete ok" "True" "$(del "/api/reviews/$RID" | python3 -c "import json,sys; print(json.load(sys.stdin)['ok'])")"

echo "== 10. demo-catalog reset restores the shipped dataset =="
RS=$(post /api/admin/catalog/reset '{}')
check "reset ok" "True" "$(echo "$RS" | python3 -c "import json,sys; print(json.load(sys.stdin)['ok'])")"
check "reset: non-demo product removed" "no" "$(echo "$RS" | python3 -c "import json,sys; d=json.load(sys.stdin); print('yes' if any(p['id']=='e2e-prod' for p in d['products']) else 'no')")"
check "reset: 60 demo products back" "60" "$(echo "$RS" | python3 -c "import json,sys; print(len(json.load(sys.stdin)['products']))")"
check "reset: edited demo row restored (barca stock 156)" "156" "$(echo "$RS" | python3 -c "import json,sys; d=json.load(sys.stdin); print([p['stock'] for p in d['products'] if p['id']=='barca-home-25'][0])")"

echo "== 11. teardown: logout + restore seeded first-run state =="
curl -s -b "$JAR" -c "$JAR" -X POST "$BASE/api/auth/logout" \
  -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $(XSRF_OF)" -H "Accept: application/json" -d '{}' >/dev/null
check "session destroyed after logout" "401" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" -H 'Accept: application/json' "$BASE/api/auth/staff")"
reset_staff

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] || exit 1
