import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';
const API = `${BACKEND_URL}/api`;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // null = checking, false = logged out, object = logged in
  const [loading, setLoading] = useState(true);

  // Configure axios defaults for credentials and token
  const token = localStorage.getItem('tooth_room_token');
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  const checkAuth = async () => {
    try {
      const savedToken = localStorage.getItem('tooth_room_token');
      const response = await axios.get(`${API}/auth/me`, {
        withCredentials: true,
        headers: savedToken ? { Authorization: `Bearer ${savedToken}` } : {}
      });
      setUser(response.data.user);
    } catch (err) {
      setUser(false);
      localStorage.removeItem('tooth_room_token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password }, { withCredentials: true });
    if (response.data.access_token) {
      localStorage.setItem('tooth_room_token', response.data.access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`;
    }
    setUser(response.data.user);
    return response.data;
  };

  const logout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
    } catch (e) {
      // ignore
    } finally {
      localStorage.removeItem('tooth_room_token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
