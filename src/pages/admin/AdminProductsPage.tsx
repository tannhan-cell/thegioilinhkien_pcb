import React, { useEffect, useMemo, useState } from "react";
import { db } from "../../lib/db";
import { Category, Product } from "../../lib/types";
import { slugify } from "../../lib/validation";
import {
  Package,
  Plus,
  Search,
  Pencil,
  Archive,
  X,
  Download,
  Check,
  ImagePlus,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Dialog } from "../../components/ui/Dialog";
const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
const blank = (): Product => ({
  id: crypto.randomUUID(),
  sku: "",
  name: "",
  slug: "",
  category: "",
  categorySlug: "",
  brand: "",
  price: 0,
  stock: 0,
  unit: "Cái",
  images: [],
  thumbnail: "",
  description: "",
  attributes: [],
  status: "draft",
  isFeatured: false,
  createdAt: new Date().toISOString(),
});
export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [stock, setStock] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const refresh = async () => {
    setError("");
    try {
      const [p, c] = await Promise.all([
        db.getProducts(true),
        db.getCategories(),
      ]);
      setProducts(p);
      setCategories(c);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    setPage(1);
    setSelected([]);
  }, [search, category, status, stock]);
  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (!search ||
            [p.name, p.sku, p.brand]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase())) &&
          (!category || p.categorySlug === category) &&
          (!status || p.status === status) &&
          (!stock ||
            (stock === "empty" ? p.stock === 0 : p.stock > 0 && p.stock <= 10)),
      ),
    [products, search, category, status, stock],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 12, currentPage * 12);
  const edit = (patch: Partial<Product>) =>
    setForm((f) => (f ? { ...f, ...patch } : null));
  const open = (p?: Product) => {
    setFormError("");
    setForm(p ? structuredClone(p) : blank());
  };
  const archive = async (ids: string[]) => {
    if (
      !ids.length ||
      !confirm(
        "Lưu trữ " +
          ids.length +
          " sản phẩm? Sản phẩm sẽ được ẩn khỏi cửa hàng.",
      )
    )
      return;
    setSaving(true);
    try {
      for (const id of ids) await db.deleteProduct(id);
      setSelected([]);
      setNotice("Đã lưu trữ sản phẩm.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      await refresh();
      setSaving(false);
    }
  };
  const uploadImage = async (file?: File) => {
    if (!file) return;
    setFormError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setFormError("Ảnh JPG, PNG hoặc WebP, tối đa 5 MB.");
      return;
    }
    setImageBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const image = canvas.toDataURL("image/webp", 0.8);
      if (image.length > 450000)
        throw new Error(
          "Ảnh còn quá lớn sau khi nén. Vui lòng chọn ảnh đơn giản hơn.",
        );
      edit({
        thumbnail: image,
        images: [image, ...(form?.images || []).slice(1)],
      });
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setImageBusy(false);
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || saving || imageBusy) return;
    setSaving(true);
    setFormError("");
    try {
      const cat = categories.find((c) => c.slug === form.categorySlug);
      if (!cat) throw new Error("Vui lòng chọn danh mục.");
      await db.saveProduct({
        ...form,
        category: cat.name,
        slug: form.slug || slugify(form.name),
        thumbnail: form.thumbnail || "/product-placeholder.svg",
        images: form.images.length
          ? form.images
          : [form.thumbnail || "/product-placeholder.svg"],
      });
      setForm(null);
      setNotice("Đã lưu sản phẩm lên máy chủ.");
      await refresh();
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const exportCSV = () => {
    const cell = (v: unknown) =>
      '"' +
      String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replace(/"/g, '""') +
      '"';
    const csv =
      "\ufeff" +
      [
        [
          "SKU",
          "Tên",
          "Danh mục",
          "Thương hiệu",
          "Giá",
          "Tồn kho",
          "Trạng thái",
        ],
        ...filtered.map((p) => [
          p.sku,
          p.name,
          p.category,
          p.brand,
          p.price,
          p.stock,
          p.status,
        ]),
      ]
        .map((row) => row.map(cell).join(","))
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "san-pham.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow text-blue-600">DANH MỤC CỬA HÀNG</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Quản lý sản phẩm
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Giá, tồn kho và nội dung sản phẩm được lưu dùng chung trên máy chủ.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={exportCSV}>
            <Download size={16} />
            Xuất CSV
          </button>
          <button className="btn-primary" onClick={() => open()}>
            <Plus size={17} />
            Thêm sản phẩm
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [products.length, "Tổng sản phẩm"],
          [products.filter((p) => p.status === "active").length, "Đang bán"],
          [
            products.filter((p) => p.stock > 0 && p.stock <= 10).length,
            "Sắp hết hàng",
          ],
          [products.filter((p) => p.status === "draft").length, "Bản nháp"],
        ].map(([n, label]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold">{n}</p>
          </div>
        ))}
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
          <button onClick={refresh} className="ml-3 underline">
            Thử lại
          </button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <Check size={17} />
            {notice}
          </span>
          <button aria-label="Đóng thông báo" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <label className="relative min-w-48 flex-1">
            <Search
              className="absolute left-3 top-3 text-slate-400"
              size={17}
            />
            <input
              aria-label="Tìm sản phẩm"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tên, SKU hoặc thương hiệu…"
            />
          </label>
          <select
            aria-label="Lọc danh mục"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc trạng thái"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Mọi trạng thái</option>
            <option value="active">Đang bán</option>
            <option value="draft">Bản nháp</option>
            <option value="archived">Lưu trữ</option>
          </select>
          <select
            aria-label="Lọc tồn kho"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          >
            <option value="">Mọi mức tồn kho</option>
            <option value="low">Sắp hết (≤ 10)</option>
            <option value="empty">Hết hàng</option>
          </select>
        </div>
        {selected.length > 0 && (
          <div className="flex items-center gap-4 bg-blue-50 px-5 py-3 text-xs text-blue-800">
            Đã chọn {selected.length} sản phẩm
            <button
              disabled={saving}
              onClick={() => archive(selected)}
              className="font-bold underline"
            >
              Lưu trữ đã chọn
            </button>
          </div>
        )}
        <div className="divide-y divide-slate-100 md:hidden">
          {visible.map((p) => (
            <article key={p.id} className="p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label={"Chọn " + p.name}
                  checked={selected.includes(p.id)}
                  onChange={(e) =>
                    setSelected(
                      e.target.checked
                        ? [...selected, p.id]
                        : selected.filter((id) => id !== p.id),
                    )
                  }
                  className="mt-4"
                />
                <img
                  src={p.thumbnail || "/product-placeholder.svg"}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-xl border bg-slate-50 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => open(p)}
                    className="text-left text-sm font-semibold leading-6"
                  >
                    {p.name}
                  </button>
                  <p className="mt-1 text-xs text-slate-400">{p.sku}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 pl-6">
                <div>
                  <strong className="text-sm text-blue-700">
                    {money(p.price)}
                  </strong>
                  <p className="mt-1 text-xs text-slate-500">
                    Kho: {p.stock} {p.unit} ·{" "}
                    {p.status === "active"
                      ? "Đang bán"
                      : p.status === "draft"
                        ? "Bản nháp"
                        : "Lưu trữ"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    aria-label={"Sửa " + p.name}
                    onClick={() => open(p)}
                    className="rounded-xl bg-blue-50 p-3 text-blue-600"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    disabled={saving || p.status === "archived"}
                    aria-label={"Lưu trữ " + p.name}
                    onClick={() => archive([p.id])}
                    className="rounded-xl bg-slate-50 p-3 text-slate-500"
                  >
                    <Archive size={17} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="p-4">
                  <input
                    aria-label="Chọn trang hiện tại"
                    type="checkbox"
                    checked={
                      visible.length > 0 &&
                      visible.every((p) => selected.includes(p.id))
                    }
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [
                              ...new Set([
                                ...selected,
                                ...visible.map((p) => p.id),
                              ]),
                            ]
                          : selected.filter(
                              (id) => !visible.some((p) => p.id === id),
                            ),
                      )
                    }
                  />
                </th>
                {["Sản phẩm", "Giá bán", "Tồn kho", "Trạng thái", ""].map(
                  (t) => (
                    <th className="px-4 py-4 font-medium" key={t}>
                      {t}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="p-4">
                    <input
                      aria-label={"Chọn " + p.name}
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, p.id]
                            : selected.filter((id) => id !== p.id),
                        )
                      }
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.thumbnail || "/product-placeholder.svg"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/product-placeholder.svg";
                        }}
                        alt=""
                        className="h-12 w-12 rounded-lg border border-slate-100 bg-slate-50 object-contain"
                      />
                      <div className="max-w-sm">
                        <button
                          onClick={() => open(p)}
                          className="line-clamp-1 text-left font-semibold hover:text-blue-600"
                        >
                          {p.name}
                        </button>
                        <p className="mt-1 text-xs text-slate-400">
                          {p.sku} · {p.category}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-semibold">{money(p.price)}</td>
                  <td className="p-4">
                    <span
                      className={
                        p.stock <= 10 ? "font-semibold text-amber-600" : ""
                      }
                    >
                      {p.stock}
                    </span>
                    <span className="ml-1 text-xs text-slate-400">
                      {p.unit}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold " +
                        (p.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500")
                      }
                    >
                      {p.status === "active"
                        ? "Đang bán"
                        : p.status === "draft"
                          ? "Bản nháp"
                          : "Lưu trữ"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-1">
                      <button
                        aria-label={"Sửa " + p.name}
                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        onClick={() => open(p)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        disabled={saving || p.status === "archived"}
                        aria-label={"Lưu trữ " + p.name}
                        className="rounded-lg p-2 text-slate-400 hover:bg-amber-50"
                        onClick={() => archive([p.id])}
                      >
                        <Archive size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(loading || !filtered.length) && (
          <div className="p-12 text-center text-sm text-slate-400">
            {loading ? "Đang tải sản phẩm…" : "Không có sản phẩm phù hợp."}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-xs text-slate-500">
          <span>
            {filtered.length} sản phẩm · Trang {currentPage}/{pages}
          </span>
          <div className="flex gap-3">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ← Trước
            </button>
            <button
              disabled={currentPage === pages}
              onClick={() => setPage(currentPage + 1)}
            >
              Sau →
            </button>
          </div>
        </div>
      </div>
      <details className="rounded-2xl border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer text-sm font-semibold">
          Quản lý danh mục ({categories.length})
        </summary>
        <form
          className="mt-4 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (categoryBusy) return;
            setCategoryBusy(true);
            try {
              if (!newCategory.trim()) return;
              await db.saveCategory({
                id: crypto.randomUUID(),
                name: newCategory.trim(),
                slug: slugify(newCategory),
              });
              setNewCategory("");
              await refresh();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setCategoryBusy(false);
            }
          }}
        >
          <input
            aria-label="Tên danh mục mới"
            required
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Tên danh mục mới"
            className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm"
          />
          <button disabled={categoryBusy} className="btn-primary py-2">
            Thêm
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs"
            >
              {c.name}
              <button
                aria-label={"Xóa danh mục " + c.name}
                onClick={async () => {
                  if (!confirm("Xóa danh mục " + c.name + "?")) return;
                  try {
                    await db.deleteCategory(c.id);
                    await refresh();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      </details>
      {form && (
        <Dialog
          title={
            products.some((p) => p.id === form.id)
              ? "Chỉnh sửa sản phẩm"
              : "Thêm sản phẩm mới"
          }
          onClose={() => !saving && setForm(null)}
        >
          <form onSubmit={save}>
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
              <label className="field-label sm:col-span-2">
                Tên sản phẩm
                <input
                  className="field-input"
                  required
                  maxLength={250}
                  value={form.name}
                  onChange={(e) => edit({ name: e.target.value })}
                />
              </label>
              <label className="field-label">
                SKU
                <input
                  className="field-input"
                  required
                  maxLength={80}
                  value={form.sku}
                  onChange={(e) => edit({ sku: e.target.value })}
                />
              </label>
              <label className="field-label">
                Thương hiệu
                <input
                  className="field-input"
                  value={form.brand}
                  onChange={(e) => edit({ brand: e.target.value })}
                />
              </label>
              <label className="field-label">
                Danh mục
                <select
                  aria-label="Danh mục"
                  className="field-input"
                  required
                  value={form.categorySlug}
                  onChange={(e) => edit({ categorySlug: e.target.value })}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Đơn vị tính
                <input
                  className="field-input"
                  required
                  value={form.unit}
                  onChange={(e) => edit({ unit: e.target.value })}
                />
              </label>
              <label className="field-label">
                Giá bán (₫)
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  className="field-input"
                  value={form.price}
                  onChange={(e) => edit({ price: e.target.valueAsNumber })}
                />
              </label>
              <label className="field-label">
                Giá niêm yết (tùy chọn)
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="field-input"
                  value={form.comparePrice ?? ""}
                  onChange={(e) =>
                    edit({
                      comparePrice: e.target.value
                        ? e.target.valueAsNumber
                        : undefined,
                    })
                  }
                />
              </label>
              <label className="field-label">
                Tồn kho
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  className="field-input"
                  value={form.stock}
                  onChange={(e) => edit({ stock: e.target.valueAsNumber })}
                />
              </label>
              <label className="field-label">
                Hiển thị
                <select
                  aria-label="Hiển thị"
                  className="field-input"
                  value={form.status}
                  onChange={(e) =>
                    edit({ status: e.target.value as Product["status"] })
                  }
                >
                  <option value="draft">Bản nháp</option>
                  <option value="active">Đang bán</option>
                  <option value="archived">Lưu trữ</option>
                </select>
              </label>
              <div className="rounded-xl border border-dashed border-slate-300 p-4 sm:col-span-2">
                <div className="flex items-center gap-4">
                  <img
                    src={form.thumbnail || "/product-placeholder.svg"}
                    alt="Ảnh sản phẩm"
                    className="h-20 w-20 rounded-xl bg-slate-50 object-contain"
                  />
                  <label className="cursor-pointer text-sm font-semibold text-blue-600">
                    <ImagePlus className="mb-2" size={20} />
                    {imageBusy ? "Đang xử lý…" : "Tải ảnh sản phẩm"}
                    <input
                      disabled={imageBusy}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => uploadImage(e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-xs font-normal text-slate-400">
                      JPG, PNG, WebP · tối đa 5 MB
                    </span>
                  </label>
                </div>
                <label className="field-label mt-4">
                  Hoặc URL ảnh HTTPS
                  <input
                    className="field-input"
                    value={
                      form.thumbnail.startsWith("data:") ? "" : form.thumbnail
                    }
                    onChange={(e) =>
                      edit({
                        thumbnail: e.target.value,
                        images: [e.target.value, ...form.images.slice(1)],
                      })
                    }
                  />
                </label>
              </div>
              <label className="field-label sm:col-span-2">
                Mô tả
                <textarea
                  className="field-input"
                  rows={4}
                  value={form.description}
                  onChange={(e) => edit({ description: e.target.value })}
                />
              </label>
              <label className="field-label sm:col-span-2">
                Datasheet (HTTPS)
                <input
                  type="url"
                  className="field-input"
                  value={form.datasheetUrl || ""}
                  onChange={(e) => edit({ datasheetUrl: e.target.value })}
                />
              </label>
              <label className="field-label sm:col-span-2">
                Đường dẫn sản phẩm
                <input
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  className="field-input"
                  placeholder="Tự tạo từ tên sản phẩm"
                  value={form.slug}
                  onChange={(e) => edit({ slug: e.target.value })}
                />
              </label>
              <div className="sm:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    Thông số kỹ thuật
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      edit({
                        attributes: [
                          ...form.attributes,
                          { name: "", value: "" },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-blue-600"
                  >
                    + Thêm thông số
                  </button>
                </div>
                {form.attributes.map((a, i) => (
                  <div key={i} className="mb-2 flex gap-2">
                    <input
                      aria-label={"Tên thông số " + (i + 1)}
                      placeholder="Tên thông số"
                      required
                      className="field-input mt-0"
                      value={a.name}
                      onChange={(e) =>
                        edit({
                          attributes: form.attributes.map((x, j) =>
                            j === i ? { ...x, name: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <input
                      aria-label={"Giá trị thông số " + (i + 1)}
                      placeholder="Giá trị"
                      required
                      className="field-input mt-0"
                      value={a.value}
                      onChange={(e) =>
                        edit({
                          attributes: form.attributes.map((x, j) =>
                            j === i ? { ...x, value: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      aria-label="Xóa thông số"
                      onClick={() =>
                        edit({
                          attributes: form.attributes.filter((_, j) => j !== i),
                        })
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={!!form.isFeatured}
                  onChange={(e) => edit({ isFeatured: e.target.checked })}
                />
                Hiển thị trong sản phẩm nổi bật
              </label>
              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2"
                >
                  {formError}
                </p>
              )}
            </div>
            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-100 bg-white p-5">
              <button
                type="button"
                disabled={saving}
                className="btn-secondary"
                onClick={() => setForm(null)}
              >
                Hủy
              </button>
              <button disabled={saving || imageBusy} className="btn-primary">
                {saving ? "Đang lưu…" : "Lưu sản phẩm"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
};
