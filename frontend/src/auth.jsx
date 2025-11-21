import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './api';
import { ACCESS_TOKEN, REFRESH_TOKEN, GOOGLE_ACCESS_TOKEN } from "./token";

const AuthContext = createContext({
    isAuthorized: false,
    user: null,
    login: () => {},
    logout: () => {},
    register: () => {},
});

export const AuthProvider = ({ children }) => {
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [user, setUser] = useState(null);

    const register = useCallback(async (userData) => {
        try {
            console.log("🔧 Envoi des données d'inscription:", userData);
            const response = await api.post("/api/user/register/", userData);
            console.log("✅ Réponse d'inscription:", response);
            
            if (response.status === 201) {
                return true;
            }
        } catch (error) {
            console.error("❌ Erreur d'inscription:", error);
            throw error;
        }
        return false;
    }, []);

    const fetchUserInfo = useCallback(async () => {
        try {
            const res = await api.get("/api/auth/user/");
            setUser(res.data);
            return res.data;
        } catch {
            console.error("Error fetching user info");
            return null;
        }
    }, []);

    const validateGoogleToken = useCallback(async (googleToken) => {
        try {
            const res = await api.post('/api/google/validate_token/', {
                access_token: googleToken,
            });
            return res.data.valid;
        } catch {
            return false;
        }
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem(REFRESH_TOKEN);
        localStorage.removeItem(GOOGLE_ACCESS_TOKEN);
        setIsAuthorized(false);
        setUser(null);
    }, []);

    // ⭐ SUPPRIMER refreshToken original et garder seulement refreshTokenFixed
    const refreshToken = useCallback(async () => {
        const refresh = localStorage.getItem(REFRESH_TOKEN);

        try {
            const res = await api.post('/api/token/refresh/', { refresh });

            if (res.status === 200) {
                localStorage.setItem(ACCESS_TOKEN, res.data.access);
                setIsAuthorized(true);
                await fetchUserInfo();
                return true;
            }

        } catch {
            console.error('Token refresh failed');
            logout();
        }
        return false;
    }, [fetchUserInfo, logout]);

    const checkAuth = useCallback(async () => {
        const token = localStorage.getItem(ACCESS_TOKEN);
        const googleAccessToken = localStorage.getItem(GOOGLE_ACCESS_TOKEN);

        if (token) {
            try {
                const decoded = jwtDecode(token);
                const now = Date.now() / 1000;

                if (decoded.exp < now) {
                    await refreshToken();
                } else {
                    setIsAuthorized(true);
                    await fetchUserInfo();
                }
            } catch {
                logout();
            }

        } else if (googleAccessToken) {
            try {
                const isValid = await validateGoogleToken(googleAccessToken);
                if (isValid) {
                    setIsAuthorized(true);
                    await fetchUserInfo();
                } else logout();

            } catch {
                logout();
            }

        } else {
            logout();
        }
    }, [refreshToken, validateGoogleToken, fetchUserInfo, logout]);

    const login = useCallback(async (credentials) => {
        try {
            let res;

            if (credentials.google_token) {
                res = await api.post('/api/google/login/', { 
                    access_token: credentials.google_token 
                });
            } else {
                res = await api.post('/api/token/', credentials);
            }

            localStorage.setItem(ACCESS_TOKEN, res.data.access);
            if (res.data.refresh) {
                localStorage.setItem(REFRESH_TOKEN, res.data.refresh);
            }

            await checkAuth();
            await fetchUserInfo();
            return true;

        } catch {
            console.error("Login failed");
            return false;
        }
    }, [checkAuth, fetchUserInfo]);

    useEffect(() => {
        checkAuth();

        const interval = setInterval(() => {
            checkAuth();
        }, 5 * 60 * 1000);

        return () => clearInterval(interval);
    }, [checkAuth]);

    return (
        <AuthContext.Provider value={{
            isAuthorized,
            user,
            login,
            logout,
            register,
            refreshToken
        }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);