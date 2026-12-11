import { useCallback, useEffect, useState } from 'react';
import apiClient, {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  setUnauthorizedHandler,
  storeAuthSession,
} from '../api/client';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      return;
    }

    let isCancelled = false;

    apiClient
      .get('/auth/me')
      .then((res) => {
        if (isCancelled) return;
        const verifiedUser = res.data?.user || null;
        if (verifiedUser) {
          storeAuthSession(existingToken, verifiedUser);
          setToken(existingToken);
          setUser(verifiedUser);
        } else {
          clearAuthSession();
          setToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        if (isCancelled) return;
        clearAuthSession();
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const { token: nextToken, user: nextUser } = res.data;
    storeAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await apiClient.post('/auth/register', { name, email, password });
    const { token: nextToken, user: nextUser } = res.data;
    storeAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
