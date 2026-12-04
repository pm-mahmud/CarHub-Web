/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { setUnauthorizedHandler } from "../api";

const KEYS = ["token", "id", "name", "email", "role"];
const AuthContext = createContext(null);

const readStored = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  return {
    token,
    id: Number(localStorage.getItem("id")),
    name: localStorage.getItem("name") || "",
    email: localStorage.getItem("email") || "",
    role: localStorage.getItem("role") || "user",
  };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStored);

  const login = useCallback(({ token, id, name, email = "", role }) => {
    const next = { token, id: Number(id), name, email, role };
    KEYS.forEach((k) => localStorage.setItem(k, String(next[k] ?? "")));
    setUser(next);
  }, []);

  const logout = useCallback(() => {
    KEYS.forEach((k) => localStorage.removeItem(k));
    setUser(null);
  }, []);

  const updateName = useCallback((name) => {
    localStorage.setItem("name", name);
    setUser((u) => (u ? { ...u, name } : u));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      toast.error("Session expired. Please log in again.");
    });
  }, [logout]);

  // Onno tab e logout/login hole ei tab o update hoy.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "token") setUser(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAdmin: user?.role === "admin", login, logout, updateName }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
