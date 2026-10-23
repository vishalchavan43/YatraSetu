import { AuthSessionResponse, ChecklistItem } from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const SESSION_KEY = 'yatrasetu.session.v1';

export class ApiClientError extends Error {
  status: number;
  code: string;
  validationErrors?: Record<string, string> | null;

  constructor(status: number, code: string, message: string, validationErrors?: Record<string, string> | null) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.validationErrors = validationErrors;
  }
}

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  xsrfToken?: string;
}

let memoryTokens: StoredTokens | null = (() => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
})();

export function setAuthTokens(session: Pick<AuthSessionResponse, 'accessToken' | 'refreshToken' | 'xsrfToken'> | null) {
  if (!session) {
    memoryTokens = null;
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Safe fallback
    }
    return;
  }
  memoryTokens = {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    xsrfToken: session.xsrfToken,
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(memoryTokens));
  } catch {
    // Safe fallback
  }
}

export function getAccessToken(): string | null {
  return memoryTokens?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return memoryTokens?.refreshToken ?? null;
}

function readCookieValue(name: string): string | null {
  const parts = document.cookie.split(';').map((c) => c.trim());
  for (const part of parts) {
    if (part.startsWith(`${name}=`)) {
      return decodeURIComponent(part.slice(name.length + 1));
    }
  }
  return null;
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function attemptSilentRefresh(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }
  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: memoryTokens?.refreshToken ?? null }),
      });
      if (!res.ok) {
        setAuthTokens(null);
        return false;
      }
      const data = (await res.json()) as AuthSessionResponse;
      setAuthTokens(data);
      return true;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();
  return activeRefreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryTokens?.accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryTokens.accessToken}`);
  }
  const xsrf = readCookieValue('XSRF-TOKEN') || memoryTokens?.xsrfToken;
  if (xsrf && !headers.has('X-XSRF-TOKEN')) {
    headers.set('X-XSRF-TOKEN', xsrf);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (
    res.status === 401 &&
    retryOn401 &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await attemptSilentRefresh();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let parsed: { code?: string; message?: string; validationErrors?: Record<string, string> } | null = null;
    try {
      parsed = await res.json();
    } catch {
      // Non-JSON error response
    }
    throw new ApiClientError(
      res.status,
      parsed?.code || `HTTP_${res.status}`,
      parsed?.message || `Request failed (${res.status})`,
      parsed?.validationErrors
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

// Scoped read-only offline checklist cache (cleared immediately on sign-out so shared devices never leak items)
const OFFLINE_CHECKLIST_PREFIX = 'yatrasetu.offline.checklist.';

export function saveOfflineChecklistSnapshot(userId: string, items: ChecklistItem[]) {
  try {
    localStorage.setItem(OFFLINE_CHECKLIST_PREFIX + userId, JSON.stringify({ savedAt: new Date().toISOString(), items }));
  } catch {
    // Ignore quota errors
  }
}

export function loadOfflineChecklistSnapshot(userId: string): { savedAt: string; items: ChecklistItem[] } | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CHECKLIST_PREFIX + userId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAllOfflineUserSnapshots() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(OFFLINE_CHECKLIST_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // Safe fallback
  }
}
