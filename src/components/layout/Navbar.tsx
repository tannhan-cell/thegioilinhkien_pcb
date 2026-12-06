import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Cpu,
  Search,
  ShoppingBag,
  Menu,
  X,
  Phone,
  ArrowUpRight,
  PackageSearch,
} from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useStore } from "../../context/StoreContext";
export const Navbar: React.FC<{ onOpenLookup: () => void }> = ({
  onOpenLookup,
}) => {
  const { settings } = useStore();
  const { itemCount, setIsCartOpen } = useCart();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);
  const links = [
    ["/", "Trang chủ"],
    ["/products", "Linh kiện điện tử"],
    ["/pcb-quote", "Gia công PCB"],
    ["/pcb-assembly", "Lắp ráp PCBA"],
    ["/support", "Hỗ trợ"],
    ["/contact", "Liên hệ"],
  ];
  const searchForm = (mobile = false) => (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate("/products?search=" + encodeURIComponent(search.trim()));
        setOpen(false);
      }}
      className={
        "relative " + (mobile ? "w-full" : "hidden flex-1 max-w-xl lg:block")
      }
    >
      <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
      <input
        aria-label="Tìm linh kiện"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Tìm linh kiện, mã sản phẩm, thương hiệu…"
        className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-20 text-sm"
      />
      <button className="absolute right-2 top-2 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
        Tìm kiếm
      </button>
    </form>
  );
  return (
    <header className="relative z-30 bg-white">
      <div className="bg-[#0b1730] text-slate-300">
        <div className="site-container flex min-h-9 items-center justify-between gap-4 text-[11px]">
          <span>Linh kiện cho mọi ý tưởng. Bo mạch cho mọi dự án.</span>
          <a
            className="flex shrink-0 items-center gap-2 text-white"
            href={"tel:" + settings.hotline.replace(/\D/g, "")}
          >
            <Phone size={12} />
            <span>{settings.hotline}</span>
          </a>
        </div>
      </div>
      <div className="site-container flex h-24 items-center justify-between gap-6">
        <Link
          to="/"
          aria-label="Thế Giới Linh Kiện & PCB - Trang chủ"
          className="flex min-w-0 shrink items-center gap-3"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
            <Cpu size={28} strokeWidth={1.6} />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-extrabold tracking-tight text-slate-900 sm:text-base">
              THẾ GIỚI LINH KIỆN<span className="text-blue-600"> & PCB</span>
            </span>
            <span className="block mt-1 text-[9px] tracking-[.2em] text-slate-400 sm:text-[10px]">
              COMPONENTS · PCB · ASSEMBLY
            </span>
          </span>
        </Link>
        {searchForm()}
        <div className="flex shrink-0 items-center gap-2 sm:gap-5">
          <button
            onClick={onOpenLookup}
            className="hidden items-center gap-2 text-sm font-medium text-slate-600 xl:flex"
          >
            <PackageSearch size={21} />
            Tra cứu đơn
          </button>
          <button
            aria-label={"Mở giỏ hàng, " + itemCount + " sản phẩm"}
            onClick={() => setIsCartOpen(true)}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200"
          >
            <ShoppingBag size={21} />
            <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
              {itemCount}
            </span>
          </button>
          <button
            aria-label={open ? "Đóng menu" : "Mở menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="p-2 lg:hidden"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div className="border-y border-slate-100">
        <nav
          aria-label="Điều hướng chính"
          className="site-container hidden h-14 items-center gap-8 lg:flex"
        >
          {links.map(([to, text]) => (
            <NavLink
              end={to === "/"}
              to={to}
              key={to}
              className={({ isActive }) =>
                "nav-link " + (isActive ? "active" : "")
              }
            >
              {text}
            </NavLink>
          ))}
          <Link
            to="/pcb-quote"
            className="ml-auto flex items-center gap-2 text-xs font-bold text-blue-600"
          >
            Báo giá dự án
            <ArrowUpRight size={16} />
          </Link>
        </nav>
      </div>
      {open && (
        <div className="site-container space-y-5 py-5 lg:hidden">
          {searchForm(true)}
          <nav
            aria-label="Điều hướng di động"
            className="grid grid-cols-2 gap-2"
          >
            {links.map(([to, text]) => (
              <NavLink
                key={to}
                to={to}
                className="rounded-xl bg-slate-50 p-3 text-sm"
              >
                {text}
              </NavLink>
            ))}
            <button
              onClick={() => {
                onOpenLookup();
                setOpen(false);
              }}
              className="rounded-xl bg-blue-50 p-3 text-left text-sm text-blue-700"
            >
              Tra cứu đơn hàng
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
