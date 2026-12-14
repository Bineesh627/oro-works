#!/usr/bin/env bash
# Runs the Playwright suite against a local production build with a mock
# Supabase. Usage: npm run test:e2e
set -euo pipefail
cd "$(dirname "$0")/.."

export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_mock
export SUPABASE_SECRET_KEY=sb_secret_mock
export NEXT_PUBLIC_APP_URL=http://localhost:3100

node e2e/mock-supabase.mjs > /tmp/oro-mock.log 2>&1 &
MOCK_PID=$!
trap 'kill $MOCK_PID 2>/dev/null || true' EXIT
sleep 1

npm run build
npx playwright test "$@"
