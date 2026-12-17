import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/Api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const response = await authAPI.login({ username, password });
    const userData = response.data.user;
    const tokenData = response.data.token;
    setUser(userData);
    setToken(tokenData);
    localStorage.setItem('auth_token', tokenData);
    localStorage.setItem('user', JSON.stringify(userData));
    return userData;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (e) {
      // ignore
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  };

  const updateUser = async (data) => {
    const response = await authAPI.updateUser(data);
    const updatedUser = response.data;
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    return updatedUser;
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isEmployee: user?.role === 'EMPLOYEE',
    isTeamLead: user?.role === 'TEAM_LEAD',
    isMonitoring: user?.role === 'MONITORING_CONTROL',
    isConstructionManager: user?.role === 'CONSTRUCTION_MANAGER',
    isVehicleSection: user?.role === 'VEHICLE_SECTION',
    isGM: user?.role === 'GM',
    isFinance: user?.role === 'FINANCE',
    isDriver: user?.role === 'DRIVER',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
