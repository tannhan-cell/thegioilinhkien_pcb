import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const pg = new PGlite();
await pg.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema private;
  create table auth.users (
    id uuid primary key default gen_random_uuid(), email text,
    email_confirmed_at timestamptz, is_anonymous boolean default false,
    raw_app_meta_data jsonb default '{}'::jsonb
  );
`);
const migration = readFileSync(
  "supabase/migrations/20261206_verified_owner_admin.sql",
  "utf8",
);
await pg.exec(migration);
await pg.exec(migration);
await pg.exec(
  "insert into private.store_owners(email) values ('owner@example.com')",
);
const unverified = (
  await pg.query<{ id: string; raw_app_meta_data: any }>(
    "insert into auth.users(email,raw_app_meta_data) values ('owner@example.com','{\"provider\":\"email\"}') returning *",
  )
).rows[0];
assert.equal(unverified.raw_app_meta_data.role, undefined);
const verified = (
  await pg.query<{ raw_app_meta_data: any }>(
    "update auth.users set email_confirmed_at=now() where id=$1 returning *",
    [unverified.id],
  )
).rows[0];
assert.equal(verified.raw_app_meta_data.role, "admin");
assert.equal(verified.raw_app_meta_data.provider, "email");
for (const [email, anonymous] of [
  ["other@example.com", false],
  ["owner@example.com", true],
]) {
  const user = (
    await pg.query<{ raw_app_meta_data: any }>(
      "insert into auth.users(email,email_confirmed_at,is_anonymous) values ($1,now(),$2) returning *",
      [email, anonymous],
    )
  ).rows[0];
  assert.equal(user.raw_app_meta_data.role, undefined);
}
for (const role of ["anon", "authenticated"]) {
  await pg.exec("set role " + role);
  await assert.rejects(
    () => pg.query("select * from private.store_owners"),
    /permission denied/,
  );
  await assert.rejects(
    () =>
      pg.query(
        "insert into private.store_owners(email) values ('attacker@example.com')",
      ),
    /permission denied/,
  );
  await pg.exec("reset role");
}
await pg.close();
console.log(
  "✓ Only privately approved, verified, non-anonymous email receives admin; allowlist is inaccessible to clients",
);
