#!/usr/bin/env bash
set -euo pipefail
repo_root=$(pwd)
cd "$(dirname "$0")"
repo=${1:-$repo_root}
container=$(docker run -d --rm --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17)
trap 'docker stop "$container" >/dev/null' EXIT
for i in {1..45}; do
 if docker exec "$container" pg_isready -U postgres >/dev/null; then break; fi
 sleep 1
done
run_sql(){ docker exec -i "$container" psql -Xq -v ON_ERROR_STOP=1 -U postgres "$@"; }
run_sql -1 < local.sql
run_sql -1 < bootstrap.sql
for file in "$repo"/supabase/migrations/{202609240[1-6],2026122501}_*.sql; do
 echo "Checking $(basename "$file")"
 run_sql < "$file"
done
run_sql -1 < profile.sql
run_sql < smoke.sql
echo 'Fresh installation checks passed.'
