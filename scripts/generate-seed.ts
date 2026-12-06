import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  DEFAULT_SETTINGS,
} from "../src/lib/mockData";
const uuid = (value: string) => {
  const h = createHash("md5")
    .update("tglk:" + value)
    .digest("hex");
  return (
    h.slice(0, 8) +
    "-" +
    h.slice(8, 12) +
    "-" +
    h.slice(12, 16) +
    "-" +
    h.slice(16, 20) +
    "-" +
    h.slice(20)
  );
};
const snake = (o: object) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()), v]),
  );
const literal = (v: unknown) =>
  v === null
    ? "null"
    : typeof v === "number" || typeof v === "boolean"
      ? String(v)
      : "'" +
        (typeof v === "object" ? JSON.stringify(v) : String(v)).replace(
          /'/g,
          "''",
        ) +
        "'";
const insert = (table: string, o: object, conflict: string) => {
  const row = snake(o);
  return (
    "insert into public." +
    table +
    " (" +
    Object.keys(row)
      .map((k) => '"' + k + '"')
      .join(",") +
    ") values (" +
    Object.values(row).map(literal).join(",") +
    ") on conflict (" +
    conflict +
    ") do nothing;"
  );
};
let sql =
  "-- Optional sample catalog. Review before running; existing rows are preserved.\nbegin;\n";
sql +=
  INITIAL_CATEGORIES.map(({ productCount, ...c }) =>
    insert("categories", { ...c, id: uuid(c.slug) }, "slug"),
  ).join("\n") + "\n";
sql +=
  INITIAL_PRODUCTS.map((p) =>
    insert("products", { ...p, id: uuid(p.sku) }, "sku"),
  ).join("\n") + "\ncommit;\n";
writeFileSync("supabase/seed.sql", sql);
const body = (text: string) =>
  text.replace(/^begin;\r?\n/m, "").replace(/\r?\ncommit;\s*$/, "");
const settings = snake(DEFAULT_SETTINGS);
const bootstrap = [
  "-- New Supabase projects only. Creates the schema, final RLS and catalog atomically.",
  "begin;",
  "do $$ begin if to_regclass('public.products') is not null or to_regclass('public.orders') is not null or to_regclass('public.system_settings') is not null then raise exception 'Existing store detected. Use the upgrade migration instead of bootstrap.'; end if; end $$;",
  readFileSync("supabase/migrations/20261120_init_schema.sql", "utf8"),
  body(
    readFileSync(
      "supabase/migrations/20261206_secure_shared_store.sql",
      "utf8",
    ),
  ),
  body(
    readFileSync(
      "supabase/migrations/20261206_verified_owner_admin.sql",
      "utf8",
    ),
  ),
  body(readFileSync("supabase/migrations/20261207_pcb_file_mime.sql", "utf8")),
  "update public.system_settings set " +
    Object.entries(settings)
      .map(([key, value]) => '"' + key + '" = ' + literal(value))
      .join(", ") +
    " where id = 'default';",
  body(sql),
  "commit;\n",
].join("\n");
writeFileSync("supabase/bootstrap.sql", bootstrap);
console.log(
  "Generated optional catalog seed: " +
    INITIAL_CATEGORIES.length +
    " categories, " +
    INITIAL_PRODUCTS.length +
    " products.",
);
