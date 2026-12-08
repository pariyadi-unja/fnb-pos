#!/usr/bin/env bash
# Membuat .env (root, untuk compose) dan apps/web/.env.local (DATABASE_URL +
# BETTER_AUTH_SECRET) dengan nilai acak — hanya bila belum ada. Aman diulang.
set -euo pipefail
cd "$(dirname "$0")/.."

rand() { openssl rand -hex "$1" 2>/dev/null || head -c "$1" /dev/urandom | xxd -p | head -c "$2"; }

if [ ! -f .env ]; then
  PW="$(openssl rand -hex 12)"
  {
    echo "# Generasi otomatis — jangan di-commit (.gitignore sudah menutup .env*)"
    echo "POSTGRES_USER=fnbpos"
    echo "POSTGRES_PASSWORD=$PW"
    echo "POSTGRES_DB=fnbpos"
    echo "POSTGRES_PORT=5433"
  } > .env
  echo "✓ .env dibuat"
else
  echo "= .env sudah ada"
fi

mkdir -p apps/web
if [ ! -f apps/web/.env.local ]; then
  PW="$(grep '^POSTGRES_PASSWORD=' .env | cut -d= -f2)"
  PORT="$(grep '^POSTGRES_PORT=' .env | cut -d= -f2)"
  SECRET="$(openssl rand -hex 32)"
  {
    echo "# Generasi otomatis — jangan di-commit"
    echo "DATABASE_URL=postgresql://fnbpos:${PW}@localhost:${PORT:-5433}/fnbpos"
    echo "BETTER_AUTH_SECRET=$SECRET"
  } > apps/web/.env.local
  echo "✓ apps/web/.env.local dibuat"
else
  echo "= apps/web/.env.local sudah ada"
fi
