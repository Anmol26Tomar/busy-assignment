import { api } from "./api";

export const alertService = {
  async list(params = {}) {
    const res = await api.get("/alerts", { params });
    return res.data.data.alerts;
  },

  async getCount() {
    const res = await api.get("/alerts/count");
    return res.data.data.activeCount;
  },

  async dismiss(id) {
    const res = await api.post(`/alerts/${id}/dismiss`);
    return res.data.data.alert;
  },
};

export const dashboardService = {
  async getSummary() {
    const res = await api.get("/dashboard");
    return res.data.data;
  },
};
