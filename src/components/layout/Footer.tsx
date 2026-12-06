import React from "react";
import { Link } from "react-router-dom";
import { Cpu, ArrowUpRight, Phone, Mail } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { safeUrl } from "../../lib/validation";
export const Footer: React.FC = () => {
  const { settings: s } = useStore();
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="site-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.1fr]">
        <div>
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-bold text-slate-900"
          >
            <Cpu className="text-blue-600" />
            THẾ GIỚI LINH KIỆN & PCB
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-7 text-slate-500">
            Linh kiện điện tử, gia công mạch in và lắp ráp. Đồng hành cùng ý
            tưởng của bạn.
          </p>
          <p className="mt-5 text-xs leading-6 text-slate-400">
            {s.businessName || s.shopName}
            <br />
            {s.businessAddress || s.address}
            {s.businessTaxCode && (
              <>
                <br />
                Mã số thuế: {s.businessTaxCode}
              </>
            )}
          </p>
        </div>
        <div>
          <h3 className="footer-title">Khám phá</h3>
          <div className="footer-links">
            <Link to="/products">Linh kiện điện tử</Link>
            <Link to="/pcb-quote">Gia công PCB</Link>
            <Link to="/pcb-assembly">Lắp ráp PCBA</Link>
            <Link to="/order-lookup">Tra cứu đơn hàng</Link>
          </div>
        </div>
        <div>
          <h3 className="footer-title">Thông tin & hỗ trợ</h3>
          <div className="footer-links">
            <Link to="/policy">Mua hàng & đổi trả</Link>
            <Link to="/privacy">Bảo vệ dữ liệu cá nhân</Link>
            <Link to="/terms">Điều khoản sử dụng</Link>
            <Link to="/contact">Liên hệ & khiếu nại</Link>
          </div>
        </div>
        <div>
          <h3 className="footer-title">Kết nối với chúng tôi</h3>
          <div className="footer-links">
            <a
              className="flex items-center gap-2"
              href={"tel:" + s.hotline.replace(/\D/g, "")}
            >
              <Phone size={15} />
              {s.hotline}
            </a>
            <a
              className="flex break-all items-center gap-2"
              href={"mailto:" + s.email}
            >
              <Mail size={15} />
              {s.email}
            </a>
            <a
              href={"https://zalo.me/" + s.zaloPhone.replace(/\D/g, "")}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2"
            >
              Tư vấn qua Zalo
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="site-container flex flex-wrap justify-between gap-3 py-5 text-[11px] text-slate-400">
          <span>
            © {new Date().getFullYear()} {s.shopName}.
          </span>
          {s.registrationUrl && safeUrl(s.registrationUrl) && (
            <a href={s.registrationUrl} target="_blank" rel="noreferrer">
              Thông tin công khai về website
            </a>
          )}
          <span>Thiết kế cho mọi màn hình · VND</span>
        </div>
      </div>
    </footer>
  );
};
