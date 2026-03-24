#!/usr/bin/env sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  ENCODED_USER="$(node -e 'process.stdout.write(encodeURIComponent(process.env.DATABASE_USER || "homelab"))')"
  ENCODED_PASSWORD="$(node -e 'process.stdout.write(encodeURIComponent(process.env.DATABASE_PASSWORD || "homelab123"))')"
  ENCODED_DATABASE="$(node -e 'process.stdout.write(encodeURIComponent(process.env.DATABASE_NAME || "homelab"))')"
  DATABASE_HOST="${DATABASE_HOST:-postgres}"
  DATABASE_PORT="${DATABASE_PORT:-5432}"

  export DATABASE_URL="postgresql://${ENCODED_USER}:${ENCODED_PASSWORD}@${DATABASE_HOST}:${DATABASE_PORT}/${ENCODED_DATABASE}?schema=public"
fi

echo "[backend] Running prisma db push..."
npx prisma db push --skip-generate

echo "[backend] Starting NestJS API..."
exec node dist/main.js
