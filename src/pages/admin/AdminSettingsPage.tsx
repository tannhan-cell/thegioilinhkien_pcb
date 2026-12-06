import React, { useEffect, useState } from "react";
import { db } from "../../lib/db";
import { SystemSettings } from "../../lib/types";
import { Save, Check } from "lucide-react";
export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    db.getSettings()
      .then(setSettings)
      .catch((e) => setError(e.message));
  }, []);
  const change = (key: keyof SystemSettings, value: unknown) =>
    setSettings((s) => (s ? { ...s, [key]: value } : null));
  const groups: {
    title: string;
    fields: [keyof SystemSettings, string, string?][];
  }[] = [
    {
      title: "Thông tin cửa hàng",
      fields: [
        ["shopName", "Tên cửa hàng"],
        ["hotline", "Hotline", "tel"],
        ["zaloPhone", "Số Zalo", "tel"],
        ["email", "Email hỗ trợ", "email"],
        ["facebookUrl", "Facebook", "url"],
        ["address", "Địa chỉ liên hệ"],
      ],
    },
    {
      title: "Thông tin chủ sở hữu website",
      fields: [
        ["businessName", "Tên doanh nghiệp / hộ kinh doanh"],
        ["businessTaxCode", "Mã số thuế"],
        ["businessAddress", "Địa chỉ đăng ký"],
        [
          "registrationUrl",
          "Liên kết xác nhận thông báo / đăng ký (nếu có)",
          "url",
        ],
      ],
    },
    {
      title: "Thanh toán & giao hàng",
      fields: [
        ["bankCode", "Ngân hàng nhận tiền"],
        ["bankAccount", "Số tài khoản"],
        ["bankOwner", "Tên chủ tài khoản"],
        ["defaultShippingFee", "Phí giao hàng (₫)", "number"],
        ["freeShippingThreshold", "Miễn phí giao hàng từ (₫)", "number"],
      ],
    },
  ];
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <span className="eyebrow text-blue-600">THIẾT LẬP CHUNG</span>
        <h1 className="mt-2 text-3xl font-bold">Cài đặt cửa hàng</h1>
        <p className="mt-2 text-sm text-slate-500">
          Thông tin được dùng thống nhất trên cửa hàng và bước thanh toán.
        </p>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </p>
      )}
      {!settings && !error && <p>Đang tải cài đặt…</p>}
      {settings && (
        <form
          className="space-y-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setSaved(false);
            setError("");
            try {
              await db.saveSettings(settings);
              setSaved(true);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {groups.map((g) => (
            <section
              key={g.title}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <h2 className="mb-6 text-base font-bold">{g.title}</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {g.fields.map(([key, label, type = "text"]) => (
                  <label key={key} className="field-label">
                    {label}
                    {key === "bankCode" ? (
                      <select
                        className="field-input"
                        value={settings.bankCode}
                        onChange={(e) => {
                          change("bankCode", e.target.value);
                          change("bankName", e.target.selectedOptions[0].text);
                        }}
                      >
                        {[
                          ["MB", "MBBank"],
                          ["VCB", "Vietcombank"],
                          ["TCB", "Techcombank"],
                          ["ICB", "VietinBank"],
                          ["BIDV", "BIDV"],
                          ["ACB", "ACB"],
                        ].map(([code, label]) => (
                          <option key={code} value={code}>
                            {label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={type}
                        required={[
                          "shopName",
                          "hotline",
                          "email",
                          "defaultShippingFee",
                          "freeShippingThreshold",
                          "bankAccount",
                          "bankOwner",
                        ].includes(key)}
                        min={type === "number" ? 0 : undefined}
                        step={type === "number" ? 1 : undefined}
                        className="field-input"
                        value={String(settings[key] ?? "")}
                        onChange={(e) =>
                          change(
                            key,
                            type === "number"
                              ? e.target.valueAsNumber
                              : e.target.value,
                          )
                        }
                      />
                    )}
                  </label>
                ))}
              </div>
              {g.title.includes("chủ sở hữu") && (
                <p className="mt-5 text-xs leading-6 text-slate-400">
                  Chỉ nhập thông tin đã xác minh. Liên kết xác nhận được hiển
                  thị khi có; hệ thống không tự tạo chứng nhận pháp lý.
                </p>
              )}
            </section>
          ))}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-bold">Thông báo cửa hàng</h2>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!settings.showAnnouncement}
                onChange={(e) => change("showAnnouncement", e.target.checked)}
              />
              Hiển thị thông báo
            </label>
            <label className="field-label mt-4">
              Nội dung
              <textarea
                rows={3}
                className="field-input"
                maxLength={1000}
                value={settings.announcementText || ""}
                onChange={(e) => change("announcementText", e.target.value)}
              />
            </label>
          </section>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-500">
            <h2 className="mb-2 font-bold text-slate-900">
              Thông báo Telegram
            </h2>
            Thông báo đơn được xử lý qua hàm máy chủ <code>notify-order</code>{" "}
            và Database Webhook. Khóa bot được lưu trong Supabase Secrets; cấu
            hình theo hướng dẫn triển khai của dự án.
          </div>
          <div className="flex flex-wrap items-center justify-end gap-4">
            {saved && (
              <span
                role="status"
                className="flex items-center gap-2 text-sm text-emerald-700"
              >
                <Check size={16} />
                Đã lưu lên máy chủ
              </span>
            )}
            <button disabled={busy} className="btn-primary">
              <Save size={17} />
              {busy ? "Đang lưu…" : "Lưu cài đặt"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
