// client.js
import axios from 'axios';

export const api = axios.create({
  baseURL: "http://localhost:8000/api/v1", // prilagodi backend URL
});

// Ako Å¾eliÅ¡ automatsko dodavanje tokena preko interceptora
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Globalni interceptor za hvatanje 400 pri startu testa i automatsko nastavljanje nezavrÅ¡enog
