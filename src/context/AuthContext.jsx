import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    authApi
      .me()
      .then((current) => {
        if (alive) setUser(current);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const current = await authApi.login(email, password);
    setUser(current);
    return current;
  }, []);

  const register = useCallback(async (payload) => {
    const current = await authApi.register(payload);
    setUser(current);
    return current;
  }, []);

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const current = await authApi.refreshSession();
    setUser(current);
    return current;
  }, []);

  const updateProfile = useCallback(async (patch) => {
    const updated = await authApi.updateProfile(user.id, patch);
    setUser(updated);
    return updated;
  }, [user]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, updateProfile }),
    [user, loading, login, register, logout, refresh, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider');
  return ctx;
}
