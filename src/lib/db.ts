import { supabase, isSupabaseConfigured, requireSession } from "./supabase";
import {
  Product,
  Category,
  SystemSettings,
  CommerceOrder,
  PCBRequest,
} from "./types";
import {
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
} from "./mockData";
import { validateProduct, normalizePhone } from "./validation";

// The API owns shared data. Never report a successful local-only write.
const client = () => {
  if (!supabase)
    throw new Error(
      "Cửa hàng chưa kết nối máy chủ. Vui lòng liên hệ hotline để đặt hàng.",
    );
  return supabase;
};
const fields = (row: Record<string, unknown>, camel: boolean) =>
  Object.fromEntries(
    Object.entries(row)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [
        camel
          ? key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
          : key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
        value,
      ]),
  );
export const fromRow = <T>(row: unknown): T =>
  fields(row as Record<string, unknown>, true) as T;
export const toRow = (row: object) =>
  fields(row as Record<string, unknown>, false);
function checked<T>({
  data,
  error,
}: {
  data: T;
  error: { message: string; code?: string } | null;
}): T {
  if (error) {
    const message =
      error.code === "23505"
        ? "Mã SKU hoặc đường dẫn đã tồn tại. Vui lòng dùng mã khác."
        : error.code === "42501"
          ? "Bạn không có quyền thực hiện thao tác này. Vui lòng đăng nhập lại."
          : error.message;
    window.dispatchEvent(new CustomEvent("store:error", { detail: message }));
    throw new Error(message);
  }
  return data;
}
const updated = () => window.dispatchEvent(new Event("store:updated"));
export const db = {
  async getSettings(): Promise<SystemSettings> {
    if (!isSupabaseConfigured) return { ...DEFAULT_SETTINGS };
    const row = checked(
      await client()
        .from("system_settings")
        .select("*")
        .eq("id", "default")
        .single(),
    );
    return { ...DEFAULT_SETTINGS, ...fromRow<SystemSettings>(row) };
  },
  async saveSettings(settings: SystemSettings) {
    if (
      ![settings.defaultShippingFee, settings.freeShippingThreshold].every(
        (v) => Number.isFinite(v) && v >= 0,
      )
    )
      throw new Error("Phí vận chuyển không hợp lệ.");
    if (
      !["MB", "VCB", "TCB", "ICB", "BIDV", "ACB"].includes(settings.bankCode) ||
      !/^\d{6,30}$/.test(settings.bankAccount)
    )
      throw new Error("Vui lòng chọn ngân hàng và số tài khoản hợp lệ.");
    const row = toRow(settings);
    delete row.updated_at;
    delete row.telegram_bot_token;
    delete row.telegram_chat_id;
    delete row.enable_telegram_notify;
    const saved = checked(
      await client()
        .from("system_settings")
        .upsert({ ...row, id: "default" })
        .select()
        .single(),
    );
    updated();
    return fromRow<SystemSettings>(saved);
  },
  async getCategories(): Promise<Category[]> {
    if (!isSupabaseConfigured) return INITIAL_CATEGORIES;
    return checked(
      await client().from("categories").select("*").order("name"),
    ).map(fromRow<Category>);
  },
  async saveCategory(category: Category) {
    if (!category.name.trim() || !category.slug.trim())
      throw new Error("Vui lòng nhập tên danh mục.");
    const row = toRow(category);
    delete row.product_count;
    const saved = checked(
      await client().from("categories").upsert(row).select().single(),
    );
    updated();
    return fromRow<Category>(saved);
  },
  async deleteCategory(id: string) {
    const category = (await this.getCategories()).find((c) => c.id === id);
    if (
      (await this.getProducts(true)).some(
        (p) => p.categorySlug === category?.slug,
      )
    )
      throw new Error("Hãy chuyển sản phẩm sang danh mục khác trước khi xóa.");
    checked(
      await client().from("categories").delete().eq("id", id).select().single(),
    );
    updated();
  },
  async getProducts(includeHidden = false): Promise<Product[]> {
    if (!isSupabaseConfigured)
      return INITIAL_PRODUCTS.filter((p) => p.status === "active");
    let query = client()
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id");
    if (!includeHidden) query = query.eq("status", "active");
    return checked(await query).map(fromRow<Product>);
  },
  async getProductBySlug(slug: string): Promise<Product | null> {
    if (!isSupabaseConfigured)
      return (
        INITIAL_PRODUCTS.find(
          (p) => p.slug === slug && p.status === "active",
        ) || null
      );
    const row = checked(
      await client()
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("status", "active")
        .maybeSingle(),
    );
    return row ? fromRow<Product>(row) : null;
  },
  async saveProduct(product: Product) {
    validateProduct(product);
    const saved = checked(
      await client()
        .from("products")
        .upsert(
          toRow({ ...product, comparePrice: product.comparePrice ?? null }),
        )
        .select()
        .single(),
    );
    updated();
    return fromRow<Product>(saved);
  },
  async deleteProduct(id: string) {
    checked(
      await client()
        .from("products")
        .update({ status: "archived" })
        .eq("id", id)
        .select()
        .single(),
    );
    updated();
  },
  async getCommerceOrders(): Promise<CommerceOrder[]> {
    return checked(
      await client()
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),
    ).map(fromRow<CommerceOrder>);
  },
  async createCommerceOrder(
    order: Omit<CommerceOrder, "id" | "orderCode" | "createdAt">,
    requestKey = crypto.randomUUID(),
  ) {
    await requireSession();
    const row = checked(
      await client().rpc("place_commerce_order", {
        payload: {
          ...order,
          customerPhone: normalizePhone(order.customerPhone),
          requestKey,
          consentVersion: "2026-12-06",
        },
      }),
    );
    updated();
    return fromRow<CommerceOrder>(row);
  },
  async getReceipt(code: string): Promise<CommerceOrder | null> {
    await requireSession();
    const row = checked(
      await client()
        .from("orders")
        .select("*")
        .eq("order_code", code)
        .maybeSingle(),
    );
    return row ? fromRow<CommerceOrder>(row) : null;
  },
  async updateCommerceOrder(id: string, updates: Partial<CommerceOrder>) {
    const row = checked(
      await client()
        .from("orders")
        .update(
          toRow({
            paymentStatus: updates.paymentStatus,
            orderStatus: updates.orderStatus,
          }),
        )
        .eq("id", id)
        .select()
        .single(),
    );
    updated();
    return fromRow<CommerceOrder>(row);
  },
  async deleteCommerceOrder(id: string) {
    await this.updateCommerceOrder(id, { orderStatus: "cancelled" });
    return true;
  },
  async getPCBRequests(): Promise<PCBRequest[]> {
    return checked(
      await client()
        .from("pcb_requests")
        .select("*")
        .order("created_at", { ascending: false }),
    ).map(fromRow<PCBRequest>);
  },
  async createPCBRequest(
    request: Omit<PCBRequest, "id" | "orderCode" | "createdAt" | "status">,
    requestKey = crypto.randomUUID(),
  ) {
    await requireSession();
    const specs = request.specs.map(
      ({
        rawGerberFile: _raw,
        topSvg: _top,
        bottomSvg: _bottom,
        gerberAnalysis: _analysis,
        ...spec
      }) => ({
        ...spec,
        files: (spec.files || []).map(({ name, size, type, fileKey }) => ({
          name,
          size,
          type,
          fileKey,
        })),
      }),
    );
    const row = checked(
      await client().rpc("place_pcb_request", {
        payload: {
          ...request,
          customerPhone: normalizePhone(request.customerPhone),
          specs,
          requestKey,
          consentVersion: "2026-12-06",
        },
      }),
    );
    updated();
    return fromRow<PCBRequest>(row);
  },
  async updatePCBRequest(id: string, updates: Partial<PCBRequest>) {
    const row = checked(
      await client()
        .from("pcb_requests")
        .update(
          toRow({
            status: updates.status,
            statusText: updates.statusText,
            quotePrice: updates.quotePrice,
            adminNotes: updates.adminNotes,
          }),
        )
        .eq("id", id)
        .select()
        .single(),
    );
    updated();
    return fromRow<PCBRequest>(row);
  },
  async deletePCBRequest(id: string) {
    await this.updatePCBRequest(id, { status: "cancelled" });
    return true;
  },
  async lookupOrder(
    code: string,
    phone = "",
  ): Promise<{ commerce: CommerceOrder[]; pcb: PCBRequest[] }> {
    if (
      !/^(TLK|PCB)-\d{4}-[A-Z0-9]{6,12}$/i.test(code.trim()) ||
      !/^0\d{9}$/.test(normalizePhone(phone))
    )
      throw new Error("Nhập đầy đủ mã đơn hàng và số điện thoại đã đặt hàng.");
    await requireSession();
    const result = checked(
      await client().rpc("lookup_order", {
        code: code.trim().toUpperCase(),
        phone: normalizePhone(phone),
      }),
    );
    return {
      commerce: (result.commerce || []).map(fromRow<CommerceOrder>),
      pcb: (result.pcb || []).map(fromRow<PCBRequest>),
    };
  },
  getCustomerProfile(): {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
  } {
    try {
      return JSON.parse(sessionStorage.getItem("tglk_contact") || "{}");
    } catch {
      return {};
    }
  },
  saveCustomerProfile(profile: object) {
    sessionStorage.setItem("tglk_contact", JSON.stringify(profile));
  },
};
