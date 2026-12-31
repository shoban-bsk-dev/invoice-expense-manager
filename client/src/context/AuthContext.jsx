import { createContext, useContext, useState, useEffect } from 'react';
import {
  getTokenFromStorage,
  getUserFromStorage,
  setTokenInStorage,
  setUserInStorage,
  removeTokenFromStorage,
  removeUserFromStorage,
} from '../authStorage';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(() => getTokenFromStorage() || null);
  const [user, setUser] = useState(() => getUserFromStorage() || null);

  useEffect(() => {
    if (token) {
      setTokenState(token);
    }
  }, []);

  const login = (newToken, newUser, rememberMe = false) => {
    setTokenInStorage(newToken, rememberMe);
    setUserInStorage(newUser, rememberMe);
    setTokenState(newToken);
    setUser(newUser);
  };

  const logout = () => {
    removeTokenFromStorage();
    removeUserFromStorage();
    setTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
