import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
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
console.log(
  "Generated optional catalog seed: " +
    INITIAL_CATEGORIES.length +
    " categories, " +
    INITIAL_PRODUCTS.length +
    " products.",
);
