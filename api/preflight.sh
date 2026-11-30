#!/usr/bin/env bash
# ============================================================================
#  preflight.sh — run this in api/ before `npx prisma migrate dev`
#
#  Answers three questions in one shot:
#    1. What does .env ACTUALLY contain?  (the value Prisma will use)
#    2. Does Postgres accept that connection right now?
#    3. Are the other required variables present?
#
#  Usage:   cd ~/library-management-system/api && bash preflight.sh
# ============================================================================
set -uo pipefail

RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; BLD=$'\033[1m'; OFF=$'\033[0m'
ok(){ printf "%s  OK  %s %s\n" "$GRN" "$OFF" "$1"; }
bad(){ printf "%s FAIL %s %s\n" "$RED" "$OFF" "$1"; }
warn(){ printf "%s WARN %s %s\n" "$YEL" "$OFF" "$1"; }

echo "=================================================================="
echo " PREFLIGHT — $(pwd)"
echo "=================================================================="
echo

# ---------- 0. are we in the right folder? --------------------------------
if [ ! -f package.json ] || [ ! -f prisma/schema.prisma ]; then
  bad "This is not the api/ folder (need package.json + prisma/schema.prisma here)."
  echo "     cd ~/library-management-system/api  and run again."
  exit 1
fi
ok "Found package.json and prisma/schema.prisma"

# ---------- 1. does .env exist? -------------------------------------------
echo
echo "--- 1. The .env file ---"
if [ ! -f .env ]; then
  bad ".env does not exist at $(pwd)/.env"
  echo "     Fix:  cp .env.example .env   then fill it in."
  exit 1
fi
ok ".env exists  ($(wc -l < .env | tr -d ' ') lines)"

# show the file with the password masked
echo
echo "Contents (password masked):"
sed -E 's#(://[^:]+:)[^@]+@#\1****@#' .env | sed 's/^/    /'

# ---------- 2. what database will Prisma actually use? --------------------
echo
echo "--- 2. The connection string Prisma will use ---"
RAW="$(grep -E '^[[:space:]]*DATABASE_URL[[:space:]]*=' .env | tail -1 | sed 's/^[^=]*=//')"
if [ -z "$RAW" ]; then
  bad "No DATABASE_URL line found in .env"
  exit 1
fi
# strip surrounding quotes, trailing CR, trailing spaces
CLEAN="$(printf '%s' "$RAW" | tr -d '\r' | sed -E 's/[[:space:]]+#.*$//; s/^[[:space:]]*//; s/[[:space:]]*$//; s/^"(.*)"$/\1/; s/^'"'"'(.*)'"'"'$/\1/')"

MASKED="$(printf '%s' "$CLEAN" | sed -E 's#(://[^:]+:)[^@]+@#\1****@#')"
echo "    $MASKED"

HOSTPORT="$(printf '%s' "$CLEAN" | sed -E 's#^[a-z]+://[^@]*@##; s#/.*$##')"
DBNAME="$(printf '%s' "$CLEAN" | sed -E 's#^.*/([^/?]+).*$#\1#')"
echo "    host:port = $HOSTPORT"
echo "    database  = $DBNAME"
echo

case "$HOSTPORT" in
  *neon.tech*)
    bad "Still pointing at NEON. This is the connection that times out."
    echo "     Run this to switch to your local database:"
    echo
    echo "       sed -i 's|^DATABASE_URL=.*|DATABASE_URL=\"postgresql://library:library123@127.0.0.1:5432/library_local\"|' .env"
    echo
    FAILED=1
    ;;
  127.0.0.1:5432|localhost:5432)
    ok "Pointing at the LOCAL database on this machine"
    ;;
  *)
    warn "Unrecognised host — that's fine only if you meant it."
    ;;
esac

# ---------- 3. can we actually connect? -----------------------------------
echo
echo "--- 3. Live connection test ---"
if command -v psql >/dev/null 2>&1; then
  if OUT="$(psql "$CLEAN" -tAc 'SELECT 1' 2>&1)"; then
    if [ "$OUT" = "1" ]; then
      ok "Postgres answered. Migrations can run."
      CONNECTED=1
    else
      bad "Unexpected psql output: $OUT"
    fi
  else
    bad "Could not connect:"
    printf '%s\n' "$OUT" | sed 's/^/     /'
    echo
    echo "     If this is the local database, is the server running?"
    echo "       sudo service postgresql start"
    echo "     And do the role/database exist?"
    echo "       sudo -u postgres psql -c '\\du'"
    echo "       sudo -u postgres psql -c '\\l'"
  fi
else
  warn "psql not installed — skipping the live test. Prisma will tell you."
fi

# ---------- 4. other required variables -----------------------------------
echo
echo "--- 4. Other variables ---"
for V in JWT_SECRET JWT_EXPIRES_IN PORT; do
  if grep -qE "^[[:space:]]*${V}[[:space:]]*=" .env; then
    LINE="$(grep -E "^[[:space:]]*${V}[[:space:]]*=" .env | tail -1)"
    VAL="$(printf '%s' "$LINE" | sed 's/^[^=]*=//' | tr -d '\r' | sed -E 's/^"(.*)"$/\1/; s/^'"'"'(.*)'"'"'$/\1/')"
    if [ -z "$VAL" ]; then
      bad "$V is present but EMPTY"
    elif [ "$V" = "JWT_SECRET" ] && [ "${#VAL}" -lt 16 ]; then
      warn "$V is set but only ${#VAL} characters — use something longer"
    elif [ "$V" = "JWT_SECRET" ]; then
      ok "$V set (${#VAL} characters, hidden)"
    else
      ok "$V = $VAL"
    fi
  else
    bad "$V is MISSING — add it to .env"
    case "$V" in
      JWT_SECRET) echo "     Generate one:  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"" ;;
      JWT_EXPIRES_IN) echo "     Add:  JWT_EXPIRES_IN=\"1d\"" ;;
      PORT) echo "     Add:  PORT=3000" ;;
    esac
  fi
done

# ---------- 5. the specific Prisma error we keep hitting -------------------
echo
echo "--- 5. What Prisma itself will load ---"
echo "    Prisma reads the .env in prisma/ first, then the one in api/."
if [ -f prisma/.env ]; then
  warn "prisma/.env EXISTS — it OVERRIDES api/.env. This is the classic trap."
  echo "     Its DATABASE_URL (password masked):"
  grep -E '^[[:space:]]*DATABASE_URL' prisma/.env | tail -1 \
    | sed -E 's#(://[^:]+:)[^@]+@#\1****@#' | sed 's/^/       /'
  echo
  echo "     If that is a Neon host, THIS is why migrate keeps timing out."
  echo "     Fix: delete it so api/.env is used:"
  echo "       rm prisma/.env"
else
  ok "No prisma/.env shadowing your settings"
fi

# ---------- verdict -------------------------------------------------------
echo
echo "=================================================================="
if [ "${FAILED:-0}" = "1" ]; then
  printf "%sVERDICT: fix items marked FAIL above, then run migrate.%s\n" "$BLD$RED" "$OFF"
  exit 1
elif [ "${CONNECTED:-0}" = "1" ]; then
  printf "%sVERDICT: good to go. Next:  npx prisma migrate dev --name week2_auth%s\n" "$BLD$GRN" "$OFF"
  exit 0
else
  printf "%sVERDICT: no failures found, but the connection was not verified.%s\n" "$BLD$YEL" "$OFF"
  exit 0
fi
