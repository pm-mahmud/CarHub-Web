import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3006";

export const imageUrl = (filename) =>
  filename ? `${API_BASE_URL}/uploads/${filename}` : "/favicon.svg";

// Ek jaygay axios setup — protita request e token nije theke jay.
export const http = axios.create({ baseURL: API_BASE_URL });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token expire/invalid hole AuthContext ke jananor jonno.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const hadToken = Boolean(err.config?.headers?.Authorization);
    const isLogin = err.config?.url?.includes("/login");
    if (err.response?.status === 401 && hadToken && !isLogin) onUnauthorized();
    return Promise.reject(err);
  },
);

export const errorMessage = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message ||
  (err?.code === "ERR_NETWORK" ? "Cannot reach the server. Is the backend running?" : fallback);

export { formatPrice } from "./lib/format";
export default API_BASE_URL;
