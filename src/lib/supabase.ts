import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseUrl) &&
  !/your-|placeholder/.test(supabaseUrl + supabaseAnonKey),
);

// Fallback or real client
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

let pendingSession: Promise<string> | null = null;
export async function requireSession(): Promise<string> {
  if (!supabase)
    throw new Error("Cửa hàng chưa kết nối máy chủ. Vui lòng liên hệ hotline.");
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session) return data.session.user.id;
  if (!pendingSession)
    pendingSession = supabase.auth
      .signInAnonymously()
      .then(({ data, error }) => {
        if (error || !data.user)
          throw new Error(
            "Chưa tạo được phiên đặt hàng. Vui lòng thử lại hoặc liên hệ cửa hàng.",
          );
        return data.user.id;
      })
      .finally(() => {
        pendingSession = null;
      });
  return pendingSession;
}
