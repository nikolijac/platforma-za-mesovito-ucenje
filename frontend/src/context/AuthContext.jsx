// src/contexts/AuthContext.jsx
import { createContext, useState, useEffect, useContext } from "react";
import { api } from "../api/client"; // prilagodi putanju (npr. "@/app/api/client" ako koristis alias)

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const tokenFromStorage = localStorage.getItem("token");
  const userFromStorage = JSON.parse(localStorage.getItem("user") || "null");

  const [token, setToken] = useState(tokenFromStorage);
  const [user, setUser] = useState(userFromStorage);

  // ubaci token u axios na svakoj promeni
  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }

    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  }, [token, user]);

  const pickError = (err) =>
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.message ||
    "Doslo je do greske";

  const register = async (username, email, password, role) => {
    try {
      const { data } = await api.post("/auth/register", {
        username,
        email,
        password,
        role, // backend moze ignorisati i postaviti 'student' - ok
      });
      return data;
    } catch (err) {
      throw new Error(pickError(err));
    }
  };

  const login = async (username, password) => {
    try {
      const { data } = await api.post("/auth/login", { username, password });
      const formattedUser = {
        ...data.user,
        role: data.user.role?.name,
      };
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(formattedUser));

      setUser(formattedUser);
      setToken(data.access_token);
      return data;
    } catch (err) {
      throw new Error(pickError(err));
    }
  };

  const updateProfile = async (updates) => {
    try {
      const { data } = await api.put("/auth/me", updates);
      const formattedUser = {
        ...data,
        role: data.role?.name,
      };
      localStorage.setItem("user", JSON.stringify(formattedUser));
      setUser(formattedUser);
      return formattedUser;
    } catch (err) {
      throw new Error(pickError(err));
    }
  };

  const changePassword = async (oldPassword, newPassword) => {
    try {
      const payload = {
        old_password: oldPassword,
        new_password: newPassword,
      };
      const { data } = await api.post("/auth/change-password", payload);
      return data;
    } catch (err) {
      throw new Error(pickError(err));
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        setToken,
        user,
        setUser,
        register,
        login,
        logout,
        updateProfile,
        changePassword,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
