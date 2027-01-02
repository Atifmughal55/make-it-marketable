import { isNative } from "@/lib/platform";
import { tokenStore } from "@/lib/tokenStore";

const BASE = `${import.meta.env.VITE_API_URL || ""}/api/v1`;
let accessToken = null;
let refreshing = null;

const headers = (json) => ({
  ...(json && { "Content-Type": "application/json" }),
  ...(isNative() && { "X-Client": "mobile" }),
  ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
});

export async function saveTokens(data) {
  accessToken = data.accessToken;
  if (data.refreshToken) await tokenStore.set(data.refreshToken);
}

export async function clearTokens() {
  accessToken = null;
  await tokenStore.clear();
}

// Ek waqt mein sirf ek refresh, kyunke token har dafa badalta hai
export function refreshSession() {
  refreshing ??= (async () => {
    const body = isNative()
      ? JSON.stringify({ refreshToken: await tokenStore.get() })
      : undefined;
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: headers(body),
      body,
    });
    if (!res.ok) throw new Error("Please log in");
    await saveTokens(await res.json());
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function api(path, { method = "GET", body } = {}, retry = true) {
  const res = await fetch(BASE + path, {
    method,
    headers: headers(body),
    body: body && JSON.stringify(body),
  });

  if (res.status === 401 && retry && accessToken) {
    await refreshSession();
    return api(path, { method, body }, false);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error(data?.message || `Error ${res.status}`), {
      status: res.status,
    });
  }
  return data;
}
