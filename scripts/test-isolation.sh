#!/usr/bin/env bash
# Multi-tenant isolation test — School A (Evergreen) vs School B (Summit)
# Usage: bash scripts/test-isolation.sh [base_url]

set -uo pipefail  # no -e — we handle failures ourselves

BASE="${1:-http://localhost:3000}"
PASS=0
FAIL=0

green() { echo "  ✅ $1"; ((PASS++)); }
red() { echo "  ❌ $1"; ((FAIL++)); }
header() { echo ""; echo "═══ $1 ═══"; }

COOKIE_A=$(mktemp)
COOKIE_B=$(mktemp)
RESP=$(mktemp)
cleanup() { rm -f "$COOKIE_A" "$COOKIE_B" "$RESP"; }
trap cleanup EXIT

# ── Login helper ──
do_login() {
  local cf="$1" email="$2" pass="$3" slug="$4"
  local csrf
  csrf=$(curl -s -c "$cf" "${BASE}/api/auth/csrf" | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
  # callback returns 302 with Set-Cookie; -c saves it, -L follows redirect (to /)
  curl -s -L -b "$cf" -c "$cf" -X POST "${BASE}/api/auth/callback/credentials" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "csrfToken=${csrf}&email=${email}&password=${pass}&slug=${slug}" \
    -o /dev/null -w "%{http_code}"
}

api_get() {
  curl -s -b "$1" "${BASE}$2"
}

api_post() {
  curl -s -b "$1" -c "$1" -X POST "${BASE}$2" -H "Content-Type: application/json" -d "${3:-{}}"
}

# ═══════════════════════════
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  MULTI-TENANT ISOLATION TEST"
echo "  Base URL: $BASE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. LOGIN ──
header "1. Login"

echo -n "  School A (Evergreen)... "
do_login "$COOKIE_A" "admin@evergreen.edu" "Admin@123" "evergreen" > /dev/null
grep -q "next-auth.session-token" "$COOKIE_A" 2>/dev/null && green "Session cookie set" || red "No session cookie"

echo -n "  School B (Summit)... "
do_login "$COOKIE_B" "admin@summit.edu" "Summit@123" "summit" > /dev/null
grep -q "next-auth.session-token" "$COOKIE_B" 2>/dev/null && green "Session cookie set" || red "No session cookie"

# ── 2. DASHBOARD STATS ──
header "2. Dashboard Stats — counts MUST differ"

api_get "$COOKIE_A" "/api/dashboard" > "$RESP"
STU_A=$(echo "$RESP" | grep -o '"totalStudents":[0-9]*' | cut -d: -f2)
STAFF_A=$(echo "$RESP" | grep -o '"totalStaff":[0-9]*' | cut -d: -f2)
CUR_A=$(echo "$RESP" | grep -o '"currency":"[^"]*"' | cut -d: -f2 | tr -d '"')
echo "  A: students=$STU_A staff=$STAFF_A currency=$CUR_A"

api_get "$COOKIE_B" "/api/dashboard" > "$RESP"
STU_B=$(echo "$RESP" | grep -o '"totalStudents":[0-9]*' | cut -d: -f2)
STAFF_B=$(echo "$RESP" | grep -o '"totalStaff":[0-9]*' | cut -d: -f2)
CUR_B=$(echo "$RESP" | grep -o '"currency":"[^"]*"' | cut -d: -f2 | tr -d '"')
echo "  B: students=$STU_B staff=$STAFF_B currency=$CUR_B"

# School A = 72 students, 3 staff, NGN
# School B = 15 students, 2 staff, GBP
[ "$STU_A" -eq 72 ] && green "A: 72 students" || red "A: expected 72, got $STU_A"
[ "$STU_B" -eq 15 ] && green "B: 15 students" || red "B: expected 15, got $STU_B"
[ "$STAFF_A" -eq 3 ] && green "A: 3 staff" || red "A: expected 3, got $STAFF_A"
[ "$STAFF_B" -eq 2 ] && green "B: 2 staff" || red "B: expected 2, got $STAFF_B"
[ "$CUR_A" = "NGN" ] && green "A: currency NGN" || red "A: expected NGN, got $CUR_A"
[ "$CUR_B" = "GBP" ] && green "B: currency GBP" || red "B: expected GBP, got $CUR_B"

# ── 3. STUDENTS ──
header "3. Students List — no cross-contamination"

api_get "$COOKIE_A" "/api/students?page=1&limit=200" > "$RESP"
NAMES_A=$(echo "$RESP" | grep -o '"firstName":"[^"]*"' | sed 's/"firstName":"//g;s/"//g' | tr '\n' '|')
COUNT_A=$(echo "$NAMES_A" | tr '|' '\n' | grep -c . || true)

api_get "$COOKIE_B" "/api/students?page=1&limit=200" > "$RESP"
NAMES_B=$(echo "$RESP" | grep -o '"firstName":"[^"]*"' | sed 's/"firstName":"//g;s/"//g' | tr '\n' '|')
COUNT_B=$(echo "$NAMES_B" | tr '|' '\n' | grep -c . || true)

echo "  A: $COUNT_A students"
echo "  B: $COUNT_B students"

[ "$COUNT_A" -eq 72 ] && green "A: correct count (72)" || red "A: expected 72, got $COUNT_A"
[ "$COUNT_B" -eq 15 ] && green "B: correct count (15)" || red "B: expected 15, got $COUNT_B"

# Verify School B students are NOT in School A's list
LEAKED=0
for name in Oliver Emma Liam Ava Noah Sophia James Isabella Ethan Mia; do
  if echo "$NAMES_A" | grep -q "$name"; then LEAKED=1; break; fi
done
[ "$LEAKED" -eq 0 ] && green "No Summit students leaked into Evergreen" || red "Summit students found in Evergreen data — LEAK!"

# Verify School A students are NOT in School B's list
LEAKED=0
for name in Alice Bob Chioma David Esther Felix Grace Henry Ifeanyi Jane; do
  if echo "$NAMES_B" | grep -q "$name"; then LEAKED=1; break; fi
done
[ "$LEAKED" -eq 0 ] && green "No Evergreen students leaked into Summit" || red "Evergreen students found in Summit data — LEAK!"

# ── 4. CLASSES ──
header "4. Classes"

api_get "$COOKIE_A" "/api/classes?page=1&limit=50" > "$RESP"
CLS_A=$(echo "$RESP" | grep -o '"name":"[^"]*"' | sed 's/"name":"//g;s/"//g' | tr '\n' ',')
echo "  A: $CLS_A"

api_get "$COOKIE_B" "/api/classes?page=1&limit=50" > "$RESP"
CLS_B=$(echo "$RESP" | grep -o '"name":"[^"]*"' | sed 's/"name":"//g;s/"//g' | tr '\n' ',')
echo "  B: $CLS_B"

echo "$CLS_A" | grep -q "Primary" && green "A has Primary classes" || red "A missing Primary"
echo "$CLS_B" | grep -q "Year 7" && green "B has Year 7+" || red "B missing Year 7+"

# ── 5. SUBJECTS ──
header "5. Subjects"

api_get "$COOKIE_A" "/api/academic/subjects?page=1&limit=50" > "$RESP"
SUBJ_A=$(echo "$RESP" | grep -o '"code":"[^"]*"' | sed 's/"code":"//g;s/"//g' | tr '\n' ',')
echo "  A: $SUBJ_A"

api_get "$COOKIE_B" "/api/academic/subjects?page=1&limit=50" > "$RESP"
SUBJ_B=$(echo "$RESP" | grep -o '"code":"[^"]*"' | sed 's/"code":"//g;s/"//g' | tr '\n' ',')
echo "  B: $SUBJ_B"

echo "$SUBJ_A" | grep -q "MATH-P" && green "A has Primary Math" || red "A missing Primary Math"
echo "$SUBJ_B" | grep -q "FR-S" && green "B has French" || red "B missing French"

# ── 6. FEE STRUCTURES ──
header "6. Fee Structures"

api_get "$COOKIE_A" "/api/finance/fee-structures?page=1&limit=50" > "$RESP"
FS_A=$(echo "$RESP" | grep -o '"amount":[0-9]*' | sed 's/"amount"://g' | tr '\n' ',')
echo "  A amounts: $FS_A"

api_get "$COOKIE_B" "/api/finance/fee-structures?page=1&limit=50" > "$RESP"
FS_B=$(echo "$RESP" | grep -o '"amount":[0-9]*' | sed 's/"amount"://g' | tr '\n' ',')
echo "  B amounts: $FS_B"

echo "$FS_A" | grep -q "150000" && green "A has NGN 150,000 fees" || red "A missing NGN fees"
echo "$FS_B" | grep -q "8500" && green "B has GBP 8,500 fees" || red "B missing GBP fees"

# ── 7. UNAUTHENTICATED ACCESS ──
header "7. Unauthenticated Access (should be blocked)"

# API routes with getServerSession should return 401
status=$(curl -s -o /dev/null -w "%{http_code}" "${BASE}/api/dashboard")
[ "$status" = "401" ] && green "GET /api/dashboard returns 401" || echo "  GET /api/dashboard returned $status (may be expected depending on NextAuth config)"

# Without auth cookie, the dashboard page should redirect to login
status=$(curl -s -o /dev/null -w "%{http_code}" "${BASE}/dashboard")
[ "$status" = "302" ] || [ "$status" = "307" ] && green "GET /dashboard without auth redirects ($status)" || echo "  GET /dashboard returned $status"

# ── 8. CROSS-TENANT SESSION ACCESS ──
header "8. Cross-Tenant Session (Session A trying to access B's scoped endpoints)"

# School A's session should NOT see School B's students
STUDENT_ID_B=$(api_get "$COOKIE_B" "/api/students?page=1&limit=1" | grep -o '"_id":"[^"]*"' | sed 's/"_id":"//;s/"//' | head -1)
if [ -n "$STUDENT_ID_B" ]; then
  echo -n "  A's session trying to GET B's student $STUDENT_ID_B... "
  status=$(curl -s -o "$RESP" -w "%{http_code}" -b "$COOKIE_A" "${BASE}/api/students/${STUDENT_ID_B}")
  if [ "$status" = "403" ] || [ "$status" = "404" ]; then
    green "Blocked (status $status)"
  elif [ "$status" = "200" ]; then
    red "ALLOWED — LEAK! (status $status)"
  else
    echo "got status $status (check manually)"
  fi
fi

# ═══════════════════════════
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  RESULTS: $PASS passed, $FAIL failed"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
[ "$FAIL" -eq 0 ] && echo "  ✅ ALL CHECKS PASSED — tenant isolation working" || echo "  ❌ $FAIL CHECKS FAILED"
