import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getToken } from '../services/tokenService';
import { useTeams } from './useTeams';

export interface User {
  id: number;
  email: string;
  displayName: string;
  roles: string[];
}

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  hasRole: (role: string) => boolean;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  isAuthenticated: false,
  hasRole: () => false,
  loading: true,
});

export function useAuth() {
  return useContext(AuthContext);
}

/**
 * Auth provider hook.
 *
 * Acquires a token (via Teams SSO or MSAL) and calls /api/auth/me
 * to load the authenticated user. In dev mode (no VITE_CLIENT_ID),
 * no token is sent and the backend returns the stub dev user.
 */
export function useAuthProvider() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { inTeams } = useTeams();

  const loadUser = useCallback(async () => {
    try {
      const token = await getToken(inTeams);

      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch('/api/auth/me', {
        signal: controller.signal,
        headers,
      });
      clearTimeout(timeout);

      if (!res.ok) throw new Error('Not authenticated');
      const data = await res.json();
      setCurrentUser(data.user);
    } catch {
      // API unavailable or not authenticated — render app without user
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  }, [inTeams]);

  useEffect(() => { loadUser(); }, [loadUser]);

  const hasRole = useCallback((role: string) => {
    return currentUser?.roles.includes(role) ?? false;
  }, [currentUser]);

  return {
    currentUser,
    isAuthenticated: currentUser !== null,
    hasRole,
    loading,
  };
}
