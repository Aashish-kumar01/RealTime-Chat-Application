import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('chat_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('chat_token') || null);
  const [loading, setLoading] = useState(true);

  // Validate active session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('chat_token');
      if (storedToken) {
        try {
          const res = await authService.getMe();
          if (res.success && res.data) {
            setUser(res.data);
            localStorage.setItem('chat_user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.warn('[AuthContext] Session invalid or expired:', err.message);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();

    const handleLogoutEvent = () => logout();
    window.addEventListener('auth:logout', handleLogoutEvent);
    return () => window.removeEventListener('auth:logout', handleLogoutEvent);
  }, []);

  const login = async (identifier, password) => {
    const res = await authService.login({ identifier, password });
    if (res.success && res.data) {
      const userData = res.data;
      const userToken = res.data.token;

      setUser(userData);
      setToken(userToken);
      localStorage.setItem('chat_token', userToken);
      localStorage.setItem('chat_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error(res.message || 'Login failed');
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res.success && res.data) {
      const newUser = res.data;
      const userToken = res.data.token;

      setUser(newUser);
      setToken(userToken);
      localStorage.setItem('chat_token', userToken);
      localStorage.setItem('chat_user', JSON.stringify(newUser));
      return newUser;
    }
    throw new Error(res.message || 'Registration failed');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('chat_token');
    localStorage.removeItem('chat_user');
  };

  const updateProfile = async (profileData) => {
    const res = await authService.updateProfile(profileData);
    if (res.success && res.data) {
      const updatedUser = { ...user, ...res.data };
      setUser(updatedUser);
      localStorage.setItem('chat_user', JSON.stringify(updatedUser));
      return updatedUser;
    }
    throw new Error(res.message || 'Failed to update profile');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        loading,
        login,
        register,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

