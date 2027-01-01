#!/usr/bin/env bash
# test-phase4-api.sh — end-to-end test of the Phase 4 storefront API:
# catalog hydration, enforced add-to-cart, authoritative validate, and
# server-side order placement (valid + limit-bypassing payloads).
set -uo pipefail
BASE="${BASE:-http://[::1]:3000}"
JAR=/tmp/zt-cookies.txt
rm -f "$JAR"

# 1) prime session + XSRF cookie
curl -s -c "$JAR" -o /dev/null "$BASE/"
XSRF=$(grep -P '\tXSRF-TOKEN\t' "$JAR" | awk '{print $NF}')
[ -n "$XSRF" ] || { echo "FAIL: no XSRF cookie"; exit 1; }
XSRF=$(printf '%b' "${XSRF//%/\\x}")

post() { # path json
  curl -s -b "$JAR" -c "$JAR" -X POST "$BASE$1" \
    -H "Content-Type: application/json" -H "X-XSRF-TOKEN: $XSRF" -H "Accept: application/json" -d "$2"
}

echo "== 1. enforced add-to-cart: 6 units of barca-home-25 (maxPerOrder=5) =="
post /api/cart/items '{"productId":"barca-home-25","size":"M","version":"fan","qty":6}' | head -c 220; echo

echo "== 2. validate the server cart (1 unit now, but cap = 5/order, 20 total) =="
post /api/cart/validate '{"cart":[{"productId":"barca-home-25","size":"M","version":"fan","qty":1}]}' | head -c 220; echo

echo "== 3. PLACE ORDER — valid (2 units, ZT10 coupon, Dhaka zone) =="
post /api/orders '{"email":"buyer@example.com","items":[{"productId":"barca-home-25","size":"M","version":"fan","qty":2,"customName":"RAKIB","customNumber":"07"}],"address":{"name":"Rahim Uddin","phone":"01712345678","line1":"House 12, Road 5","area":"Dhanmondi","city":"Dhaka","postcode":"1209"},"payment":"cod","coupon":"ZT10","zone":"Inside Dhaka","notes":"Please fold the jersey."}' | head -c 700; echo

echo "== 4. PLACE ORDER — bypass attempt: 25 units (server must 422) =="
post /api/orders '{"email":"buyer@example.com","items":[{"productId":"barca-home-25","size":"M","version":"fan","qty":25}],"address":{"name":"X","phone":"01712345678","line1":"Y","area":"Z","city":"Dhaka","postcode":"1209"},"payment":"cod"}' | head -c 600; echo

echo "== 5. invalid coupon (server message parity) =="
post /api/orders '{"email":"buyer@example.com","items":[{"productId":"barca-home-25","size":"M","version":"fan","qty":1}],"address":{"name":"X","phone":"01712345678","line1":"Y","area":"Z","city":"Dhaka","postcode":"1209"},"payment":"cod","coupon":"NOPE"}' | head -c 200; echo

echo "== 6. orders index =="
curl -s -b "$JAR" "$BASE/api/orders" | head -c 260; echo
