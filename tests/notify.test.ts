import { strict as assert } from "node:assert";
let handler: (req: Request) => Promise<Response>;
const values = new Map([
  ["WEBHOOK_SECRET", "test-webhook-secret"],
  ["TELEGRAM_BOT_TOKEN", "fake-test-token"],
  ["TELEGRAM_CHAT_ID", "test-chat"],
]);
(globalThis as any).Deno = {
  env: { get: (key: string) => values.get(key) },
  serve: (fn: typeof handler) => {
    handler = fn;
  },
};
await import("../supabase/functions/notify-order/index.ts");
const fetchOriginal = globalThis.fetch;
const sent: any[] = [];
globalThis.fetch = async (_url, init) => {
  sent.push(JSON.parse(String(init?.body)));
  return new Response("{}", { status: 200 });
};
try {
  assert.equal(
    (
      await handler!(
        new Request("https://function.test", { method: "POST", body: "{}" }),
      )
    ).status,
    401,
  );
  const event = {
    type: "INSERT",
    schema: "public",
    table: "orders",
    record: {
      order_code: "TLK-2026-ABCDEF123456",
      customer_name: "Private name",
      customer_phone: "0392733577",
      customer_address: "Private address",
    },
  };
  const response = await handler!(
    new Request("https://function.test", {
      method: "POST",
      headers: { Authorization: "Bearer test-webhook-secret" },
      body: JSON.stringify(event),
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].text.includes(event.record.order_code));
  assert.ok(!JSON.stringify(sent).includes(event.record.customer_phone));
  assert.ok(!JSON.stringify(sent).includes("Private"));
  values.delete("TELEGRAM_BOT_TOKEN");
  assert.equal(
    (
      await handler!(
        new Request("https://function.test", {
          method: "POST",
          headers: { Authorization: "Bearer test-webhook-secret" },
          body: JSON.stringify(event),
        }),
      )
    ).status,
    503,
  );
  console.log(
    "✓ Webhook requires secret, keeps customer details out of Telegram, and reports missing configuration",
  );
} finally {
  globalThis.fetch = fetchOriginal;
  delete (globalThis as any).Deno;
}
