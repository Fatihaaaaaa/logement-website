import React, { createContext, useState, useContext, useEffect, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import api from "./api";
import { ACCESS_TOKEN, REFRESH_TOKEN, GOOGLE_ACCESS_TOKEN } from "./token";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN);
    localStorage.removeItem(REFRESH_TOKEN);
    localStorage.removeItem(GOOGLE_ACCESS_TOKEN);
    setIsAuthorized(false);
    setUser(null);
  }, []);

  const fetchUserInfo = useCallback(async () => {
    try {
      const res = await api.get("/api/user/");
      setUser(res.data);
      return res.data;
    } catch (err) {
      // 401 = token invalide/expiré
      return null;
    }
  }, []);

  const refreshToken = useCallback(async () => {
    const refresh = localStorage.getItem(REFRESH_TOKEN);
    if (!refresh) return false;

    try {
      const res = await api.post("/api/token/refresh/", { refresh });
      if (res.status === 200 && res.data?.access) {
        localStorage.setItem(ACCESS_TOKEN, res.data.access);
        setIsAuthorized(true);
        await fetchUserInfo();
        return true;
      }
    } catch (e) {
      console.error("Token refresh failed:", e);
    }

    logout();
    return false;
  }, [fetchUserInfo, logout]);

  const validateGoogleToken = useCallback(async (googleToken) => {
    try {
      const res = await api.post("/api/google/validate_token/", {
        access_token: googleToken,
      });
      return !!res.data?.valid;
    } catch {
      return false;
    }
  }, []);

  const checkAuth = useCallback(async () => {
    setLoading(true);

    const token = localStorage.getItem(ACCESS_TOKEN);
    const googleAccessToken = localStorage.getItem(GOOGLE_ACCESS_TOKEN);

    // 1) JWT normal
    if (token) {
      try {
        const decoded = jwtDecode(token);
        const now = Date.now() / 1000;

        if (decoded.exp < now) {
          const ok = await refreshToken();
          if (!ok) {
            setLoading(false);
            return;
          }
        } else {
          setIsAuthorized(true);
          await fetchUserInfo();
        }
      } catch {
        logout();
      }

      setLoading(false);
      return;
    }

    // 2) Google token (si tu l’utilises vraiment)
    if (googleAccessToken) {
      const isValid = await validateGoogleToken(googleAccessToken);
      if (isValid) {
        setIsAuthorized(true);
        await fetchUserInfo();
      } else {
        logout();
      }
      setLoading(false);
      return;
    }

    // 3) Rien
    setIsAuthorized(false);
    setUser(null);
    setLoading(false);
  }, [fetchUserInfo, logout, refreshToken, validateGoogleToken]);

  const login = useCallback(
    async (credentials) => {
      try {
        let res;

        if (credentials.google_token) {
          res = await api.post("/api/google/login/", {
            access_token: credentials.google_token,
          });
        } else {
          res = await api.post("/api/token/", credentials);
        }

        // backend renvoie access/refresh
        localStorage.setItem(ACCESS_TOKEN, res.data.access);
        if (res.data.refresh) {
          localStorage.setItem(REFRESH_TOKEN, res.data.refresh);
        }

        setIsAuthorized(true);
        await fetchUserInfo();
        return true;
      } catch (error) {
        console.error("Login failed:", error);
        return false;
      }
    },
    [fetchUserInfo]
  );

  const register = useCallback(
    async (userData) => {
      try {
        const response = await fetch("http://localhost:8000/api/user/register/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        });

        if (response.status === 201) {
          const loginResponse = await fetch("http://localhost:8000/api/token/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: userData.username,
              password: userData.password,
            }),
          });

          if (loginResponse.ok) {
            const loginData = await loginResponse.json();
            localStorage.setItem(ACCESS_TOKEN, loginData.access);
            if (loginData.refresh) localStorage.setItem(REFRESH_TOKEN, loginData.refresh);

            setIsAuthorized(true);
            await fetchUserInfo();
            return true;
          }
        }

        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
      } catch (error) {
        console.error("Register failed:", error);
        throw error;
      }
    },
    [fetchUserInfo]
  );

  const updateUser = useCallback((userData) => {
    setUser(userData);
  }, []);

  useEffect(() => {
    checkAuth();

    const interval = setInterval(() => {
      checkAuth();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [checkAuth]);

  return (
    <AuthContext.Provider
      value={{
        isAuthorized,
        user,
        login,
        logout,
        register,
        refreshToken,
        updateUser,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
