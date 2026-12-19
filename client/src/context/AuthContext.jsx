import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { registerUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then((response) => {
        if (active) {
          setUser(response.data?.user || null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      setUser(null);
    });
    return unregister;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      const signedInUser = response.data?.user || null;
      setUser(signedInUser);
      return signedInUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      const createdUser = response.data?.user || null;
      setUser(createdUser);
      return createdUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local auth state even if the network request fails
    } finally {
      setUser(null);
    }
  }, []);

  const loginWithGoogle = useCallback(() => {
    const baseUrl = (api.defaults.baseURL || 'http://localhost:5000/api').replace(/\/$/, '');
    window.location.assign(`${baseUrl}/auth/google`);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        loginWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
