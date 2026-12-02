const { prisma } = require("../../db/prisma");
const { appendTimelineEvent } = require("../../db/timeline");
const { BadRequestError } = require("../../utils/errors");
const { syncVehicleMaintenanceState } = require("../maintenance/maintenance.engine");
const { assertVehicleAccess } = require("../vehicles/vehicleAccess");

const DEFAULT_CHECKLIST_TEMPLATE = [
  { key: "brakes", label: "Service Brakes, Parking Brake & Air Pressure" },
  { key: "tyres", label: "Tyre Tread Depth, Sidewalls & Wheel Nuts" },
  { key: "fluids", label: "Engine Oil, Coolant & Brake Fluid Levels" },
  { key: "lights", label: "Headlights, Turn Indicators & Brake Lamps" },
  { key: "steering", label: "Steering Play, Suspension & Leaf Springs" },
  { key: "battery", label: "Battery Terminals, Horn & Wiper Assembly" },
  { key: "safety_kit", label: "Fire Extinguisher, Reflector & First-Aid Kit" },
  { key: "documents", label: "RC, Insurance, PUC & Fitness Certificate" },
];

function computeOverallStatus(items) {
  if (items.some((item) => item.status === "FAIL")) {
    return "FAIL";
  }
  if (items.some((item) => item.status === "WARN")) {
    return "NEEDS_ATTENTION";
  }
  return "PASS";
}

async function listInspections(
  { vehicleId, serviceRecordId, overallStatus, page = 1, limit = 20 },
  actor
) {
  const where = {};
  if (vehicleId) where.vehicleId = vehicleId;
  if (serviceRecordId) where.serviceRecordId = serviceRecordId;
  if (overallStatus) where.overallStatus = overallStatus;

  if (actor.role === "TECHNICIAN") {
    where.OR = [
      { inspectorId: actor.id },
      {
        vehicle: {
          serviceRecords: {
            some: { assignments: { some: { technicianId: actor.id } } },
          },
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [total, inspections, statusCounts] = await Promise.all([
    prisma.vehicleInspection.count({ where }),
    prisma.vehicleInspection.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ inspectedAt: "desc" }, { createdAt: "desc" }],
      include: {
        vehicle: {
          select: {
            id: true,
            registrationNumber: true,
            make: true,
            model: true,
            currentOdometer: true,
          },
        },
        inspector: {
          select: { id: true, name: true, role: true, employeeId: true },
        },
        serviceRecord: {
          select: { id: true, status: true, description: true },
        },
      },
    }),
    prisma.vehicleInspection.groupBy({
      by: ["overallStatus"],
      where,
      _count: { _all: true },
    }),
  ]);

  const countsMap = { PASS: 0, NEEDS_ATTENTION: 0, FAIL: 0 };
  for (const row of statusCounts) {
    countsMap[row.overallStatus] = row._count._all;
  }

  return {
    inspections,
    template: DEFAULT_CHECKLIST_TEMPLATE,
    summary: {
      total,
      passCount: countsMap.PASS,
      warnCount: countsMap.NEEDS_ATTENTION,
      failCount: countsMap.FAIL,
    },
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function createInspection(data, actor) {
  return prisma.$transaction(async (tx) => {
    const vehicle = await assertVehicleAccess(data.vehicleId, actor, tx);

    if (data.odometer < vehicle.currentOdometer) {
      throw new BadRequestError(
        `Inspection odometer (${data.odometer} km) cannot be lower than vehicle's current odometer (${vehicle.currentOdometer} km)`
      );
    }

    if (data.serviceRecordId) {
      const record = await tx.serviceRecord.findUnique({
        where: { id: data.serviceRecordId },
        select: { id: true, vehicleId: true },
      });
      if (!record || record.vehicleId !== vehicle.id) {
        throw new BadRequestError(
          "Selected service record does not belong to the inspected vehicle"
        );
      }
    }

    const overallStatus = computeOverallStatus(data.items);

    const inspection = await tx.vehicleInspection.create({
      data: {
        vehicleId: vehicle.id,
        serviceRecordId: data.serviceRecordId || null,
        inspectorId: actor.id,
        inspectionType: data.inspectionType,
        overallStatus,
        odometer: data.odometer,
        items: data.items,
        notes: data.notes || null,
        inspectedAt: data.inspectedAt || new Date(),
      },
      include: {
        vehicle: {
          select: {
            id: true,
            registrationNumber: true,
            make: true,
            model: true,
            currentOdometer: true,
          },
        },
        inspector: { select: { id: true, name: true, role: true, employeeId: true } },
        serviceRecord: { select: { id: true, status: true, description: true } },
      },
    });

    if (data.odometer > vehicle.currentOdometer) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: data.odometer },
      });
      await syncVehicleMaintenanceState(vehicle.id, actor.id, tx);
    }

    if (data.serviceRecordId) {
      await appendTimelineEvent(
        {
          serviceRecordId: data.serviceRecordId,
          actorId: actor.id,
          eventType: "NOTE_ADDED",
          note: `Completed ${data.inspectionType} checklist (${overallStatus}) at ${data.odometer.toLocaleString("en-IN")} km.`,
          metadata: { inspectionId: inspection.id, overallStatus },
        },
        tx
      );
    }

    return inspection;
  });
}

module.exports = {
  DEFAULT_CHECKLIST_TEMPLATE,
  computeOverallStatus,
  listInspections,
  createInspection,
};
