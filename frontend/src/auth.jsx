import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './api';
import { ACCESS_TOKEN, REFRESH_TOKEN, GOOGLE_ACCESS_TOKEN } from "./token";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Fonction pour récupérer les infos utilisateur
    // Fonction pour récupérer les infos utilisateur
const fetchUserInfo = useCallback(async () => {
  try {
    // ✅ on accepte token normal OU token google (jwt backend)
    const token =
      localStorage.getItem(ACCESS_TOKEN) ||
      localStorage.getItem(GOOGLE_ACCESS_TOKEN);

    if (!token) return null;

    const response = await fetch("http://localhost:8000/api/user/", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (response.ok) {
      const userData = await response.json();
      setUser(userData);
      return userData;
    }

    return null;
  } catch (error) {
    console.error("Error fetching user info:", error);
    return null;
  }
}, []);


const register = useCallback(async (userData) => {
    try {
        console.log("🔧 Envoi des données d'inscription:", userData);
        
        // ⭐⭐ CORRECTION : Utiliser la bonne URL d'inscription
        const response = await fetch('http://localhost:8000/api/user/register/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData),
        });

        console.log("✅ Réponse d'inscription:", response);
        
        if (response.status === 201) {
            // Connexion automatique après inscription
            const loginResponse = await fetch('http://localhost:8000/api/token/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: userData.username,
                    password: userData.password
                }),
            });

            if (loginResponse.ok) {
                const loginData = await loginResponse.json();
                localStorage.setItem(ACCESS_TOKEN, loginData.access);
                if (loginData.refresh) {
                    localStorage.setItem(REFRESH_TOKEN, loginData.refresh);
                }
                
                // Récupérer les infos utilisateur
                await fetchUserInfo();
                setIsAuthorized(true);
                return true;
            }
        } else {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }
    } catch (error) {
        console.error("❌ Erreur d'inscription:", error);
        throw error;
    }
    return false;
}, [fetchUserInfo]);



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
            setIsAuthorized(false);
            setUser(null);
        }
        setLoading(false);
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

            // ⭐⭐ NOUVEAU : Récupérer les infos utilisateur après connexion ⭐⭐
            await fetchUserInfo();
            setIsAuthorized(true);
            return true;

        } catch (error) {
            console.error("Login failed:", error);
            return false;
        }
    }, [fetchUserInfo]);

    useEffect(() => {
        checkAuth();

        const interval = setInterval(() => {
            checkAuth();
        }, 5 * 60 * 1000);

        return () => clearInterval(interval);
    }, [checkAuth]);

    // Fonction pour mettre à jour les données utilisateur
    const updateUser = useCallback((userData) => {
        setUser(userData);
    }, []);

    return (
        <AuthContext.Provider value={{
            isAuthorized,
            user,
            login,
            logout,
            register,
            refreshToken,
            updateUser,
            loading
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