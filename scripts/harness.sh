#!/usr/bin/env bash
set -u

fail=0

run() {
  local label="$1"
  shift
  local output
  local status
  output=$("$@" 2>&1)
  status=$?
  if [[ $status -ne 0 ]]; then
    fail=1
    printf '--- %s ---\n%s\n' "$label" "$output"
  fi
}

run "biome check" pnpm exec biome check
run "ast-grep scan" pnpm lint:ast-grep
run "dependency-cruiser" pnpm lint:deps
run "typecheck" pnpm typecheck
run "specification validation" pnpm check:specs
run "unit tests" pnpm test:unit --coverage
run "rulesync check" pnpm rulesync:check

exit "$fail"
