import { api } from "./api";

export const serviceRecordService = {
  async list(params = {}) {
    const res = await api.get("/services", { params });
    return { services: res.data.data.services, meta: res.data.meta };
  },

  async listAssigned(params = {}) {
    const res = await api.get("/services/assigned", { params });
    return { services: res.data.data.services, meta: res.data.meta };
  },

  async getById(id) {
    const res = await api.get(`/services/${id}`);
    return res.data.data.service;
  },

  async create(payload) {
    const res = await api.post("/services", payload);
    return res.data.data.service;
  },

  async update(id, payload) {
    const res = await api.patch(`/services/${id}`, payload);
    return res.data.data.service;
  },

  async transition(id, payload) {
    const res = await api.post(`/services/${id}/transition`, payload);
    return res.data.data.service;
  },

  async assignTechnicians(id, technicianIds) {
    const res = await api.post(`/services/${id}/assignments`, { technicianIds });
    return res.data.data.service;
  },

  async unassignTechnician(id, technicianId) {
    const res = await api.delete(`/services/${id}/assignments/${technicianId}`);
    return res.data.data.service;
  },

  async getTimeline(id) {
    const res = await api.get(`/services/${id}/timeline`);
    return res.data.data.timeline;
  },

  async addNote(id, note) {
    const res = await api.post(`/services/${id}/notes`, { note });
    return res.data.data.event;
  },

  async exportCsv() {
    const res = await api.get("/services/export", { responseType: "blob" });
    return res.data;
  },
};
