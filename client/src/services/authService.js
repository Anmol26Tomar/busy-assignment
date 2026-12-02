import { api, setStoredToken } from "./api";

export const authService = {
  async login(credentials) {
    const res = await api.post("/auth/login", credentials);
    const { token, user } = res.data.data;
    setStoredToken(token);
    return { token, user };
  },

  async logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      setStoredToken(null);
    }
  },

  async getMe() {
    const res = await api.get("/auth/me");
    return res.data.data.user;
  },

  async listUsers(params = {}) {
    const res = await api.get("/auth/users", { params });
    return res.data.data.users;
  },

  async registerUser(payload) {
    const res = await api.post("/auth/register", payload);
    return res.data.data.user;
  },
};
