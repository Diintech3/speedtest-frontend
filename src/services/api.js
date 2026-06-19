import axios from "axios";

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const registerUser = (data) => API.post("/api/auth/register", data);
export const loginUser = (data) => API.post("/api/auth/login", data);
export const getProfile = () => API.get("/api/auth/profile");
export const updateProfile = (data) => API.put("/api/auth/profile", data);

export const pingTest = () => API.get("/api/speed/ping");
export const downloadTest = () =>
  API.get("/api/speed/download", { responseType: "arraybuffer" });
export const uploadTest = (data) =>
  API.post("/api/speed/upload", data, {
    headers: { "Content-Type": "application/octet-stream" },
  });
export const saveResult = (data) => API.post("/api/speed/result", data);
export const getHistory = (page = 1) =>
  API.get(`/api/speed/history?page=${page}&limit=10`);
export const getDashboard = () => API.get("/api/speed/dashboard");
export const deleteResult = (id) => API.delete(`/api/speed/result/${id}`);
