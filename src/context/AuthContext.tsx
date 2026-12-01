import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { authService } from '../api/authService';
import { subscribeStorageChanges } from '../api/storage';
import type { ClientProfile, PublicUser, UserRole } from '../types/domain';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  signup: (input: {
    fullName: string;
    email: string;
    password: string;
    profile: ClientProfile;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const current = await authService.getCurrentSession();
      setUser(current);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
    const unsubscribe = subscribeStorageChanges(() => {
      void refreshSession();
    });
    return unsubscribe;
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await authService.login(email, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const signup = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      profile: ClientProfile;
    }) => {
      const created = await authService.signup(input);
      setUser(created);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, refreshSession, login, signup, logout, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  }
  return ctx;
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'client':
      return '/client/rechercher';
    case 'gerant':
      return '/gerant/occupation';
    case 'agent_suivi':
      return '/suivi/planning';
    case 'agent_paiement':
      return '/paiement/encaissements';
  }
}
