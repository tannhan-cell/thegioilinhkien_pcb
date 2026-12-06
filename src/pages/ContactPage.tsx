import React, { useState } from "react";
import { Phone, Mail, MapPin, ArrowUpRight } from "lucide-react";
import { useStore } from "../context/StoreContext";
export const ContactPage: React.FC = () => {
  const { settings: s } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  return (
    <main className="site-container max-w-5xl py-12">
      <span className="eyebrow text-blue-600">LUÔN SẴN SÀNG ĐỒNG HÀNH</span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        Liên hệ & hỗ trợ
      </h1>
      <p className="mt-4 text-sm text-slate-500">
        Tư vấn linh kiện, báo giá dự án, hỗ trợ đơn hàng và yêu cầu về dữ liệu
        cá nhân.
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="space-y-7 rounded-2xl border border-slate-200 bg-white p-7">
          <h2 className="text-lg font-bold">{s.businessName || s.shopName}</h2>
          <a
            href={"tel:" + s.hotline.replace(/\D/g, "")}
            className="flex items-center gap-3 font-semibold text-blue-600"
          >
            <Phone size={20} />
            {s.hotline}
          </a>
          <a
            href={"mailto:" + s.email}
            className="flex items-center gap-3 break-all text-sm"
          >
            <Mail size={20} />
            {s.email}
          </a>
          <p className="flex items-start gap-3 text-sm leading-7 text-slate-500">
            <MapPin className="mt-1 shrink-0" size={20} />
            {s.businessAddress || s.address}
          </p>
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://zalo.me/" + s.zaloPhone.replace(/\D/g, "")}
            className="btn-secondary"
          >
            Tư vấn qua Zalo
            <ArrowUpRight size={17} />
          </a>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-7">
          <h2 className="text-lg font-bold">Soạn email hỗ trợ</h2>
          <p className="mt-2 text-xs leading-6 text-slate-500">
            Biểu mẫu mở ứng dụng email của bạn. Thư chỉ được gửi khi bạn xác
            nhận trong ứng dụng email.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              window.location.href =
                "mailto:" +
                s.email +
                "?subject=" +
                encodeURIComponent("Yêu cầu hỗ trợ từ " + name) +
                "&body=" +
                encodeURIComponent(
                  "Họ tên: " +
                    name +
                    "\nĐiện thoại: " +
                    phone +
                    "\n\n" +
                    message,
                );
            }}
          >
            <label className="field-label">
              Họ tên
              <input
                required
                maxLength={150}
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="field-label">
              Điện thoại (tùy chọn)
              <input
                type="tel"
                className="field-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label className="field-label">
              Nội dung
              <textarea
                required
                rows={4}
                maxLength={5000}
                className="field-input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <button className="btn-primary w-full">
              <Mail size={17} />
              Mở ứng dụng email
            </button>
          </form>
        </section>
      </div>
    </main>
  );
};
