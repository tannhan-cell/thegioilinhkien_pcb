import { supabase, requireSession } from "./supabase";
const BUCKET = "pcb-files";
export const fileStorage = {
  async saveFile(
    _key: string,
    file: File | Blob,
    originalName?: string,
  ): Promise<string> {
    if (!supabase)
      throw new Error(
        "Chưa kết nối kho file. Vui lòng liên hệ cửa hàng để gửi thiết kế.",
      );
    const name =
      originalName || (file instanceof File ? file.name : "attachment.zip");
    if (
      !/\.(zip|gbr|ger|gtl|gbl|gts|gbs|gto|gbo|gko|drl|csv|xlsx|xls|pdf|txt)$/i.test(
        name,
      ) ||
      file.size === 0 ||
      file.size > 20 * 1024 * 1024
    )
      throw new Error(
        "File phải là Gerber, ZIP, BOM, PDF hoặc CSV và không vượt quá 20 MB.",
      );
    const owner = await requireSession();
    const key =
      owner +
      "/" +
      crypto.randomUUID() +
      "/" +
      name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(key, file, {
        contentType: "application/octet-stream",
        upsert: false,
      });
    if (error)
      throw new Error("Không tải được file lên máy chủ. Vui lòng thử lại.");
    return key;
  },
  async getFile(key: string): Promise<Blob | null> {
    if (!supabase) throw new Error("Chưa kết nối kho file.");
    const { data, error } = await supabase.storage.from(BUCKET).download(key);
    if (error)
      throw new Error("Không tải được file. Vui lòng kiểm tra quyền truy cập.");
    return data;
  },
  downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  async deleteFile(key: string) {
    if (!supabase) return false;
    const { error } = await supabase.storage.from(BUCKET).remove([key]);
    if (error) throw error;
    return true;
  },
};
