import { Product } from "./types";
export const normalizePhone = (value: string) =>
  value.replace(/\D/g, "").replace(/^84(?=\d{9}$)/, "0");
export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export function safeUrl(value: string, allowImage = false): boolean {
  return (
    !value ||
    /^https:\/\//i.test(value) ||
    /^\/(?!\/)/.test(value) ||
    (allowImage &&
      /^data:image\/(png|jpeg|webp);base64,/.test(value) &&
      value.length < 500000)
  );
}
export function validateProduct(p: Product) {
  if (
    !p.name.trim() ||
    !p.sku.trim() ||
    !p.slug ||
    !p.categorySlug ||
    !p.unit.trim()
  )
    throw new Error("Hãy điền tên, SKU, danh mục và đơn vị tính.");
  if (
    !Number.isSafeInteger(p.price) ||
    p.price < 0 ||
    !Number.isSafeInteger(p.stock) ||
    p.stock < 0
  )
    throw new Error("Giá và tồn kho phải là số nguyên không âm.");
  if (
    p.comparePrice != null &&
    (!Number.isSafeInteger(p.comparePrice) || p.comparePrice <= p.price)
  )
    throw new Error("Giá niêm yết phải lớn hơn giá bán hoặc để trống.");
  if (
    !safeUrl(p.thumbnail, true) ||
    !safeUrl(p.datasheetUrl || "") ||
    p.images.some((url) => !safeUrl(url, true))
  )
    throw new Error("Ảnh và datasheet phải dùng đường dẫn HTTPS hợp lệ.");
}
