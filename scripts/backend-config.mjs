// Build-time preflight: an invalid project must not produce fake successful orders.
// Transient outages retain the configured backend and surface a runtime error.
export async function backendConfig(url, key, mode, request = fetch) {
  if (!url || !key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
    return { enabled: false, reason: "missing configuration" };
  }
  let role;
  try {
    role = JSON.parse(
      Buffer.from(key.split(".")[1], "base64url").toString(),
    ).role;
  } catch {}
  if (role === "service_role" || key.startsWith("sb_secret_")) {
    throw new Error(
      "A private Supabase key cannot be included in the browser application.",
    );
  }
  if (mode === "test") return { enabled: true };
  try {
    const response = await request(url + "/auth/v1/settings", {
      headers: { apikey: key },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401 || response.status === 403) {
      return { enabled: false, reason: "invalid public key" };
    }
    return { enabled: true };
  } catch (error) {
    if (error.cause?.code === "ENOTFOUND" || error.code === "ENOTFOUND") {
      return { enabled: false, reason: "project DNS unavailable" };
    }
    return { enabled: true };
  }
}
