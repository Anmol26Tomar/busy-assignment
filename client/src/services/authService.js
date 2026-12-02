import { api, setStoredToken } from "./api";

export const authService = {
  async login(credentials) {
    const res = await api.post("/auth/login", credentials);
    const { token, user } = res.data.data;
    setStoredToken(token);
    return { token, user };
  },

  async signup(payload) {
    const res = await api.post("/auth/signup", payload);
    return res.data.data;
  },

  async listPendingTechnicians() {
    const res = await api.get("/auth/pending-technicians");
    return res.data.data.users;
  },

  async approveTechnician(id) {
    const res = await api.post(`/auth/users/${id}/approve`);
    return res.data.data.user;
  },

  async rejectTechnician(id) {
    const res = await api.post(`/auth/users/${id}/reject`);
    return res.data.data.user;
  },

  async logout() {
    const token = localStorage.getItem("fleetops_token");
    setStoredToken(null);
    if (!token) return;
    try {
      await api.post(
        "/auth/logout",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {
      // Token cleared client-side regardless of transient network failure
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
