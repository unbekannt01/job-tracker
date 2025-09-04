/* eslint-disable @typescript-eslint/no-explicit-any */
import axios from "axios";

const fromVite =
  typeof import.meta !== "undefined" && (import.meta as any)?.env
    ? (import.meta as any).env.VITE_API_BASE_URL
    : undefined;

const baseURL =
  fromVite ||
  (typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_API_BASE_URL
    : undefined) ||
  "http://localhost:5000";

const API = axios.create({ baseURL });

API.interceptors.request.use((config) => {
  try {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token) {
      config.headers = config.headers ?? {};
      (config.headers as any).Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

export default API;
