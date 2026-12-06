import { defineConfig, loadEnv } from "vite";
import { backendConfig } from "./scripts/backend-config.mjs";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const backend = await backendConfig(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_ANON_KEY,
    mode,
  );
  if (!backend.enabled)
    console.warn(
      "Shared backend unavailable: " +
        backend.reason +
        ". Publishing read-only reference catalog; online ordering disabled.",
    );
  return {
    define: backend.enabled
      ? {}
      : {
          "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(""),
          "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(""),
        },
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    server: {
      port: 3000,
      open: false,
    },
    build: {
      outDir: "dist",
      chunkSizeWarningLimit: 2000,
    },
  };
});
