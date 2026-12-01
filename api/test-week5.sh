#!/usr/bin/env bash
# Week 5 API smoke test — run from the api/ folder while the server is running.
set -uo pipefail

API="${API:-http://localhost:3000}"
PASS=0
FAIL=0
CODE=""
BODY=""

check() {
  local name="$1" expected="$2" actual="$3"
  if [[ "$actual" == "$expected" ]]; then
    printf '  ✅ %-42s %s\n' "$name" "$actual"
    PASS=$((PASS + 1))
  else
    printf '  ❌ %-42s expected %s, got %s\n' "$name" "$expected" "$actual"
    FAIL=$((FAIL + 1))
  fi
}

# json_get '<json>' '<key>'  (dot paths ok: user.role)
json_get() {
  printf '%s' "$1" | python3 -c '
import json, sys
try:
    obj = json.loads(sys.stdin.read())
except Exception:
    print("")
    sys.exit()
v = obj
for part in sys.argv[1].split("."):
    if isinstance(v, list):
        v = v[int(part)] if part.isdigit() and int(part) < len(v) else None
    elif isinstance(v, dict):
        v = v.get(part)
    else:
        v = None
    if v is None:
        break
print("" if v is None else v)
' "$2"
}

# call METHOD PATH [TOKEN|-] [BODY|-]  -> sets $CODE and $BODY
call() {
  local method="$1" path="$2" token="${3:--}" body="${4:--}"
  local args=(-s -o /tmp/wk5_body -w '%{http_code}' -X "$method" "$API$path")
  [[ "$token" != "-" ]] && args+=(-H "Authorization: Bearer $token")
  [[ "$body" != "-" ]] && args+=(-H "Content-Type: application/json" -d "$body")
  CODE=$(curl "${args[@]}")
  BODY=$(cat /tmp/wk5_body)
}

echo
echo "=== Auth ==="
call POST /auth/login - '{"email":"anthony.test@example.com","password":"password123"}'
check "patron login" 200 "$CODE"
PATRON=$(json_get "$BODY" access_token)

call POST /auth/login - '{"email":"grace.mwangi@example.com","password":"librarian123"}'
check "librarian login" 200 "$CODE"
LIBRARIAN=$(json_get "$BODY" access_token)

if [[ -z "$PATRON" || -z "$LIBRARIAN" ]]; then
  echo "Login failed — stopping. Check the accounts exist and the server is up."
  exit 1
fi

echo
echo "=== Borrow requests (patron) ==="
call POST /borrow-requests "$PATRON" '{"bookId":1}'
check "create borrow request" 201 "$CODE"
REQ_ID=$(json_get "$BODY" id)
BOOK_TITLE=$(json_get "$BODY" bookTitle)
echo "     -> request id=$REQ_ID, bookTitle=$BOOK_TITLE, status=$(json_get "$BODY" status)"

call POST /borrow-requests "$PATRON" '{"bookId":1}'
check "duplicate request blocked" 409 "$CODE"

call PATCH "/borrow-requests/$REQ_ID" "$PATRON" '{"status":"APPROVED"}'
check "patron cannot approve (403)" 403 "$CODE"

echo
echo "=== Bookings (patron) — date $(date -d "+$((RANDOM % 200 + 30)) days" +%F) ==="
QDATE=$(date -d "+$((RANDOM % 200 + 30)) days" +%F)

call POST /bookings "$PATRON" "{\"spaceId\":1,\"date\":\"$QDATE\",\"startTime\":\"10:00\",\"endTime\":\"12:00\"}"
check "book Room A 10:00-12:00" 201 "$CODE"
echo "     -> date used: $QDATE"

call POST /bookings "$PATRON" "{\"spaceId\":1,\"date\":\"$QDATE\",\"startTime\":\"11:00\",\"endTime\":\"13:00\"}"
check "overlap rejected (409)" 409 "$CODE"
echo "     -> $(json_get "$BODY" message)"

call POST /bookings "$PATRON" "{\"spaceId\":1,\"date\":\"$QDATE\",\"startTime\":\"12:00\",\"endTime\":\"13:00\"}"
check "back-to-back allowed" 201 "$CODE"

call POST /bookings "$PATRON" "{\"spaceId\":1,\"date\":\"$QDATE\",\"startTime\":\"14:00\",\"endTime\":\"13:00\"}"
check "end before start rejected" 400 "$CODE"

call POST /bookings "$PATRON" "{\"spaceId\":1,\"date\":\"$QDATE\",\"startTime\":\"9:00\",\"endTime\":\"10:00\"}"
check "bad time format rejected" 400 "$CODE"

echo
echo "=== Admin protection ==="
call GET /admin/borrow-requests "$PATRON"
check "patron blocked from admin" 403 "$CODE"

call GET /admin/borrow-requests "$LIBRARIAN"
check "librarian can list requests" 200 "$CODE"

call GET /admin/bookings "$LIBRARIAN"
check "librarian can list bookings" 200 "$CODE"

echo
echo "=== Librarian flow: lend, return, fine ==="
call PATCH "/borrow-requests/$REQ_ID" "$LIBRARIAN" '{"status":"BORROWED"}'
check "mark BORROWED" 200 "$CODE"
echo "     -> dueDate=$(json_get "$BODY" dueDate)"

call GET /books/1 -
AFTER_LEND=$(json_get "$BODY" availableCopies)
echo "     -> availableCopies after lend: $AFTER_LEND"

call PATCH "/borrow-requests/$REQ_ID" "$LIBRARIAN" '{"status":"RETURNED"}'
check "mark RETURNED" 200 "$CODE"
check "on-time fine is 0" 0 "$(json_get "$BODY" fineAmount)"

call GET /books/1 -
AFTER_RETURN=$(json_get "$BODY" availableCopies)
echo "     -> availableCopies after return: $AFTER_RETURN"

echo
echo "=== Forced overdue fine ==="
npx prisma db execute --stdin <<SQL >/dev/null
UPDATE "BorrowRequest"
SET status = 'BORROWED', "dueDate" = now() - interval '10 days'
WHERE id = $REQ_ID;
UPDATE "Book" SET "availableCopies" = "availableCopies" - 1 WHERE id = 1;
SQL

call PATCH "/borrow-requests/$REQ_ID" "$LIBRARIAN" '{"status":"RETURNED"}'
check "10 days late -> fine 100" 100 "$(json_get "$BODY" fineAmount)"

echo
echo "=================================="
printf '  PASSED: %s\n  FAILED: %s\n' "$PASS" "$FAIL"
echo "=================================="
echo