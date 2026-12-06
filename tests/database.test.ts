import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const pg = new PGlite();
await pg.exec(`
create role anon; create role authenticated;
create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.role() returns text language sql stable as $$ select current_user::text $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,primary key(bucket_id,name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;
create function storage.extension(name text) returns text language sql immutable as $$ select split_part(name,'.',-1) $$;
grant usage on schema auth,storage,public to anon,authenticated;
grant all on storage.objects to authenticated;
`);
const base = readFileSync(
  "supabase/migrations/20261120_init_schema.sql",
  "utf8",
)
  .replace(/CREATE EXTENSION[^;]*;/g, "")
  .replaceAll("uuid_generate_v4()", "gen_random_uuid()");
await pg.exec(base);
const migration = readFileSync(
  "supabase/migrations/20261206_secure_shared_store.sql",
  "utf8",
);
await pg.exec(migration);
await pg.exec(migration);
await pg.exec(readFileSync("supabase/migrations/20261207_pcb_file_mime.sql", "utf8"));
const a = randomUUID(),
  b = randomUUID(),
  admin = randomUUID(),
  p = randomUUID(),
  cat = randomUUID();
await pg.query("insert into auth.users values ($1),($2),($3)", [a, b, admin]);
await pg.query(
  "insert into public.categories(id,name,slug) values ($1,'Kit','kit')",
  [cat],
);
await pg.query(
  "insert into public.products(id,sku,name,slug,category,category_slug,brand,price,stock,status) values($1,'TEST','Kit test','kit-test','Kit','kit','Test',100000,5,'active')",
  [p],
);
await pg.query(
  "insert into public.products(sku,name,slug,category,category_slug,brand,price,stock,status) values('DRAFT','Draft','draft','Kit','kit','Test',100,5,'draft')",
);
async function actor(id: string, role = "customer") {
  await pg.exec("reset role");
  await pg.query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({
      sub: id,
      app_metadata: { role },
      user_metadata: { role: "admin" },
    }),
  ]);
  await pg.exec("set role authenticated");
}
const payload = {
  customerName: "Khách thử",
  customerPhone: "0392733577",
  customerAddress: "Địa chỉ thử nghiệm",
  items: [{ productId: p, quantity: 2, price: 1 }],
  totalAmount: 230000,
  paymentMethod: "cod",
  paymentStatus: "paid",
  orderStatus: "completed",
  requestKey: randomUUID(),
  consentVersion: "2026-12-06",
};
async function rpc(name: string, value: unknown) {
  return (
    await pg.query<{ value: any }>(
      "select public." + name + "($1::jsonb) as value",
      [JSON.stringify(value)],
    )
  ).rows[0].value;
}
let count = 0;
async function check(title: string, fn: () => Promise<void>) {
  await fn();
  count++;
  console.log("✓ " + title);
}
await check("Anonymous cannot list orders or create orders", async () => {
  await pg.exec("set role anon");
  await assert.rejects(
    () => pg.query("select * from public.orders"),
    /permission denied/,
  );
  await assert.rejects(
    () => rpc("place_commerce_order", payload),
    /permission denied/,
  );
});
await actor(a);
await check(
  "Public catalog hides drafts; user_metadata cannot grant admin",
  async () => {
    assert.equal(
      (await pg.query("select * from public.products")).rows.length,
      1,
    );
    await assert.rejects(
      () =>
        pg.query(
          "insert into public.categories(name,slug) values('hack','hack')",
        ),
      /row-level security/,
    );
  },
);
let order: any;
await check(
  "Server calculates prices, ignores forged payment and reserves stock",
  async () => {
    order = await rpc("place_commerce_order", payload);
    assert.equal(Number(order.total_amount), 230000);
    assert.equal(order.payment_status, "pending");
    assert.equal(order.order_status, "pending_payment");
    assert.equal(
      Number(
        (await pg.query("select stock from public.products where id=$1", [p]))
          .rows[0].stock,
      ),
      3,
    );
  },
);
await check(
  "Retry with same key does not create duplicate or deduct stock twice",
  async () => {
    assert.equal((await rpc("place_commerce_order", payload)).id, order.id);
    assert.equal(
      Number(
        (await pg.query("select stock from public.products where id=$1", [p]))
          .rows[0].stock,
      ),
      3,
    );
  },
);
await check("Stale total rolls back stock reservation", async () => {
  await assert.rejects(
    () =>
      rpc("place_commerce_order", {
        ...payload,
        totalAmount: 2,
        requestKey: randomUUID(),
      }),
    /Giá hoặc phí/,
  );
  assert.equal(
    Number(
      (await pg.query("select stock from public.products where id=$1", [p]))
        .rows[0].stock,
    ),
    3,
  );
});
await check("Insufficient and fractional quantities rejected", async () => {
  for (const quantity of [4, -1, 1.5])
    await assert.rejects(() =>
      rpc("place_commerce_order", {
        ...payload,
        items: [{ productId: p, quantity }],
        requestKey: randomUUID(),
      }),
    );
});
await check("Consent, phone and payment method checked on server", async () => {
  for (const change of [
    { consentVersion: null },
    { customerPhone: "123" },
    { paymentMethod: "prepaid" },
  ])
    await assert.rejects(() =>
      rpc("place_commerce_order", {
        ...payload,
        ...change,
        requestKey: randomUUID(),
      }),
    );
});
await actor(b);
await check("Another customer cannot read or edit receipt", async () => {
  assert.equal((await pg.query("select * from public.orders")).rows.length, 0);
  assert.equal(
    (
      await pg.query(
        "update public.orders set payment_status='paid' where id=$1 returning *",
        [order.id],
      )
    ).rows.length,
    0,
  );
});
await check(
  "Lookup needs exact code and phone; exposes no address or files",
  async () => {
    const wrong = (
      await pg.query<{ value: any }>(
        "select public.lookup_order($1,$2) as value",
        [order.order_code, "0911111111"],
      )
    ).rows[0].value;
    assert.equal(wrong.commerce.length, 0);
    const found = (
      await pg.query<{ value: any }>(
        "select public.lookup_order($1,$2) as value",
        [order.order_code, payload.customerPhone],
      )
    ).rows[0].value.commerce[0];
    assert.equal(found.customer_address, undefined);
    assert.equal(found.customer_name, "Khách hàng");
    assert.equal(found.items.length, 0);
  },
);
await actor(a);
const path = a + "/" + randomUUID() + "/board.zip";
await pg.query(
  "insert into storage.objects(bucket_id,name) values('pcb-files',$1)",
  [path],
);
let pcb: any;
await check(
  "PCB file belongs to submitting session and is stored centrally",
  async () => {
    const value = {
      ...payload,
      requestKey: randomUUID(),
      specs: [
        {
          serviceType: "pcb",
          width: 100,
          height: 80,
          quantity: 5,
          files: [{ name: "board.zip", fileKey: path }],
        },
      ],
    };
    pcb = await rpc("place_pcb_request", value);
    assert.equal(pcb.specs[0].files[0].fileKey, path);
    await assert.rejects(
      () =>
        rpc("place_pcb_request", {
          ...value,
          requestKey: randomUUID(),
          specs: [
            { ...value.specs[0], files: [{ fileKey: b + "/not-mine.zip" }] },
          ],
        }),
      /File chưa/,
    );
  },
);
await check("Customer cannot delete attachment after submission", async () => {
  assert.equal(
    (
      await pg.query("delete from storage.objects where name=$1 returning *", [
        path,
      ])
    ).rows.length,
    0,
  );
});
await actor(b);
await check(
  "Another customer cannot download designs or upload into other namespace",
  async () => {
    assert.equal(
      (await pg.query("select * from storage.objects")).rows.length,
      0,
    );
    await assert.rejects(
      () =>
        pg.query(
          "insert into storage.objects(bucket_id,name) values('pcb-files',$1)",
          [a + "/fake.zip"],
        ),
      /row-level security/,
    );
  },
);
await actor(admin, "admin");
await check(
  "Admin can manage drafts, see orders and private files across devices",
  async () => {
    assert.equal(
      (await pg.query("select * from public.products")).rows.length,
      2,
    );
    assert.equal(
      (await pg.query("select * from public.orders")).rows.length,
      1,
    );
    assert.equal(
      (await pg.query("select * from storage.objects")).rows.length,
      1,
    );
  },
);
await check("Cancelling releases stock once and cannot reopen", async () => {
  await pg.query(
    "update public.orders set order_status='cancelled' where id=$1",
    [order.id],
  );
  await pg.query(
    "update public.orders set payment_status='refunded' where id=$1",
    [order.id],
  );
  assert.equal(
    Number(
      (await pg.query("select stock from public.products where id=$1", [p]))
        .rows[0].stock,
    ),
    5,
  );
  await assert.rejects(
    () =>
      pg.query(
        "update public.orders set order_status='processing' where id=$1",
        [order.id],
      ),
    /Đơn đã hủy/,
  );
});
await check(
  "Admin changes leave an audit trail without customer payload",
  async () => {
    const entries = (await pg.query("select * from public.admin_audit")).rows;
    assert.ok(
      entries.some(
        (row: any) => row.record_id === order.id && row.actor_id === admin,
      ),
    );
    assert.equal(entries[0].customer_phone, undefined);
  },
);
await check("Category cannot be deleted while in use", async () => {
  await assert.rejects(
    () => pg.query("delete from public.categories where id=$1", [cat]),
    /foreign key/,
  );
});
await actor(b);
await check(
  "Lookup rate limit blocks the 31st successful request in an hour",
  async () => {
    await pg.exec("reset role");
    await pg.query(
      "delete from private.request_limits where actor=$1 and action='lookup'",
      [b],
    );
    await actor(b);
    for (let i = 0; i < 30; i++)
      await pg.query("select public.lookup_order('unknown','0392733577')");
    await assert.rejects(
      () => pg.query("select public.lookup_order('unknown','0392733577')"),
      /quá nhanh/,
    );
  },
);
console.log(
  count +
    " database/security checks passed. Supabase infrastructure mocked; PostgreSQL RLS and RPCs executed.",
);
await pg.close();
