import { api } from "./api";

export const operationsService = {
  async listTrips(params = {}) {
    const res = await api.get("/trips", { params });
    return res.data.data;
  },

  async createTrip(payload) {
    const res = await api.post("/trips", payload);
    return res.data.data.trip;
  },

  async listFuelLogs(params = {}) {
    const res = await api.get("/fuel", { params });
    return res.data.data;
  },

  async createFuelLog(payload) {
    const res = await api.post("/fuel", payload);
    return res.data.data.fuelLog;
  },

  async listParts(params = {}) {
    const res = await api.get("/parts", { params });
    return res.data.data;
  },

  async createPart(payload) {
    const res = await api.post("/parts", payload);
    return res.data.data.part;
  },

  async restockPart(id, payload) {
    const res = await api.patch(`/parts/${id}/restock`, payload);
    return res.data.data.part;
  },

  async attachPartToService(serviceId, payload) {
    const res = await api.post(`/services/${serviceId}/parts`, payload);
    return res.data.data.usage;
  },

  async removePartFromService(serviceId, usageId) {
    await api.delete(`/services/${serviceId}/parts/${usageId}`);
  },

  async listInspections(params = {}) {
    const res = await api.get("/inspections", { params });
    return res.data.data;
  },

  async createInspection(payload) {
    const res = await api.post("/inspections", payload);
    return res.data.data.inspection;
  },
};
