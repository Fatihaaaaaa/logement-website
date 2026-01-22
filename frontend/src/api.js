// src/api.js
import axios from "axios";
import { ACCESS_TOKEN, GOOGLE_ACCESS_TOKEN } from "./token";

const api = axios.create({
  baseURL: "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const publicEndpoints = [
      "/api/annonces/",
    ];

    const isPublic = publicEndpoints.some((url) =>
      config.url?.startsWith(url)
    );

    if (!isPublic) {
      const token =
        localStorage.getItem(ACCESS_TOKEN) ||
        localStorage.getItem(GOOGLE_ACCESS_TOKEN);

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);


export default api;
