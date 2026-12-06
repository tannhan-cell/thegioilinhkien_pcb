import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import { db } from "../lib/db";
import { Product, Category, SystemSettings } from "../lib/types";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { DEFAULT_SETTINGS } from "../lib/mockData";
type Store = {
  products: Product[];
  categories: Category[];
  settings: SystemSettings;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
};
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++revision.current;
    try {
      const [p, c, s] = await Promise.all([
        db.getProducts(),
        db.getCategories(),
        db.getSettings(),
      ]);
      if (current !== revision.current) return;
      setProducts(p);
      setCategories(c);
      setSettings(s);
      setError("");
    } catch {
      if (current === revision.current)
        setError(
          "Chưa cập nhật được dữ liệu cửa hàng. Vui lòng kiểm tra kết nối và thử lại.",
        );
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    const interval = window.setInterval(resume, 30000);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("store:updated", resume);
    const channel = supabase
      ?.channel("public-catalog")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        resume,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "categories" },
        resume,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "system_settings" },
        resume,
      )
      .subscribe();
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("store:updated", resume);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [refresh]);
  return (
    <Context.Provider
      value={{ products, categories, settings, loading, error, refresh }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error("Thiếu StoreProvider");
  return value;
}
export function StoreStatus() {
  const { error, refresh, settings } = useStore();
  if (error)
    return (
      <div
        role="alert"
        className="bg-rose-50 px-4 py-3 text-center text-sm text-rose-800"
      >
        {error}{" "}
        <button className="font-semibold underline" onClick={() => refresh()}>
          Thử lại
        </button>
      </div>
    );
  if (!isSupabaseConfigured)
    return (
      <div
        role="status"
        className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
      >
        Đặt hàng trực tuyến đang bảo trì · Danh mục và giá chỉ để tham khảo.
        Liên hệ{" "}
        <a
          className="font-semibold underline"
          href={"tel:" + settings.hotline.replace(/\D/g, "")}
        >
          {settings.hotline}
        </a>{" "}
        để xác nhận và đặt hàng.
      </div>
    );
  return null;
}
