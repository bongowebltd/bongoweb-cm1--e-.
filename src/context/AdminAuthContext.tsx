import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, setAdminCsrfToken } from '../lib/api';
import type { AdminUser } from '../types';

interface AdminAuthContextValue {
  admin: AdminUser | null;
  loading: boolean;
  needsBootstrap: boolean;
  isLocalDev: boolean;
  login: (username: string, password: string) => Promise<AdminUser>;
  bootstrap: (payload: {
    username: string;
    password: string;
    fullName: string;
    email?: string;
  }) => Promise<AdminUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [isLocalDev, setIsLocalDev] = useState(false);

  const refreshSession = async () => {
    setLoading(true);
    try {
      const status = await apiFetch<{
        needsBootstrap: boolean;
        isLocalDev: boolean;
      }>('/api/admin/auth/status');
      setNeedsBootstrap(status.needsBootstrap);
      setIsLocalDev(status.isLocalDev);

      const me = await apiFetch<{ admin: AdminUser; csrfToken: string }>(
        '/api/admin/auth/me'
      );
      setAdmin(me.admin);
      setAdminCsrfToken(me.csrfToken);
    } catch {
      setAdmin(null);
      setAdminCsrfToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  const login = async (username: string, password: string) => {
    const res = await apiFetch<{ admin: AdminUser; csrfToken: string }>(
      '/api/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
    setAdmin(res.admin);
    setAdminCsrfToken(res.csrfToken);
    setNeedsBootstrap(false);
    return res.admin;
  };

  const bootstrap = async (payload: {
    username: string;
    password: string;
    fullName: string;
    email?: string;
  }) => {
    const res = await apiFetch<{ admin: AdminUser; csrfToken: string }>(
      '/api/admin/auth/bootstrap',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    setAdmin(res.admin);
    setAdminCsrfToken(res.csrfToken);
    setNeedsBootstrap(false);
    return res.admin;
  };

  const logout = async () => {
    try {
      await apiFetch('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      setAdmin(null);
      setAdminCsrfToken(null);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        needsBootstrap,
        isLocalDev,
        login,
        bootstrap,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
