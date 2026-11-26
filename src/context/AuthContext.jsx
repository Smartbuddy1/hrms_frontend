import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/hrms';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [sessionCheck, setSessionCheck] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const expire = () => setUser(null);
    api('/auth/me', { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setUser(result.user); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) setUser(null);
        else setSessionError(error.message);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    window.addEventListener('hrms:session-expired', expire);
    return () => {
      controller.abort();
      window.removeEventListener('hrms:session-expired', expire);
    };
  }, [sessionCheck]);

  function retrySession() {
    setSessionError('');
    setLoading(true);
    setSessionCheck(value => value + 1);
  }

  async function login(mobile, password) {
    const result = await api('/auth/login', { method: 'POST', body: { mobile, password } });
    setSessionError('');
    setUser(result.user);
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout, loading, sessionError, retrySession }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const hrRole = user => ['HR', 'Admin'].includes(user?.role);
