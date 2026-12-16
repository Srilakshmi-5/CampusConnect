import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser, EligibilityYear, UserRole } from '@shared/types';
import { authService } from '../services/cognito';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  isMockMode: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginDemo: (role: UserRole) => Promise<AuthUser>;
  register: (params: {
    name: string;
    email: string;
    password: string;
    yearOfStudy: EligibilityYear;
  }) => Promise<{ needsConfirmation: boolean }>;
  confirmRegistration: (email: string, code: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .getCurrentSession()
      .then((session) => {
        if (!active) return;
        if (session) {
          setUser(session.user);
          setToken(session.token);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await authService.signIn(email, password);
    setUser(session.user);
    setToken(session.token);
    return session.user;
  }, []);

  const loginDemo = useCallback(async (role: UserRole) => {
    const session = await authService.signInDemo(role);
    setUser(session.user);
    setToken(session.token);
    return session.user;
  }, []);

  const register = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      yearOfStudy: EligibilityYear;
    }) => {
      const result = await authService.signUp(params);
      if (result.session) {
        setUser(result.session.user);
        setToken(result.session.token);
      }
      return { needsConfirmation: result.needsConfirmation };
    },
    []
  );

  const confirmRegistration = useCallback(async (email: string, code: string) => {
    await authService.confirmSignUp(email, code);
  }, []);

  const logout = useCallback(() => {
    authService.signOut();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isAdmin: Boolean(user?.role === 'admin'),
        isLoading,
        isMockMode: authService.isMockMode(),
        login,
        loginDemo,
        register,
        confirmRegistration,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
