import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  apiRequest,
  clearAllOfflineUserSnapshots,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '../api/client';
import { AuthSessionResponse, SupportedLanguage, UserSummary } from '../types/api';
import { useI18n } from '../i18n/I18nContext';

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthSessionResponse>;
  register: (payload: {
    displayName: string;
    email: string;
    password: string;
    preferredLanguage: SupportedLanguage;
    createStarterChecklist: boolean;
  }) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearLocalSession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const queryClient = useQueryClient();
  const { setLanguage } = useI18n();

  const applyUser = useCallback(
    (next: UserSummary | null) => {
      setUser(next);
      if (next?.preferredLanguage) {
        setLanguage(next.preferredLanguage);
      }
    },
    [setLanguage]
  );

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiRequest<UserSummary>('/auth/me');
      applyUser(me);
    } catch {
      setAuthTokens(null);
      applyUser(null);
    }
  }, [applyUser]);

  useEffect(() => {
    (async () => {
      try {
        if (getAccessToken()) {
          const me = await apiRequest<UserSummary>('/auth/me');
          applyUser(me);
        } else {
          // Attempt cookie-backed silent session check on fresh tab
          const res = await fetch('/api/v1/auth/refresh', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          if (res.ok) {
            const data = (await res.json()) as AuthSessionResponse;
            setAuthTokens(data);
            applyUser(data.user);
          }
        }
      } catch {
        applyUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [applyUser]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthTokens(res);
    applyUser(res.user);
    queryClient.clear();
    return res;
  };

  const register = async (payload: {
    displayName: string;
    email: string;
    password: string;
    preferredLanguage: SupportedLanguage;
    createStarterChecklist: boolean;
  }) => {
    const res = await apiRequest<AuthSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthTokens(res);
    applyUser(res.user);
    queryClient.clear();
    return res;
  };

  const clearLocalSession = () => {
    setAuthTokens(null);
    clearAllOfflineUserSnapshots();
    applyUser(null);
    queryClient.clear();
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: getRefreshToken() }),
      });
    } catch {
      // Clear local session regardless of network availability
    } finally {
      clearLocalSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: Boolean(user?.roles?.includes('ROLE_ADMIN')),
        login,
        register,
        logout,
        refreshUser,
        clearLocalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
