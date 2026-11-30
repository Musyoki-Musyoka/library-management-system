#!/usr/bin/env bash
# Copy this whole file to your machine, or just paste the commands below
# into your api/ folder. It prints a diagnosis and MASKS your password.

cd "$(dirname "$0")" 2>/dev/null
URL=$(grep -m1 '^DATABASE_URL=' .env | sed -E 's/^DATABASE_URL=//; s/^"//; s/"$//')
HOST=$(echo "$URL" | sed -E 's#.*@([^/:?]+).*#\1#')

echo "1) URL Prisma is using (password hidden):"
echo "   $(echo "$URL" | sed -E 's#(://[^:]+:)[^@]+@#\1****@#')"
echo
echo "2) Does the hostname resolve? ($HOST)"
getent hosts "$HOST" || echo "   x DNS lookup FAILED"
echo
echo "3) Can we open TCP port 5432?"
timeout 10 bash -c "</dev/tcp/$HOST/5432" 2>/dev/null \
  && echo "   ok reachable" \
  || echo "   x cannot reach $HOST:5432"
echo
echo "4) Does psql get in? (this tests the credentials, not Prisma)"
psql "$URL" -c "select current_database();" 2>&1 | head -4
echo
echo "5) What does Prisma itself report?"
npx prisma migrate status 2>&1 | tail -6
