import { api } from "./api";

export const vehicleService = {
  async list(params = {}) {
    const res = await api.get("/vehicles", { params });
    return { vehicles: res.data.data.vehicles, meta: res.data.meta };
  },

  async getById(id) {
    const res = await api.get(`/vehicles/${id}`);
    return res.data.data.vehicle;
  },

  async getHistory(id, params = {}) {
    const res = await api.get(`/vehicles/${id}/services`, { params });
    return {
      vehicle: res.data.data.vehicle,
      services: res.data.data.services,
      meta: res.data.meta,
    };
  },

  async create(payload) {
    const res = await api.post("/vehicles", payload);
    return res.data.data.vehicle;
  },

  async update(id, payload) {
    const res = await api.patch(`/vehicles/${id}`, payload);
    return res.data.data.vehicle;
  },

  async archive(id) {
    const res = await api.post(`/vehicles/${id}/archive`);
    return res.data.data.vehicle;
  },

  async restore(id) {
    const res = await api.post(`/vehicles/${id}/restore`);
    return res.data.data.vehicle;
  },

  async importOdometerCsv(file) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/vehicles/odometer-import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.data;
  },
};
