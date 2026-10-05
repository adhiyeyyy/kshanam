#!/bin/sh
# Disposable native PostgreSQL only; no remote connections or Supabase services.
set -eu
for tool in initdb pg_ctl psql; do
  command -v "$tool" >/dev/null || { echo "Missing $tool; install/run infrastructure separately." >&2; exit 1; }
done
repository=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
database_test_dir=$(mktemp -d /tmp/wedding-db-test.XXXXXX)
cleanup() {
  pg_ctl -D "$database_test_dir/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf -- "$database_test_dir"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
initdb -D "$database_test_dir/data" -A trust --no-locale -E UTF8 >"$database_test_dir/init.log" 2>&1
if ! pg_ctl -D "$database_test_dir/data" -l "$database_test_dir/server.log" \
  -o "-k $database_test_dir -p 55439 -c listen_addresses=''" start >/dev/null; then
  cat "$database_test_dir/server.log" >&2
  exit 1
fi
export PGHOST="$database_test_dir" PGPORT=55439 PGDATABASE=postgres PGUSER="$(id -un)"
unset PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSWORD PGHOSTADDR
psql -X -q -v ON_ERROR_STOP=1 <<'SQL'
-- Minimal stand-ins for Supabase-provided objects; never part of migrations.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
grant usage on schema storage to service_role;
grant all on all tables in schema storage to service_role;
create schema auth;
create table auth.users(id uuid primary key);
grant usage on schema public to anon, authenticated, service_role;
SQL
for migration in "$repository"/supabase/migrations/*.sql; do
  psql -X -q -v ON_ERROR_STOP=1 -f "$migration"
done
psql -X -q -v ON_ERROR_STOP=1 -f "$repository/supabase/tests/database_foundation.sql"
psql -X -q -v ON_ERROR_STOP=1 -f "$repository/supabase/tests/draft_authoring.sql"
psql -X -q -v ON_ERROR_STOP=1 -f "$repository/supabase/tests/publishing.sql"
psql -X -q -v ON_ERROR_STOP=1 -f "$repository/supabase/tests/media.sql"
psql -X -q -v ON_ERROR_STOP=1 -f "$repository/supabase/tests/cinematic.sql"
if [ "${GENERATE_RPC_TYPES:-0}" = 1 ]; then
  python3 "$repository/supabase/tests/generate-rpc-types.py"
fi
