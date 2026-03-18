import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../services/apiClient';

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
 * Production: Replace with MSAL integration.
 * This template uses a simple /api/auth/me endpoint that returns the
 * authenticated user based on the Authorization header (Entra token).
 *
 * For MSAL setup:
 *   import { useMsal } from '@azure/msal-react';
 *   const { instance, accounts } = useMsal();
 *   // Acquire token silently, attach to apiClient
 */
export function useAuthProvider() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch('/api/auth/me', { signal: controller.signal });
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
  }, []);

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
