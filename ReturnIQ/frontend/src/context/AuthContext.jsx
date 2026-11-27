import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('returniq_token'));
  const [loading, setLoading] = useState(true);

  // Rehydrate profile on mount if token exists
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('returniq_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await authAPI.getMe();
        if (response.success && response.data?.user) {
          setUser(response.data.user);
          localStorage.setItem('returniq_user', JSON.stringify(response.data.user));
        } else {
          logout();
        }
      } catch (err) {
        console.warn('Session verification failed:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    if (response.success && response.data?.token) {
      const { token: jwtToken, user: userData } = response.data;
      setToken(jwtToken);
      setUser(userData);
      localStorage.setItem('returniq_token', jwtToken);
      localStorage.setItem('returniq_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error(response.message || 'Login failed');
  };

  const register = async (userData) => {
    const response = await authAPI.register(userData);
    if (response.success && response.data?.token) {
      const { token: jwtToken, user: newUser } = response.data;
      setToken(jwtToken);
      setUser(newUser);
      localStorage.setItem('returniq_token', jwtToken);
      localStorage.setItem('returniq_user', JSON.stringify(newUser));
      return newUser;
    }
    throw new Error(response.message || 'Registration failed');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('returniq_token');
    localStorage.removeItem('returniq_user');
  };

  const updateProfile = async (profileData) => {
    const response = await authAPI.updateProfile(profileData);
    if (response.success && response.data?.user) {
      setUser(response.data.user);
      localStorage.setItem('returniq_user', JSON.stringify(response.data.user));
      return response.data.user;
    }
    throw new Error(response.message || 'Profile update failed');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user && !!token,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
