const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const servicesService = require("./services.service");

const createServiceRecord = asyncHandler(async (req, res) => {
  const service = await servicesService.createServiceRecord(req.body, req.user);
  return sendSuccess(
    res,
    { service },
    { statusCode: 201, message: "Service record created successfully" }
  );
});

const listServiceRecords = asyncHandler(async (req, res) => {
  const { services, meta } = await servicesService.listServiceRecords(
    req.validatedQuery || {},
    req.user
  );
  return sendSuccess(res, { services }, { meta });
});

const listAssignedServiceRecords = asyncHandler(async (req, res) => {
  const query = { ...(req.validatedQuery || {}), technicianId: req.user.id };
  const { services, meta } = await servicesService.listServiceRecords(query, req.user);
  return sendSuccess(res, { services }, { meta });
});

const getVehicleServiceHistory = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const result = await servicesService.getVehicleServiceHistory(
    id,
    req.validatedQuery || {},
    req.user
  );
  return sendSuccess(
    res,
    { vehicle: result.vehicle, services: result.services },
    { meta: result.meta }
  );
});

const getServiceRecordById = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const service = await servicesService.getServiceRecordById(id, req.user);
  return sendSuccess(res, { service });
});

const updateServiceRecord = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const service = await servicesService.updateServiceRecord(id, req.body, req.user);
  return sendSuccess(res, { service }, { message: "Service record updated successfully" });
});

const assignTechnicians = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const service = await servicesService.assignTechnicians(id, req.body, req.user);
  return sendSuccess(res, { service }, { message: "Technician(s) assigned successfully" });
});

const unassignTechnician = asyncHandler(async (req, res) => {
  const { id, technicianId } = req.validatedParams || req.params;
  const service = await servicesService.unassignTechnician(id, technicianId, req.user);
  return sendSuccess(res, { service }, { message: "Technician unassigned successfully" });
});

const transitionServiceStatus = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const service = await servicesService.transitionServiceStatus(id, req.body, req.user);
  return sendSuccess(res, { service }, { message: `Service status updated to ${service.status}` });
});

const addServiceNote = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const event = await servicesService.addServiceNote(id, req.body.note, req.user);
  return sendSuccess(res, { event }, { statusCode: 201, message: "Note added to timeline" });
});

const getServiceTimeline = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const timeline = await servicesService.getServiceTimeline(id, req.user);
  return sendSuccess(res, { timeline });
});

const exportServiceHistory = asyncHandler(async (req, res) => {
  const csv = await servicesService.exportServiceHistoryCsv(req.query || {});
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="fleet-service-history.csv"');
  return res.status(200).send(csv);
});

module.exports = {
  createServiceRecord,
  listServiceRecords,
  listAssignedServiceRecords,
  getVehicleServiceHistory,
  getServiceRecordById,
  updateServiceRecord,
  assignTechnicians,
  unassignTechnician,
  transitionServiceStatus,
  addServiceNote,
  getServiceTimeline,
  exportServiceHistory,
};
