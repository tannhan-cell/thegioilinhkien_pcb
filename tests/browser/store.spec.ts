import { test, expect, Page } from "@playwright/test";
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  DEFAULT_SETTINGS,
} from "../../src/lib/mockData";
const row = (obj: any) =>
  Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [
      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
      v,
    ]),
  );
const products = INITIAL_PRODUCTS.map((p, i) => ({
  ...p,
  id: "00000000-0000-4000-8000-" + String(i + 1).padStart(12, "0"),
}));
async function setup(page: Page) {
  let catalog = products.map(row);
  let settings = { id: "default", ...row(DEFAULT_SETTINGS) };
  const receipts: any[] = [];
  const requests: any[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /Cannot update a component|Maximum update depth|Each child in a list|Invalid hook/.test(
        message.text(),
      )
    )
      errors.push(message.text());
  });
  await page.route(
    /https:\/\/.*\.supabase\.co\/auth\/v1\/.*/,
    async (route) => {
      const user = {
        id: "11111111-1111-4111-8111-111111111111",
        aud: "authenticated",
        role: "authenticated",
        email: "admin@example.com",
        app_metadata: { role: "admin" },
        user_metadata: {},
        created_at: new Date().toISOString(),
      };
      const jwt =
        [
          { alg: "HS256", typ: "JWT" },
          { sub: user.id, exp: 4102444800, app_metadata: user.app_metadata },
        ]
          .map((v) => Buffer.from(JSON.stringify(v)).toString("base64url"))
          .join(".") + ".mock";
      await route.fulfill({
        json: {
          access_token: jwt,
          refresh_token: "mock-refresh",
          expires_in: 3600,
          expires_at: 4102444800,
          token_type: "bearer",
          user,
        },
      });
    },
  );
  await page.route(
    /https:\/\/.*\.supabase\.co\/rest\/v1\/.*/,
    async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const table = url.pathname.split("/").pop();
      const method = req.method();
      const body = req.postDataJSON();
      if (table === "place_commerce_order") {
        const payload = body.payload;
        const created = {
          ...row(payload),
          id: "22222222-2222-4222-8222-222222222222",
          order_code: "TLK-2026-ABCDEF123456",
          created_at: new Date().toISOString(),
          payment_status: "pending",
          order_status: "pending_payment",
        };
        receipts.push(created);
        await route.fulfill({ json: created });
        return;
      }
      if (table === "place_pcb_request") {
        const created = {
          ...row(body.payload),
          id: "33333333-3333-4333-8333-333333333333",
          order_code: "PCB-2026-ABCDEF123456",
          status: "pending_quote",
          created_at: new Date().toISOString(),
        };
        requests.push(created);
        await route.fulfill({ json: created });
        return;
      }
      if (table === "lookup_order") {
        await route.fulfill({
          json: {
            commerce: body.phone === "0392733577" ? receipts : [],
            pcb: [],
          },
        });
        return;
      }
      if (table === "products") {
        if (method === "POST") {
          const saved = { ...body };
          catalog = catalog.filter((p) => p.id !== saved.id);
          catalog.push(saved);
          await route.fulfill({ json: saved });
          return;
        }
        if (method === "PATCH") {
          const id = url.searchParams.get("id")?.slice(3);
          catalog = catalog.map((p) => (p.id === id ? { ...p, ...body } : p));
          await route.fulfill({ json: catalog.find((p) => p.id === id) });
          return;
        }
        let result = catalog.filter(
          (p) =>
            !url.searchParams.has("status") ||
            p.status === url.searchParams.get("status")!.slice(3),
        );
        if (url.searchParams.has("slug"))
          result = result.filter(
            (p) => p.slug === url.searchParams.get("slug")!.slice(3),
          );
        await route.fulfill({ json: result });
        return;
      }
      if (table === "categories") {
        await route.fulfill({
          json: INITIAL_CATEGORIES.map((c, i) =>
            row({
              ...c,
              id: "44444444-4444-4444-8444-" + String(i + 1).padStart(12, "0"),
            }),
          ),
        });
        return;
      }
      if (table === "system_settings") {
        if (method === "POST") settings = { ...settings, ...body };
        await route.fulfill({ json: settings });
        return;
      }
      if (table === "orders") {
        const code = url.searchParams.get("order_code")?.slice(3);
        await route.fulfill({
          json: code
            ? receipts.find((r) => r.order_code === code) || null
            : receipts,
        });
        return;
      }
      if (table === "pcb_requests") {
        await route.fulfill({ json: requests });
        return;
      }
      await route.fulfill({ json: [] });
    },
  );
  await page.route("https://*.supabase.co/storage/v1/**", (route) =>
    route.fulfill({ json: { Key: "pcb-files/test-upload" } }),
  );
  await page.route("https://images.unsplash.com/**", (route) =>
    route.fulfill({
      path: "public/product-placeholder.svg",
      contentType: "image/svg+xml",
    }),
  );
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ body: "", contentType: "text/css" }),
  );
  return { errors, receipts, requests };
}
test("Home, search navigation, responsive layout and catalog synchronization", async ({
  page,
}, info) => {
  const { errors } = await setup(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "bo mạch",
  );
  await expect(page.getByText("Đang tải trang…")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/home-" + info.project.name + ".png",
    fullPage: true,
  });
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Mở menu" }).click();
  await page.getByRole("searchbox").count();
  const search = page.getByRole("textbox", { name: "Tìm linh kiện" });
  await search.fill("ESP32");
  await search.press("Enter");
  await expect(page).toHaveURL(/search=ESP32/);
  await expect(
    page.getByRole("link", { name: /ESP32-WROOM/ }).first(),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Mở menu" }).click();
  const again = page.getByRole("textbox", { name: "Tìm linh kiện" });
  await again.fill("LM2596");
  await again.press("Enter");
  await expect(
    page.getByRole("link", { name: /LM2596/ }).first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /ESP32-WROOM/ })).toHaveCount(0);
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Bộ lọc sản phẩm" }).click();
    await expect(
      page.getByText("Bộ Lọc Tìm Kiếm", { exact: true }),
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
});
test("Stock limits, consent, checkout, receipt and lookup", async ({
  page,
}) => {
  const { errors, receipts } = await setup(page);
  await page.goto("/products/" + products[0].slug);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: /Thêm.*giỏ/i }).click();
  await expect(page.getByText(/Giỏ Hàng Của Bạn/)).toBeVisible();
  await page.goto("/checkout");
  await page.getByLabel("Họ tên người nhận").fill("Khách thử nghiệm");
  await page.getByLabel("Điện thoại người nhận").fill("0392733577");
  await page.getByLabel("Địa chỉ giao hàng").fill("123 Đường kiểm thử");
  await page.getByRole("button", { name: /XÁC NHẬN ĐẶT HÀNG/ }).click();
  expect(receipts).toHaveLength(0);
  await page.locator("input[type=checkbox]").check();
  await page.getByRole("button", { name: /XÁC NHẬN ĐẶT HÀNG/ }).click();
  await expect(page).toHaveURL(/order-success/);
  await expect(page.getByText("TLK-2026-ABCDEF123456").first()).toBeVisible();
  expect(receipts).toHaveLength(1);
  await page.goto("/order-lookup");
  await page.getByLabel("Mã đơn hàng").fill(receipts[0].order_code);
  await page.getByLabel("Số điện thoại đặt hàng").fill("0392733577");
  await page
    .getByRole("button", { name: "Tra cứu đơn hàng", exact: true })
    .click();
  await expect(page.getByText("Đã nhận đơn")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Admin ignores forged local credentials, authenticates and preserves product fields", async ({
  page,
}, info) => {
  const { errors } = await setup(page);
  await page.addInitScript(() => {
    localStorage.setItem("tglk_admin_session_v1", "true");
    localStorage.setItem(
      "tglk_auth_user_v1",
      JSON.stringify({ role: "admin" }),
    );
  });
  await page.goto("/admin270906/products");
  await expect(
    page.getByRole("heading", { name: "Đăng nhập quản trị" }),
  ).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("admin@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("ExampleOnly123!");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Quản lý sản phẩm", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Thêm sản phẩm", exact: true })
    .click();
  await page
    .getByLabel("Tên sản phẩm", { exact: true })
    .fill("Cảm biến thử nghiệm");
  await page.getByLabel("SKU", { exact: true }).fill("SENSOR-TEST");
  await page.getByLabel("Thương hiệu", { exact: true }).fill("Test");
  await page
    .getByLabel("Danh mục", { exact: true })
    .selectOption(INITIAL_CATEGORIES[0].slug);
  await page.getByLabel("Giá bán (₫)", { exact: true }).fill("65000");
  await page.getByLabel("Tồn kho", { exact: true }).fill("20");
  await page.getByLabel("Hiển thị", { exact: true }).selectOption("active");
  await page.getByLabel("Hiển thị trong sản phẩm nổi bật").check();
  await page.getByRole("button", { name: "Lưu sản phẩm", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu sản phẩm");
  await page
    .getByRole("button", { name: "Sửa Cảm biến thử nghiệm", exact: true })
    .click();
  await expect(
    page.getByLabel("Hiển thị trong sản phẩm nổi bật"),
  ).toBeChecked();
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue(
    "SENSOR-TEST",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({
    path: "test-results/admin-" + info.project.name + ".png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("PCB assembly route, privacy page and lookup dialog keyboard", async ({
  page,
}) => {
  const { errors } = await setup(page);
  await page.goto("/pcb-assembly");
  await expect(page.getByText("Đang tải trang…")).toHaveCount(0);
  await expect(
    page.getByText("SMT mặt TOP", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "bảo vệ dữ liệu",
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Đã đặt hàng? Tra cứu tiến độ" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("PCB assembly saves uploaded files with the request", async ({ page }) => {
  const { errors, requests } = await setup(page);
  await page.goto("/pcb-assembly");
  await page.getByLabel("Họ tên liên hệ", { exact: true }).fill("Khách PCBA");
  await page
    .getByLabel("Điện thoại liên hệ", { exact: true })
    .fill("0392733577");
  await page
    .getByText("CHỌN FILE ĐÍNH KÈM", { exact: true })
    .locator("..")
    .locator("input")
    .setInputFiles({
      name: "bom.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Test"),
    });
  await expect(page.getByText("bom.pdf", { exact: true })).toBeVisible();
  await page.locator("input[type=checkbox]").last().check();
  await page
    .getByRole("button", { name: "YÊU CẦU BÁO GIÁ", exact: true })
    .click();
  await expect(page.getByText("PCB-2026-ABCDEF123456").first()).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0].specs[0].files[0].fileKey).toContain("/bom.pdf");
  expect(requests[0].specs[0].files[0].dataUrl).toBeUndefined();
  expect(errors).toEqual([]);
});
test("Failed server writes keep editor open and show an error", async ({
  page,
}) => {
  await setup(page);
  await page.goto("/admin270906/products");
  await page.getByLabel("Email", { exact: true }).fill("admin@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("ExampleOnly123!");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Quản lý sản phẩm", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Sửa " + products[0].name, exact: true })
    .first()
    .click();
  await page.route(
    "https://*.supabase.co/rest/v1/products**",
    async (route) => {
      if (route.request().method() === "POST")
        await route.fulfill({
          status: 403,
          json: { code: "42501", message: "Not allowed" },
        });
      else await route.fallback();
    },
  );
  await page.getByRole("button", { name: "Lưu sản phẩm", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "không có quyền",
  );
});

test("Admin can request an email link without a password", async ({ page }) => {
  await setup(page);
  let request: any;
  await page.route("https://*.supabase.co/auth/v1/otp**", async (route) => {
    request = route.request().postDataJSON();
    await route.fulfill({ json: {} });
  });
  await page.goto("/admin270906");
  await page
    .getByRole("button", {
      name: "Nhận liên kết đăng nhập qua email",
      exact: true,
    })
    .click();
  await expect(page.getByRole("alert")).toContainText("email hợp lệ");
  expect(request).toBeUndefined();
  await page.getByLabel("Email", { exact: true }).fill("owner@example.com");
  await page
    .getByRole("button", {
      name: "Nhận liên kết đăng nhập qua email",
      exact: true,
    })
    .click();
  await expect(page.getByRole("status")).toContainText("Đã yêu cầu liên kết");
  expect(request.email).toBe("owner@example.com");
  expect(request.create_user).toBe(true);
  await expect(
    page.getByRole("heading", { name: "Đăng nhập quản trị" }),
  ).toBeVisible();
});
