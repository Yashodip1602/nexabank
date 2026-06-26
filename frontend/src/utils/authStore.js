import { create } from "zustand";
import { authAPI } from "../services/api";

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem("accessToken"),
  isLoading: false,

  login: async (credentials) => {
    set({ isLoading: true });
    const { data } = await authAPI.login(credentials);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    set({ user: data.user, isAuthenticated: true, isLoading: false });
    return data.user;
  },

  register: async (userData) => {
    set({ isLoading: true });
    const { data } = await authAPI.register(userData);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    set({ user: data.user, isAuthenticated: true, isLoading: false });
    return data.user;
  },

  logout: async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    set({ user: null, isAuthenticated: false });
  },

  fetchMe: async () => {
    const { data } = await authAPI.getMe();
    set({ user: data });
    return data;
  },
}));

export default useAuthStore;
