import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, AuthResponse, loadToken, setToken, User } from './api';

type Ctx = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>(null as unknown as Ctx);

export const DEMO = {
  customer: { email: 'alex@velora.app', password: 'velora123' },
  pro: { email: 'emma@velora.app', password: 'velora123' },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (await loadToken()) setUser(await api<User>('/api/me'));
      } catch {
        await setToken(null);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const finish = useCallback(async (r: AuthResponse) => {
    await setToken(r.token);
    setUser(r.user);
    return r.user;
  }, []);

  const value = useMemo<Ctx>(() => ({
    user,
    ready,
    login: async (email, password) => finish(await api<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } })),
    register: async (name, email, password) =>
      finish(await api<AuthResponse>('/api/auth/register', { method: 'POST', body: { name, email, password } })),
    logout: async () => {
      await setToken(null);
      setUser(null);
    },
  }), [user, ready, finish]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
