# Database foundation

Apply `migrations/*.sql` in filename order through the future Supabase migration workflow. These files assume Supabase supplies `auth.users`, `anon`, `authenticated` and `service_role`; they create no cloud resources and contain no seeds.

Run `sh supabase/tests/run-local.sh` with existing native PostgreSQL tools. It creates a disposable cluster on a private Unix socket, applies both migrations, runs rollback-only fixtures, then stops and deletes only its temporary cluster. No TCP listener, credentials, Docker or remote project is used. The minimal Auth table/roles in the test runner are stand-ins, not a validation of the full Supabase Auth stack.

`docs/DATABASE.md` is the implemented schema contract. In particular, draft-to-published is a database state transition; no publishing service exists. RLS is enabled with no client policies or grants. The service role can perform DML but cannot truncate and remains subject to immutability triggers.

Generated TypeScript types are deferred: native PostgreSQL is available, but the Supabase CLI/type-generation stack is not. `lib/supabase/client.ts` and `server.ts` remain the integration boundary and perform no application queries. Generate `types/database.generated.ts` from a local Supabase database and pass its `Database` type to both clients before implementing typed queries. Do not hand-maintain table interfaces.
