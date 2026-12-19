import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  // Central place to store token + user after any successful auth step.
  const completeAuth = (accessToken, userData) => {
    localStorage.setItem('token', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { access_token, user: userData } = response.data;
      completeAuth(access_token, userData);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      if (error.response) {
        const detail = error.response.data?.detail;

        // Backend returns 403 with detail = {message, requires_otp, email}
        // when the account exists but email isn't verified.
        if (
          error.response.status === 403 &&
          detail &&
          typeof detail === 'object' &&
          detail.requires_otp
        ) {
          return {
            success: false,
            requires_otp: true,
            email: detail.email || email,
          };
        }

        // detail may be a string (normal errors) or an object (unexpected).
        const message =
          typeof detail === 'string'
            ? detail
            : detail?.message || 'Login failed';
        return { success: false, error: message };
      } else if (error.request) {
        return {
          success: false,
          error: 'Cannot connect to server. Make sure backend is running on port 8000.',
        };
      } else {
        return { success: false, error: error.message || 'An error occurred' };
      }
    }
  };

  // Signup now only creates the user and triggers an OTP email.
  // It does NOT store a token — the user isn't verified yet.
  const signup = async (userData) => {
    try {
      const response = await api.post('/auth/signup', userData);
      const { requires_otp, email } = response.data;
      return { success: true, requires_otp: !!requires_otp, email };
    } catch (error) {
      console.error('Signup error:', error);
      if (error.response) {
        const detail = error.response.data?.detail;
        const message =
          typeof detail === 'string'
            ? detail
            : detail?.message || 'Server error occurred';
        return { success: false, error: message };
      } else if (error.request) {
        return {
          success: false,
          error: 'Cannot connect to server. Make sure backend is running on port 8000.',
        };
      } else {
        return { success: false, error: error.message || 'An error occurred' };
      }
    }
  };

  // Verify signup OTP -> backend returns token + user -> store them.
  const verifyOtp = async (email, otp_code, purpose = 'signup') => {
    try {
      const response = await api.post('/auth/verify-otp', {
        email,
        otp_code,
        purpose,
      });
      const { access_token, user: userData } = response.data;
      completeAuth(access_token, userData);
      return { success: true };
    } catch (error) {
      console.error('Verify OTP error:', error);
      if (error.response) {
        const detail = error.response.data?.detail;
        const message =
          typeof detail === 'string'
            ? detail
            : detail?.message || 'Invalid or expired OTP';
        return { success: false, error: message };
      } else if (error.request) {
        return { success: false, error: 'Cannot connect to server.' };
      } else {
        return { success: false, error: error.message || 'An error occurred' };
      }
    }
  };

  const resendOtp = async (email, purpose = 'signup') => {
    try {
      await api.post('/auth/resend-otp', { email, purpose });
      return { success: true };
    } catch (error) {
      console.error('Resend OTP error:', error);
      if (error.response) {
        const detail = error.response.data?.detail;
        const message =
          typeof detail === 'string'
            ? detail
            : detail?.message || 'Could not resend OTP';
        return { success: false, error: message };
      }
      return { success: false, error: 'Could not resend OTP' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        verifyOtp,
        resendOtp,
        completeAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);