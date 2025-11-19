import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './api';
import { ACCESS_TOKEN, REFRESH_TOKEN, GOOGLE_ACCESS_TOKEN } from "./token";

// Create the AuthContext
const AuthContext = createContext({
    isAuthorized: false,
    user: null,
    login: () => {},
    logout: () => {},
});

// AuthProvider component
export const AuthProvider = ({ children }) => {
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [user, setUser] = useState(null);

    // Logout method
    const logout = useCallback(() => {
        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem(REFRESH_TOKEN);
        localStorage.removeItem(GOOGLE_ACCESS_TOKEN);
        setIsAuthorized(false);
        setUser(null);
    }, []);

    // Validate Google token
    const validateGoogleToken = useCallback(async (googleAccessToken) => {
        try {
            const res = await api.post('/api/google/validate_token/', {
                access_token: googleAccessToken,
            });
            return res.data.valid;
        } catch {
            console.error('Google token validation failed');
            return false;
        }
    }, []);

    // Refresh token method
    const refreshToken = useCallback(async () => {
        const refreshTokenValue = localStorage.getItem(REFRESH_TOKEN);
        try {
            const res = await api.post('/api/token/refresh/', {
                refresh: refreshTokenValue,
            });
            
            if (res.status === 200) {
                localStorage.setItem(ACCESS_TOKEN, res.data.access);
                const decoded = jwtDecode(res.data.access);
                setIsAuthorized(true);
                setUser(decoded);
                return true;
            }
        } catch {
            console.error('Token refresh failed');
            logout();
        }
        return false;
    }, [logout]);

    // Function to check and validate token
    const checkAuth = useCallback(async () => {
        const token = localStorage.getItem(ACCESS_TOKEN);
        const googleAccessToken = localStorage.getItem(GOOGLE_ACCESS_TOKEN);

        if (token) {
            try {
                const decoded = jwtDecode(token);
                const tokenExpiration = decoded.exp;
                const now = Date.now() / 1000;

                if (tokenExpiration < now) {
                    // Token expired, try to refresh
                    await refreshToken();
                } else {
                    // Token is valid
                    setIsAuthorized(true);
                    setUser(decoded);
                }
            } catch {
                // Invalid token
                logout();
            }
        } else if (googleAccessToken) {
            try {
                const isValid = await validateGoogleToken(googleAccessToken);
                if (isValid) {
                    setIsAuthorized(true);
                } else {
                    logout();
                }
            } catch {
                logout();
            }
        } else {
            logout();
        }
    }, [refreshToken, validateGoogleToken, logout]);

    // Login method
    const login = useCallback(async (credentials) => {
        try {
            let res;
            if (credentials.google_token) {
                // Google login
                res = await api.post('/api/google/login/', { 
                    access_token: credentials.google_token 
                });
            } else {
                // Regular login
                res = await api.post('/api/token/', credentials);
            }
    
            localStorage.setItem(ACCESS_TOKEN, res.data.access);
            
            // For regular login, also store refresh token
            if (res.data.refresh) {
                localStorage.setItem(REFRESH_TOKEN, res.data.refresh);
            }
    
            // Trigger auth check
            await checkAuth();
            return true;
        } catch {
            console.error('Login failed');
            return false;
        }
    }, [checkAuth]);

    // Check auth on mount and set up token refresh interval
    useEffect(() => {
        checkAuth();

        // Set up an interval to check and refresh token periodically
        const interval = setInterval(() => {
            checkAuth();
        }, 5 * 60 * 1000); // Check every 5 minutes

        return () => clearInterval(interval);
    }, [checkAuth]);

    return (
        <AuthContext.Provider value={{ 
            isAuthorized, 
            user, 
            login, 
            logout, 
            refreshToken 
        }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
