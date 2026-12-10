const ENV_ORIGIN = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const API_BASE = ENV_ORIGIN ? (ENV_ORIGIN.endsWith("/api") ? ENV_ORIGIN : `${ENV_ORIGIN}/api`) : "/api";

export function getAuthToken() {
  try { return window.localStorage.getItem("ethio_uni_token") || ""; } catch { return ""; }
}

export async function apiFetch(endpoint, options = {}) {
  let cleanEndpoint = String(endpoint || "").trim();
  if (!cleanEndpoint.startsWith("/")) cleanEndpoint = `/${cleanEndpoint}`;
  if (API_BASE.endsWith("/api") && cleanEndpoint.startsWith("/api/")) cleanEndpoint = cleanEndpoint.slice(4);

  const token = getAuthToken();
  const headers = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${cleanEndpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error || data?.message || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
