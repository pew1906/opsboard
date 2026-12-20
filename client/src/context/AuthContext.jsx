import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, restore the session if a token is saved.
  useEffect(() => {
    if (!localStorage.getItem('opsboard_token')) return setLoading(false);
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('opsboard_token'))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, payload) => {
    const res = await api.post(`/auth/${path}`, payload);
    localStorage.setItem('opsboard_token', res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('opsboard_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login: (p) => authenticate('login', p), register: (p) => authenticate('register', p), logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
