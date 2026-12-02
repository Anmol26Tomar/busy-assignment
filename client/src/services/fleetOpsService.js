import { api } from "./api";

export const fleetOpsService = {
  async getRenewals() {
    const res = await api.get("/fleet-ops/renewals");
    return res.data.data;
  },

  async updateCompliance(vehicleId, payload) {
    const res = await api.patch(`/fleet-ops/vehicles/${vehicleId}/compliance`, payload);
    return res.data.data.vehicle;
  },

  async updateDriver(vehicleId, payload) {
    const res = await api.patch(`/fleet-ops/vehicles/${vehicleId}/driver`, payload);
    return res.data.data.vehicle;
  },

  async getLocations() {
    const res = await api.get("/fleet-ops/locations");
    return res.data.data;
  },

  async updateLocation(vehicleId, payload) {
    const res = await api.post(`/fleet-ops/vehicles/${vehicleId}/location`, payload);
    return res.data.data.vehicle;
  },

  async getCostReport(params = {}) {
    const res = await api.get("/fleet-ops/costs", { params });
    return res.data.data;
  },

  async getWarrantyRecalls() {
    const res = await api.get("/fleet-ops/warranty-recalls");
    return res.data.data;
  },

  async createWarrantyRecall(payload) {
    const res = await api.post("/fleet-ops/warranty-recalls", payload);
    return res.data.data.record;
  },

  async updateWarrantyRecallStatus(id, payload) {
    const res = await api.patch(`/fleet-ops/warranty-recalls/${id}/status`, payload);
    return res.data.data.record;
  },
};
