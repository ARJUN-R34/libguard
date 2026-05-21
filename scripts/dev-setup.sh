#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
WEB_DIR="$PROJECT_ROOT/packages/web"

echo "==> Starting Postgres container..."
docker compose -f "$PROJECT_ROOT/docker-compose.yml" up -d

echo "==> Waiting for Postgres to be ready..."
until docker exec libguard-db pg_isready -U postgres > /dev/null 2>&1; do
  sleep 1
done
echo "    Postgres is ready."

echo "==> Loading environment from .env.local..."
if [ ! -f "$WEB_DIR/.env.local" ]; then
  echo "ERROR: $WEB_DIR/.env.local not found."
  echo "Copy .env.example to .env.local and fill in values."
  exit 1
fi

set -a
source "$WEB_DIR/.env.local"
set +a

echo "==> Running database migrations..."
cd "$WEB_DIR"
npx drizzle-kit generate 2>/dev/null || true
npx drizzle-kit migrate

echo "==> Seeding database..."
npx tsx src/db/seed.ts

echo ""
echo "==> Setup complete!"
echo ""
echo "  Start the dev server:  cd packages/web && npm run dev"
echo "  Test CLI with API:     LIBGUARD_API_URL=http://localhost:3000/api/v1 libguard npm install event-stream@3.3.6"
echo ""
