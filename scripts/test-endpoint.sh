#!/usr/bin/env bash
# End-to-end API endpoint test for EduCare demo school
# Usage: bash scripts/test-endpoint.sh [base_url]

set -uo pipefail

BASE="${1:-http://localhost:3000}"
PASS=0
FAIL=0

green() { echo "  ✅ $1"; ((PASS++)); }
red() { echo "  ❌ $1"; ((FAIL++)); }
header() { echo ""; echo "═══ $1 ═══"; }

COOKIE=$(mktemp)
RESP=$(mktemp)
cleanup() { rm -f "$COOKIE" "$RESP"; }
trap cleanup EXIT

do_login() {
  local csrf
  csrf=$(curl -s -c "$COOKIE" "${BASE}/api/auth/csrf" | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
  curl -s -L -b "$COOKIE" -c "$COOKIE" -X POST "${BASE}/api/auth/callback/credentials" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "csrfToken=${csrf}&email=${email}&password=${password}&slug=${slug}" \
    -o /dev/null -w "%{http_code}"
}

api_get() { curl -s -b "$COOKIE" "${BASE}$1"; }
api_post() { curl -s -b "$COOKIE" -X POST "${BASE}$1" -H "Content-Type: application/json" -d "${2:-{}}"; }
api_patch() { curl -s -b "$COOKIE" -X PATCH "${BASE}$1" -H "Content-Type: application/json" -d "${2:-{}}"; }
api_delete() { curl -s -b "$COOKIE" -X DELETE "${BASE}$1"; }
api_status() { curl -s -o /dev/null -w "%{http_code}" -b "$COOKIE" "${BASE}$1"; }
api_noauth() { curl -s -o /dev/null -w "%{http_code}" "${BASE}$1"; }

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  API ENDPOINT TEST — EduCare International Schools"
echo "  Base URL: $BASE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. LOGIN ──
header "1. Login as EduCare Admin"
email="admin@educare.edu"
password="Admin@123"
slug="educare"
echo -n "  Logging in... "
do_login "$COOKIE" > /dev/null
grep -q "next-auth.session-token" "$COOKIE" 2>/dev/null && green "Session cookie set" || red "No session cookie"

# ── 2. AUTH ──
header "2. Authentication"
[ "$(api_status '/api/dashboard')" = "200" ] && green "GET /api/dashboard → 200" || red "GET /api/dashboard"
[ "$(api_noauth '/api/dashboard')" = "401" ] && green "GET /api/dashboard (no auth) → 401" || red "GET /api/dashboard (no auth)"

# ── 3. DASHBOARD ──
header "3. Dashboard Stats"
api_get "/api/dashboard" > "$RESP"
STU=$(echo "$RESP" | grep -o '"totalStudents":[0-9]*' | cut -d: -f2)
STAFF=$(echo "$RESP" | grep -o '"totalStaff":[0-9]*' | cut -d: -f2)
CLASSES=$(echo "$RESP" | grep -o '"totalClasses":[0-9]*' | cut -d: -f2)
echo "  students=$STU staff=$STAFF classes=$CLASSES"
[ "$STU" -ge 55 ] && green "students ≥ 55 (got $STU)" || red "expected ≥55, got $STU"
[ "$STAFF" -ge 3 ] && green "staff ≥ 3 (got $STAFF)" || red "expected ≥3, got $STAFF"
[ "$CLASSES" -ge 9 ] && green "classes ≥ 9 (got $CLASSES)" || red "expected ≥9, got $CLASSES"

# ── 4. STUDENTS ──
header "4. Students"
api_get "/api/students?page=1&limit=100" > "$RESP"
STU_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  total students: $STU_COUNT"
[ "$STU_COUNT" -ge 55 ] && green "≥ 55 students" || red "expected ≥55, got $STU_COUNT"
FIRST_STU_ID=$(echo "$RESP" | grep -o '"_id":"[^"]*"' | sed 's/"_id":"//;s/"//' | head -1)
[ -n "$FIRST_STU_ID" ] && green "Student ID found: ${FIRST_STU_ID:0:8}..." || red "No student ID"

# GET single student
[ "$(api_status "/api/students/${FIRST_STU_ID}")" = "200" ] && green "GET /api/students/[id] → 200" || red "GET /api/students/[id]"

# ── 5. CLASSES ──
header "5. Classes"
api_get "/api/classes?page=1&limit=50" > "$RESP"
CLS_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  total classes: $CLS_COUNT"
[ "$CLS_COUNT" -ge 9 ] && green "≥ 9 classes" || red "expected ≥9, got $CLS_COUNT"

# ── 6. STAFF ──
header "6. Staff"
api_get "/api/staff?page=1&limit=50" > "$RESP"
STAFF_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  total staff: $STAFF_COUNT"
[ "$STAFF_COUNT" -ge 3 ] && green "≥ 3 staff" || red "expected ≥3, got $STAFF_COUNT"

# ── 7. ACADEMIC ──
header "7. Academic"
# Subjects
api_get "/api/academic/subjects?page=1&limit=50" > "$RESP"
SUBJ_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  subjects: $SUBJ_COUNT"
[ "$SUBJ_COUNT" -ge 8 ] && green "≥ 8 subjects" || red "expected ≥8, got $SUBJ_COUNT"

# Grades
api_get "/api/academic/grades?page=1&limit=20" > "$RESP"
GRADE_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | head -1 | cut -d: -f2)
echo "  grades: ${GRADE_COUNT:-0}"
[ "${GRADE_COUNT:-0}" -ge 100 ] && green "≥ 100 grade records" || red "expected ≥100, got ${GRADE_COUNT:-0}"

# Timetable
api_get "/api/academic/timetable?page=1&limit=50" > "$RESP"
TT_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  timetable entries: ${TT_COUNT:-0}"
[ "${TT_COUNT:-0}" -ge 50 ] && green "≥ 50 timetable entries" || red "expected ≥50, got ${TT_COUNT:-0}"

# ── 8. ATTENDANCE ──
header "8. Attendance"
api_get "/api/attendance?page=1&limit=20" > "$RESP"
ATTEND_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | head -1 | cut -d: -f2)
echo "  attendance records: ${ATTEND_COUNT:-0}"
[ "${ATTEND_COUNT:-0}" -ge 100 ] && green "≥ 100 attendance records" || red "expected ≥100, got ${ATTEND_COUNT:-0}"

# ── 9. FINANCE ──
header "9. Finance"
# Fee structures
api_get "/api/finance/fee-structures?page=1&limit=50" > "$RESP"
FS_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  fee structures: ${FS_COUNT:-0}"
[ "${FS_COUNT:-0}" -ge 10 ] && green "≥ 10 fee structures" || red "expected ≥10, got ${FS_COUNT:-0}"

# Fees (invoices)
api_get "/api/finance/fees?page=1&limit=50" > "$RESP"
FEE_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  invoices: ${FEE_COUNT:-0}"
[ "${FEE_COUNT:-0}" -ge 50 ] && green "≥ 50 invoices" || red "expected ≥50, got ${FEE_COUNT:-0}"

# Overview
[ "$(api_status '/api/finance/overview')" = "200" ] && green "GET /api/finance/overview → 200" || red "GET /api/finance/overview"

# Outstanding
[ "$(api_status '/api/finance/fees/outstanding')" = "200" ] && green "GET /api/finance/fees/outstanding → 200" || red "GET /api/finance/fees/outstanding"

# ── 10. ANALYTICS ──
header "10. Analytics"
[ "$(api_status '/api/analytics')" = "200" ] && green "GET /api/analytics → 200" || red "GET /api/analytics"
api_get "/api/analytics" > "$RESP"
echo "$RESP" | grep -q '"attendanceTrend"' && green "  attendanceTrend present" || red "  attendanceTrend missing"
echo "$RESP" | grep -q '"gradeDistribution"' && green "  gradeDistribution present" || red "  gradeDistribution missing"
echo "$RESP" | grep -q '"feeCollectionTrend"' && green "  feeCollectionTrend present" || red "  feeCollectionTrend missing"
echo "$RESP" | grep -q '"classPerformance"' && green "  classPerformance present" || red "  classPerformance missing"
echo "$RESP" | grep -q '"topPerformers"' && green "  topPerformers present" || red "  topPerformers missing"

# ── 11. NOTIFICATIONS ──
header "11. Notifications"
api_get "/api/notifications?page=1&limit=20" > "$RESP"
NOTIF_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  total notifications: ${NOTIF_COUNT:-0}"
[ "${NOTIF_COUNT:-0}" -ge 5 ] && green "≥ 5 notifications" || red "expected ≥5, got ${NOTIF_COUNT:-0}"

# Unread count
api_get "/api/notifications/unread-count" > "$RESP"
echo "$RESP" | grep -q '"count"' && green "Unread count endpoint works" || red "Unread count endpoint failed"

# Mark one as read
NOTIF_ID=$(echo "$RESP" | grep -o '"_id":"[^"]*"' | head -1 | sed 's/"_id":"//;s/"//')
if [ -n "$NOTIF_ID" ]; then
  [ "$(api_status "/api/notifications/${NOTIF_ID}")" = "200" ] && green "GET single notification → 200" || red "GET single notification"
fi

# ── 12. FEEDBACK ──
header "12. Feedback"
api_get "/api/feedback?page=1&limit=20" > "$RESP"
FB_COUNT=$(echo "$RESP" | grep -o '"total":[0-9]*' | cut -d: -f2)
echo "  total feedback: ${FB_COUNT:-0}"
[ "${FB_COUNT:-0}" -ge 4 ] && green "≥ 4 feedback entries" || red "expected ≥4, got ${FB_COUNT:-0}"

# ── 13. PROFILE ──
header "13. Profile & Settings"
[ "$(api_status '/api/profile')" = "200" ] && green "GET /api/profile → 200" || red "GET /api/profile"

# Notification preferences
[ "$(api_status '/api/profile/notification-preferences')" = "200" ] && green "GET notification-preferences → 200" || red "GET notification-preferences"

# ── 14. SCHOOL CONFIG ──
header "14. School Config"
[ "$(api_status '/api/school')" = "200" ] && green "GET /api/school → 200" || red "GET /api/school"
api_get "/api/school" > "$RESP"
echo "$RESP" | grep -q '"academicYearConfig"' && green "  academicYearConfig present" || red "  academicYearConfig missing"
echo "$RESP" | grep -q '"gradingConfig"' && green "  gradingConfig present" || red "  gradingConfig missing"

# ── 15. REPORT CARDS ──
header "15. Report Cards"
[ "$(api_status '/api/report-cards/template')" = "200" ] && green "GET report card template → 200" || red "GET report card template"

# ── 16. ROLE-BASED ACCESS (Teacher login) ──
header "16. Teacher Role Restrictions"
TEACHER_COOKIE=$(mktemp)
TEACHER_RESP=$(mktemp)
trap "rm -f '$TEACHER_COOKIE' '$TEACHER_RESP'" EXIT

cs=$(curl -s -c "$TEACHER_COOKIE" "${BASE}/api/auth/csrf" | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
curl -s -L -b "$TEACHER_COOKIE" -c "$TEACHER_COOKIE" -X POST "${BASE}/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "csrfToken=${cs}&email=teacher.primary@educare.edu&password=Teacher@123&slug=${slug}" \
  -o /dev/null -w "%{http_code}" > /dev/null

# Teacher should NOT access finance
TSTATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$TEACHER_COOKIE" "${BASE}/api/finance/fees?page=1&limit=10")
[ "$TSTATUS" = "403" ] && green "Teacher blocked from finance (403)" || red "Teacher finance access: got $TSTATUS (expected 403)"

# Teacher should NOT access staff management
TSTATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$TEACHER_COOKIE" "${BASE}/api/staff?page=1&limit=10")
[ "$TSTATUS" = "403" ] && green "Teacher blocked from staff (403)" || red "Teacher staff access: got $TSTATUS (expected 403)"

# Teacher CAN access students (scoped)
TSTATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$TEACHER_COOKIE" "${BASE}/api/students?page=1&limit=10")
[ "$TSTATUS" = "200" ] && green "Teacher can view students (200)" || red "Teacher students access: got $TSTATUS (expected 200)"

# Teacher CAN access analytics
TSTATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$TEACHER_COOKIE" "${BASE}/api/analytics")
[ "$TSTATUS" = "200" ] && green "Teacher can view analytics (200)" || red "Teacher analytics access: got $TSTATUS (expected 200)"

rm -f "$TEACHER_COOKIE" "$TEACHER_RESP"

# ── RESULTS ──
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  RESULTS: $PASS passed, $FAIL failed"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
[ "$FAIL" -eq 0 ] && echo "  ✅ ALL CHECKS PASSED" || echo "  ❌ $FAIL CHECKS FAILED"
exit $FAIL
