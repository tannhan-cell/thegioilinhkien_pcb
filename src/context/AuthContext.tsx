import React, { createContext, useContext, useEffect, useState } from "react";
import { UserProfile } from "../lib/types";
import { supabase } from "../lib/supabase";
import type { Session } from "@supabase/supabase-js";
interface AuthContextType {
  user: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithEmailLink: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const apply = (session: Session | null) => {
      if (!active) return;
      const u = session?.user;
      setUser(
        u && !u.is_anonymous
          ? {
              id: u.id,
              name: u.email || "Quản trị viên",
              email: u.email || "",
              phone: "",
              role: u.app_metadata?.role === "admin" ? "admin" : "customer",
            }
          : null,
      );
      setLoading(false);
    };
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((_, session) =>
      apply(session),
    );
    supabase.auth.getSession().then(({ data, error }) => {
      if (!error) apply(data.session);
      else setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const login = async (email: string, password: string) => {
    if (!supabase) throw new Error("Chưa cấu hình Supabase cho cửa hàng.");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error("Email hoặc mật khẩu không chính xác.");
    if (data.user.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      throw new Error("Tài khoản chưa được cấp quyền quản trị.");
    }
  };
  const logout = async () => {
    const result = await supabase?.auth.signOut();
    if (result?.error) throw result.error;
    setUser(null);
  };
  const loginWithEmailLink = async (email: string) => {
    if (!supabase) throw new Error("Chưa cấu hình Supabase cho cửa hàng.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      throw new Error("Vui lòng nhập email hợp lệ trước khi nhận liên kết.");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.origin + "/admin270906",
      },
    });
    if (error)
      throw new Error(
        "Chưa gửi được liên kết đăng nhập. Vui lòng thử lại sau ít phút.",
      );
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === "admin",
        loading,
        login,
        loginWithEmailLink,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
export const useAuth = () => {
  const c = useContext(AuthContext);
  if (!c) throw new Error("Thiếu AuthProvider");
  return c;
};
