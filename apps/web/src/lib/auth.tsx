"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, apiFetch } from "./api";

export type AuthUser = {
  id: number;
  email?: string;
  name?: string;
  avatar_url?: string | null;
  role?: string;
  vendor_status?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string, name?: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthTokenResponse = { user: AuthUser; token?: string };
type LoginRequest = { email: string; password: string };
type RegisterRequest = { email: string; password: string; name?: string };

/** How long to wait before asking again who this is, when the first try never got through. */
const RETRY_AFTER_MS = [800, 2500];

const saysLoggedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, try to rehydrate user from the HttpOnly cookie via /api/auth/me
  const refreshUser = useCallback(async () => {
    try {
      const me = await apiFetch<AuthUser>("/api/auth/me");
      setUser(me);
      return me;
    } catch (error: unknown) {
      // Only the server can say someone is logged out. A dropped connection can't.
      if (saysLoggedOut(error)) setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function whoIsThis() {
      for (let attempt = 0; !cancelled; attempt++) {
        try {
          const me = await apiFetch<AuthUser>("/api/auth/me");
          if (!cancelled) setUser(me);
          break;
        } catch (error: unknown) {
          if (saysLoggedOut(error) || attempt >= RETRY_AFTER_MS.length) break;
          await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS[attempt]));
        }
      }
      if (!cancelled) setIsLoading(false);
    }
    void whoIsThis();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const body: LoginRequest = { email, password };
    const res = await apiFetch<AuthTokenResponse>("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const body: RegisterRequest = { email, password, ...(name ? { name } : null) };
    const res = await apiFetch<AuthTokenResponse>("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore — we clear local state regardless
    }
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
