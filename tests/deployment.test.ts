import assert from "node:assert/strict";
import { backendConfig } from "../scripts/backend-config.mjs";
const url = "https://store-test.supabase.co",
  key = "test-public-key";
assert.equal((await backendConfig("", key, "production")).enabled, false);
assert.equal(
  (
    await backendConfig(url, key, "test", () => {
      throw new Error("should not connect");
    })
  ).enabled,
  true,
);
assert.equal(
  (
    await backendConfig(
      url,
      key,
      "production",
      async () => new Response("{}", { status: 200 }),
    )
  ).enabled,
  true,
);
assert.equal(
  (
    await backendConfig(
      url,
      key,
      "production",
      async () => new Response("{}", { status: 401 }),
    )
  ).enabled,
  false,
);
assert.equal(
  (
    await backendConfig(url, key, "production", async () => {
      throw Object.assign(new Error("DNS"), { cause: { code: "ENOTFOUND" } });
    })
  ).enabled,
  false,
);
assert.equal(
  (
    await backendConfig(url, key, "production", async () => {
      throw Object.assign(new Error("network"), {
        cause: { code: "ECONNRESET" },
      });
    })
  ).enabled,
  true,
);
await assert.rejects(
  () => backendConfig(url, "sb_secret_never_publish", "production"),
  /private Supabase key/,
);
console.log(
  "✓ Deployment preflight detects invalid DNS/keys, keeps transient outages visible, and rejects secret keys",
);
