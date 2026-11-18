import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '@neertrace/shared';
import { api } from '../api/client';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('neertrace_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const res = await api.auth.me();
          setUser(res.data);
        } catch (err) {
          console.warn('[AuthContext] Session expired or invalid token:', err);
          logout();
        }
      } else {
        // Auto-login default citizen demo user for smooth evaluation
        try {
          const res = await api.auth.login({
            email: 'ananya.citizen@gmail.com',
            password: 'Citizen@123'
          });
          setUser(res.data.user);
          setToken(res.data.token);
          localStorage.setItem('neertrace_token', res.data.token);
        } catch (err) {
          console.error('[AuthContext] Default demo login failed:', err);
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (email: string, password: string = 'Citizen@123') => {
    const res = await api.auth.login({ email, password });
    setUser(res.data.user);
    setToken(res.data.token);
    localStorage.setItem('neertrace_token', res.data.token);
  };

  const register = async (userData: any) => {
    const res = await api.auth.register(userData);
    setUser(res.data.user);
    setToken(res.data.token);
    localStorage.setItem('neertrace_token', res.data.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('neertrace_token');
  };

  const switchDemoRole = async (targetRole: UserRole) => {
    const roleEmailMap: Record<UserRole, { email: string; pass: string }> = {
      SUPER_ADMIN: { email: 'admin@neertrace.gov.in', pass: 'Admin@123' },
      OPERATIONS_MANAGER: { email: 'ops@neertrace.gov.in', pass: 'Ops@123' },
      FIELD_WORKER: { email: 'ramesh.field@neertrace.gov.in', pass: 'Worker@123' },
      CITIZEN: { email: 'ananya.citizen@gmail.com', pass: 'Citizen@123' }
    };

    const target = roleEmailMap[targetRole];
    if (target) {
      await login(target.email, target.pass);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        switchDemoRole,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
