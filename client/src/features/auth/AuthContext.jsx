import { createContext, useContext, useEffect, useState } from "react";
import { api, clearTokens, refreshSession, saveTokens } from "@/api/client";
import { tokenStore } from "@/lib/tokenStore";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshSession()
      .then(() => api("/auth/me"))
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const login = async ({ email, password }) => {
    const data = await api("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await saveTokens(data);
    setUser(data.user);
  };

  const logout = async () => {
    const refreshToken = await tokenStore.get();
    await api("/auth/logout", {
      method: "POST",
      body: refreshToken ? { refreshToken } : undefined,
    }).catch(() => {});
    await clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
