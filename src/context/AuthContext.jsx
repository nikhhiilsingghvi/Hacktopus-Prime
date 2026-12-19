import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, profileAPI } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session only if the server still accepts the token
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setLoading(false);
      return;
    }
    profileAPI.getProfile()
      .then(data => saveSession({ token: localStorage.getItem('token'), user: data.user }))
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return { success: true, user: data.user };
  };

  const login = async (identifier, password) => saveSession(await authAPI.login({ identifier, password }));

  const signup = async (userData) => saveSession(await authAPI.register(userData));

  const logout = () => {
    // Clear all data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const updateUser = async (updateData) => {
    const data = await profileAPI.updateProfile(updateData);
    if (updateData.newPassword) {
      const { currentPassword, newPassword } = updateData;
      const changed = await profileAPI.changePassword({ currentPassword, newPassword });
      localStorage.setItem('token', changed.token);
      setToken(changed.token);
    }
    const updated = { ...user, ...data.user };
    localStorage.setItem('user', JSON.stringify(updated));
    setUser(updated);
    return { success: true, user: updated };
  };

  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const value = {
    user,
    token,
    loading,
    login,
    signup,
    logout,
    updateUser,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
