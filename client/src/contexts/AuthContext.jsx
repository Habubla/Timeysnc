import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, userAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('timesync_token'));
  const [loading, setLoading] = useState(true);

  // Fetch user profile on mount if we have a token
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    userAPI
      .getMe()
      .then((res) => {
        setUser(res.data.user);
      })
      .catch(() => {
        // Token expired or invalid
        localStorage.removeItem('timesync_token');
        localStorage.removeItem('timesync_user');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user: u, token: t, refreshToken: rt } = res.data;
    localStorage.setItem('timesync_token', t);
    localStorage.setItem('timesync_refresh_token', rt);
    localStorage.setItem('timesync_user', JSON.stringify(u));
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const signup = useCallback(async (name, email, password, homeTimezone) => {
    const res = await authAPI.signup({ name, email, password, homeTimezone });
    const { user: u, token: t, refreshToken: rt } = res.data;
    localStorage.setItem('timesync_token', t);
    localStorage.setItem('timesync_refresh_token', rt);
    localStorage.setItem('timesync_user', JSON.stringify(u));
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error(err);
    }
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback(async (data) => {
    const res = await userAPI.updateMe(data);
    const updated = res.data.user;
    localStorage.setItem('timesync_user', JSON.stringify(updated));
    setUser(updated);
    return updated;
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, updateUser, isAuthenticated: !!token && !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
