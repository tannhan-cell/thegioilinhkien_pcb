import React, { useState } from "react";
import { db } from "../../lib/db";
import { normalizePhone } from "../../lib/validation";
import { CommerceOrder, PCBRequest } from "../../lib/types";
import { PackageSearch, Search, CircleCheck } from "lucide-react";
const labels: Record<string, string> = {
  pending_quote: "Chờ báo giá",
  quoted: "Đã báo giá",
  confirmed: "Đã xác nhận",
  producing: "Đang sản xuất",
  pending_payment: "Đã nhận đơn",
  paid: "Đã thanh toán",
  processing: "Đang chuẩn bị hàng",
  shipping: "Đang giao hàng",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};
export function OrderLookupForm({
  initialCode = "",
}: {
  initialCode?: string;
}) {
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    commerce: CommerceOrder[];
    pcb: PCBRequest[];
  } | null>(null);
  return (
    <div className="space-y-6">
      <p className="text-sm leading-6 text-slate-500">
        Nhập đầy đủ mã đơn và số điện thoại đã đặt hàng để xem tiến độ. Thông
        tin giao hàng và file thiết kế được giữ riêng tư.
      </p>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setError("");
          setResult(null);
          try {
            setResult(await db.lookupOrder(code, normalizePhone(phone)));
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field-label">
          Mã đơn hàng
          <input
            required
            autoComplete="off"
            maxLength={40}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="field-input uppercase"
            placeholder="TLK-2026-… hoặc PCB-2026-…"
          />
        </label>
        <label className="field-label">
          Số điện thoại đặt hàng
          <input
            required
            autoComplete="tel"
            inputMode="tel"
            type="tel"
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="field-input"
            placeholder="Nhập số điện thoại"
          />
        </label>
        <button disabled={busy} className="btn-primary w-full">
          <Search size={17} />
          {busy ? "Đang tra cứu…" : "Tra cứu đơn hàng"}
        </button>
      </form>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </p>
      )}
      {result && !result.commerce.length && !result.pcb.length && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500"
        >
          <PackageSearch className="mx-auto mb-3" />
          Không tìm thấy đơn hàng khớp với cả hai thông tin.
        </div>
      )}
      {result &&
        [...result.commerce, ...result.pcb].map((order) => {
          const status =
            "orderStatus" in order ? order.orderStatus : order.status;
          const amount =
            "totalAmount" in order ? order.totalAmount : order.quotePrice;
          return (
            <article
              key={order.id}
              className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="break-all text-sm">{order.orderCode}</strong>
                <span className="text-xs text-slate-400">
                  {new Date(order.createdAt).toLocaleDateString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </span>
              </div>
              <p className="mt-5 flex items-center gap-2 font-semibold text-blue-700">
                <CircleCheck size={19} />
                {labels[status] || status}
              </p>
              {amount != null && (
                <p className="mt-3 text-sm text-slate-600">
                  {"totalAmount" in order ? "Tổng đơn hàng" : "Giá báo"}:{" "}
                  <strong>{amount.toLocaleString("vi-VN")} ₫</strong>
                </p>
              )}
              <p className="mt-3 text-xs text-slate-400">
                Số điện thoại: {order.customerPhone}
              </p>
            </article>
          );
        })}
    </div>
  );
}
