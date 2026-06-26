import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 → refresh token
API.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem("refreshToken");
        const { data } = await axios.post(
          `${process.env.REACT_APP_API_URL}/auth/refresh`,
          { refreshToken: refresh }
        );
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return API(original);
      } catch {
        localStorage.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => API.post("/auth/register", data),
  login: (data) => API.post("/auth/login", data),
  logout: () => API.post("/auth/logout"),
  getMe: () => API.get("/auth/me"),
};

export const accountAPI = {
  getAll: () => API.get("/accounts"),
  getOne: (id) => API.get(`/accounts/${id}`),
  create: (data) => API.post("/accounts", data),
  deposit: (id, data) => API.post(`/accounts/${id}/deposit`, data),
  withdraw: (id, data) => API.post(`/accounts/${id}/withdraw`, data),
};

export const transactionAPI = {
  getAll: (params) => API.get("/transactions", { params }),
  getOne: (id) => API.get(`/transactions/${id}`),
  transfer: (data) => API.post("/transactions/transfer", data),
};

export const loanAPI = {
  getAll: () => API.get("/loans"),
  getOne: (id) => API.get(`/loans/${id}`),
  apply: (data) => API.post("/loans/apply", data),
  repay: (id, data) => API.post(`/loans/${id}/repay`, data),
};

export const adminAPI = {
  getStats: () => API.get("/admin/stats"),
  getUsers: (params) => API.get("/admin/users", { params }),
  updateUserStatus: (id, data) => API.patch(`/admin/users/${id}/status`, data),
  getPendingLoans: () => API.get("/admin/loans/pending"),
  approveLoan: (id, data) => API.patch(`/admin/loans/${id}/approve`, data),
};

export default API;
