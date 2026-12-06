import React, { useState, useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Cpu,
  LayoutDashboard,
  Package,
  Layers,
  ShoppingCart,
  Settings,
  LogOut,
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { isSupabaseConfigured } from "../../lib/supabase";
export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isAdmin, loading, login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const report = (e: Event) => setError((e as CustomEvent<string>).detail);
    window.addEventListener("store:error", report);
    return () => window.removeEventListener("store:error", report);
  }, []);
  const items = [
    [LayoutDashboard, "Tổng quan", ""],
    [Package, "Sản phẩm", "/products"],
    [ShoppingCart, "Đơn linh kiện", "/orders"],
    [Layers, "Yêu cầu PCB / PCBA", "/pcb-requests"],
    [Settings, "Cài đặt cửa hàng", "/settings"],
  ] as const;
  if (loading)
    return (
      <div className="p-20 text-center">Đang xác thực phiên đăng nhập…</div>
    );
  if (!isAdmin)
    return (
      <main className="min-h-screen grid place-items-center bg-slate-950 p-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 sm:p-10 shadow-xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
          >
            <Cpu size={22} /> THẾ GIỚI LINH KIỆN & PCB
          </Link>
          <div className="my-8 inline-flex rounded-2xl bg-blue-50 p-3 text-blue-600">
            <LockKeyhole size={26} />
          </div>
          <h1 className="text-2xl font-bold">Đăng nhập quản trị</h1>
          <p className="mt-2 text-sm text-slate-500">
            Quản lý cửa hàng ở mọi nơi với tài khoản được cấp quyền.
          </p>
          {!isSupabaseConfigured && (
            <p
              role="status"
              className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
            >
              Chưa kết nối Supabase. Cần cấu hình máy chủ và cấp quyền quản trị
              trước khi sử dụng.
            </p>
          )}
          <form
            className="mt-7 space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setError("");
              try {
                await login(email, password);
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="field-label">
              Email
              <input
                autoComplete="username"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
              />
            </label>
            <label className="field-label">
              Mật khẩu
              <input
                autoComplete="current-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-rose-600">
                {error}
              </p>
            )}
            <button
              disabled={busy || !isSupabaseConfigured}
              className="btn-primary w-full"
            >
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </form>
          <Link
            to="/"
            className="mt-6 block text-center text-sm text-slate-500"
          >
            ← Về cửa hàng
          </Link>
        </div>
      </main>
    );
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="md:sticky md:top-0 md:h-screen md:w-64 shrink-0 bg-[#0b1730] text-slate-300 flex flex-col">
        <Link
          to="/admin270906"
          className="flex items-center gap-3 border-b border-white/10 p-6 text-white"
        >
          <Cpu className="text-blue-400" />
          <div className="font-bold">
            TGLK & PCB
            <span className="block text-[10px] uppercase tracking-[.2em] text-slate-400">
              Quản trị cửa hàng
            </span>
          </div>
        </Link>
        <nav
          aria-label="Quản trị"
          className="flex gap-1 overflow-x-auto p-3 md:flex-col md:flex-1"
        >
          {items.map(([Icon, label, path]) => (
            <NavLink
              end
              key={path}
              to={"/admin270906" + path}
              className={({ isActive }) =>
                "flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition " +
                (isActive ? "bg-blue-600 text-white" : "hover:bg-white/5")
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden space-y-3 border-t border-white/10 p-5 md:block">
          <p className="truncate text-xs">{user?.email}</p>
          <Link to="/" className="flex justify-between text-sm">
            Xem cửa hàng
            <ArrowUpRight size={17} />
          </Link>
          <button
            onClick={() => logout().catch((e) => setError(e.message))}
            className="flex items-center gap-2 text-sm text-rose-300"
          >
            <LogOut size={16} />
            Đăng xuất
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-7xl">
          {error && (
            <p
              role="alert"
              className="mb-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"
            >
              {error}
              <button className="ml-3 underline" onClick={() => setError("")}>
                Đóng
              </button>
            </p>
          )}
          {children}
        </div>
        <button
          className="mt-8 text-sm text-slate-500 md:hidden"
          onClick={() => logout().catch((e) => setError(e.message))}
        >
          Đăng xuất
        </button>
      </main>
    </div>
  );
};
