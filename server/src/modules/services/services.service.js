const { prisma } = require("../../db/prisma");
const { appendTimelineEvent, listTimelineEvents } = require("../../db/timeline");
const { toCsv } = require("../../utils/csv");
const {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../../utils/errors");
const {
  computeVehicleMaintenanceStatus,
  isServiceRecordOverdue,
  syncVehicleMaintenanceState,
} = require("../maintenance/maintenance.engine");

const ALLOWED_TRANSITIONS = {
  DUE: ["BOOKED"],
  BOOKED: ["IN_SERVICE"],
  IN_SERVICE: ["COMPLETED"],
  COMPLETED: [],
};

const SERVICE_INCLUDE = {
  vehicle: {
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      year: true,
      vehicleType: true,
      ownerName: true,
      hubLocation: true,
      currentOdometer: true,
      dateIntervalDays: true,
      mileageInterval: true,
      gracePeriodDays: true,
      lastServiceDate: true,
      lastServiceOdometer: true,
      isArchived: true,
    },
  },
  assignments: {
    orderBy: { assignedAt: "asc" },
    include: {
      technician: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          employeeId: true,
          phone: true,
          specialty: true,
          experienceYears: true,
          availability: true,
          location: true,
        },
      },
    },
  },
  overdueAlert: true,
  partUsages: {
    orderBy: { createdAt: "desc" },
    include: {
      part: true,
      addedBy: { select: { id: true, name: true, role: true } },
    },
  },
  inspections: {
    orderBy: { inspectedAt: "desc" },
    include: {
      inspector: { select: { id: true, name: true, employeeId: true } },
    },
  },
};

function enrichServiceRecord(record) {
  const partUsages = record.partUsages || [];
  const partsCostInr = Number(
    partUsages.reduce((sum, u) => sum + u.quantity * u.unitCostInr, 0).toFixed(2)
  );
  const laborCostInr = Number((record.laborCostInr || 0).toFixed(2));
  return {
    ...record,
    isOverdue: isServiceRecordOverdue(record, record.vehicle),
    assignedTechnicians: record.assignments.map((a) => a.technician),
    laborCostInr,
    partsCostInr,
    totalCostInr: Number((laborCostInr + partsCostInr).toFixed(2)),
  };
}

function isAssignedToRecord(record, userId) {
  return record.assignments.some((a) => a.technicianId === userId);
}

function assertCanAccessRecord(record, actor) {
  if (actor.role === "FLEET_MANAGER") {
    return;
  }
  if (!isAssignedToRecord(record, actor.id)) {
    throw new AuthorizationError("You do not have permission to access this service record");
  }
}

async function validateTechnicianUsers(technicianIds, tx = prisma) {
  const uniqueIds = [...new Set(technicianIds)];
  if (uniqueIds.length === 0) {
    return [];
  }

  const users = await tx.user.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  if (users.length !== uniqueIds.length) {
    const foundIds = new Set(users.map((u) => u.id));
    const missing = uniqueIds.filter((id) => !foundIds.has(id));
    throw new BadRequestError(`Technician user(s) not found: ${missing.join(", ")}`);
  }

  const nonTechnicians = users.filter((u) => u.role !== "TECHNICIAN");
  if (nonTechnicians.length > 0) {
    throw new BadRequestError(
      `Only users with TECHNICIAN role can be assigned: ${nonTechnicians.map((u) => u.email).join(", ")}`
    );
  }

  const unapproved = users.filter((u) => u.status !== "APPROVED");
  if (unapproved.length > 0) {
    throw new BadRequestError(
      `Technician account must be verified before assignment: ${unapproved.map((u) => u.email).join(", ")}`
    );
  }

  return uniqueIds;
}

async function createServiceRecord(payload, actor) {
  const { vehicleId, description, scheduledDate, technicianIds = [], note } = payload;

  if (scheduledDate && technicianIds.length === 0) {
    throw new BadRequestError(
      "Booking a scheduledDate on creation requires assigning at least one technician"
    );
  }

  const createdId = await prisma.$transaction(async (tx) => {
    const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      throw new NotFoundError("Vehicle not found");
    }
    if (vehicle.isArchived) {
      throw new BadRequestError("Cannot create a service record for an archived vehicle");
    }

    const validTechIds = await validateTechnicianUsers(technicianIds, tx);
    const shouldBookImmediately = Boolean(scheduledDate && validTechIds.length > 0);

    const record = await tx.serviceRecord.create({
      data: {
        vehicleId,
        description,
        status: shouldBookImmediately ? "BOOKED" : "DUE",
        scheduledDate: shouldBookImmediately ? scheduledDate : null,
        assignments:
          validTechIds.length > 0
            ? {
                create: validTechIds.map((technicianId) => ({ technicianId })),
              }
            : undefined,
      },
    });

    await appendTimelineEvent(
      {
        serviceRecordId: record.id,
        actorId: actor.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        note: note || null,
      },
      tx
    );

    for (const technicianId of validTechIds) {
      await appendTimelineEvent(
        {
          serviceRecordId: record.id,
          actorId: actor.id,
          eventType: "TECHNICIAN_ASSIGNED",
          targetTechnicianId: technicianId,
        },
        tx
      );
    }

    if (shouldBookImmediately) {
      await appendTimelineEvent(
        {
          serviceRecordId: record.id,
          actorId: actor.id,
          eventType: "STATUS_CHANGED",
          previousStatus: "DUE",
          newStatus: "BOOKED",
          metadata: { scheduledDate },
        },
        tx
      );
    }

    return record.id;
  });

  return getServiceRecordById(createdId, actor);
}

async function listServiceRecords(query, actor) {
  const {
    search,
    vehicleId,
    status,
    technicianId,
    overdue,
    sortBy = "updatedAt",
    sortOrder = "desc",
    page = 1,
    limit = 20,
  } = query;

  const where = {};
  const andClauses = [];

  if (vehicleId) {
    where.vehicleId = vehicleId;
  }

  if (status) {
    where.status = status;
  }

  if (search) {
    andClauses.push({
      OR: [
        { description: { contains: search, mode: "insensitive" } },
        { vehicle: { registrationNumber: { contains: search, mode: "insensitive" } } },
      ],
    });
  }

  if (actor.role === "TECHNICIAN") {
    andClauses.push({
      assignments: {
        some: { technicianId: actor.id },
      },
    });
  } else if (technicianId) {
    andClauses.push({
      assignments: {
        some: { technicianId },
      },
    });
  }

  if (overdue !== undefined) {
    const overdueRows = await prisma.$queryRaw`
      SELECT sr.id
      FROM "ServiceRecord" sr
      INNER JOIN "Vehicle" v ON v.id = sr."vehicleId"
      WHERE sr.status = 'DUE'
        AND sr."dueSince" + (v."gracePeriodDays" * INTERVAL '1 day') <= NOW()
    `;
    const overdueIds = overdueRows.map((row) => row.id);

    if (overdue === "true") {
      andClauses.push({ id: { in: overdueIds } });
    } else {
      andClauses.push({ id: { notIn: overdueIds } });
    }
  }

  if (andClauses.length > 0) {
    where.AND = andClauses;
  }

  const orderBy =
    sortBy === "scheduledDate"
      ? [{ scheduledDate: { sort: sortOrder, nulls: "last" } }, { updatedAt: "desc" }]
      : [{ [sortBy]: sortOrder }, { createdAt: "desc" }];

  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.serviceRecord.count({ where }),
    prisma.serviceRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: SERVICE_INCLUDE,
    }),
  ]);

  return {
    services: records.map(enrichServiceRecord),
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getVehicleServiceHistory(vehicleId, query, actor) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true, registrationNumber: true, make: true, model: true, isArchived: true },
  });

  if (!vehicle) {
    throw new NotFoundError("Vehicle not found");
  }

  if (actor.role === "TECHNICIAN") {
    const assignedCount = await prisma.serviceRecord.count({
      where: {
        vehicleId,
        assignments: { some: { technicianId: actor.id } },
      },
    });
    if (assignedCount === 0) {
      throw new AuthorizationError(
        "Technicians can only view service history for vehicles assigned to them"
      );
    }
  }

  const result = await listServiceRecords({ ...query, vehicleId }, actor);
  return {
    vehicle,
    ...result,
  };
}

async function getServiceRecordById(id, actor) {
  const record = await prisma.serviceRecord.findUnique({
    where: { id },
    include: {
      ...SERVICE_INCLUDE,
      timelineEvents: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          actor: {
            select: { id: true, name: true, email: true, role: true },
          },
          targetTechnician: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      },
    },
  });

  if (!record) {
    throw new NotFoundError("Service record not found");
  }

  assertCanAccessRecord(record, actor);

  return {
    ...enrichServiceRecord(record),
    vehicleMaintenanceSummary: computeVehicleMaintenanceStatus(record.vehicle),
  };
}

async function updateServiceRecord(id, payload, actor) {
  const forbiddenAssignmentKeys = ["technicianId", "technicianIds", "assignments"];
  const attemptedAssignmentEdit = forbiddenAssignmentKeys.some((key) => key in payload);
  if (attemptedAssignmentEdit) {
    throw new AuthorizationError(
      "Technician assignments cannot be modified via service record updates; only fleet managers can manage assignments"
    );
  }

  if ("status" in payload || "vehicleId" in payload) {
    throw new BadRequestError(
      "Use the lifecycle transition endpoint to change status; vehicleId cannot be changed"
    );
  }

  const { description, scheduledDate, laborCostInr, note } = payload;
  if (description === undefined && scheduledDate === undefined && laborCostInr === undefined) {
    throw new BadRequestError("Provide description, scheduledDate, or laborCostInr to update");
  }

  if (scheduledDate !== undefined && actor.role !== "FLEET_MANAGER") {
    throw new AuthorizationError("Only fleet managers can update scheduled dates");
  }

  await prisma.$transaction(async (tx) => {
    const record = await tx.serviceRecord.findUnique({
      where: { id },
      include: { assignments: true },
    });

    if (!record) {
      throw new NotFoundError("Service record not found");
    }

    assertCanAccessRecord(record, actor);

    if (record.status === "COMPLETED") {
      throw new BadRequestError("Completed service records cannot be edited");
    }

    if (scheduledDate !== undefined && record.status === "DUE") {
      throw new BadRequestError(
        "Cannot set scheduledDate directly on a DUE record; transition it to BOOKED with assigned technicians"
      );
    }

    const updateData = {};
    if (description !== undefined && description !== record.description) {
      updateData.description = description;
    }
    if (scheduledDate !== undefined) {
      updateData.scheduledDate = scheduledDate;
    }
    if (laborCostInr !== undefined && laborCostInr !== record.laborCostInr) {
      updateData.laborCostInr = laborCostInr;
    }

    if (Object.keys(updateData).length === 0) {
      return;
    }

    await tx.serviceRecord.update({
      where: { id },
      data: updateData,
    });

    if (updateData.description !== undefined) {
      await appendTimelineEvent(
        {
          serviceRecordId: id,
          actorId: actor.id,
          eventType: "DESCRIPTION_UPDATED",
          note: note || `Description updated`,
          metadata: {
            previousDescription: record.description,
            newDescription: updateData.description,
          },
        },
        tx
      );
    }

    if (updateData.scheduledDate !== undefined) {
      await appendTimelineEvent(
        {
          serviceRecordId: id,
          actorId: actor.id,
          eventType: "SCHEDULE_UPDATED",
          note: note || null,
          metadata: {
            previousScheduledDate: record.scheduledDate,
            newScheduledDate: updateData.scheduledDate,
          },
        },
        tx
      );
    }
  });

  return getServiceRecordById(id, actor);
}

async function assignTechnicians(serviceRecordId, payload, actor) {
  const requestedIds = payload.technicianIds || (payload.technicianId ? [payload.technicianId] : []);

  await prisma.$transaction(async (tx) => {
    const record = await tx.serviceRecord.findUnique({
      where: { id: serviceRecordId },
      include: { assignments: true },
    });

    if (!record) {
      throw new NotFoundError("Service record not found");
    }

    if (record.status === "COMPLETED") {
      throw new BadRequestError("Cannot modify technician assignments on a completed service record");
    }

    const validIds = await validateTechnicianUsers(requestedIds, tx);
    const existingIds = new Set(record.assignments.map((a) => a.technicianId));
    const newIds = validIds.filter((id) => !existingIds.has(id));

    if (newIds.length === 0) {
      throw new ConflictError("All specified technicians are already assigned to this service record");
    }

    await tx.technicianAssignment.createMany({
      data: newIds.map((technicianId) => ({
        serviceRecordId,
        technicianId,
      })),
    });

    for (const technicianId of newIds) {
      await appendTimelineEvent(
        {
          serviceRecordId,
          actorId: actor.id,
          eventType: "TECHNICIAN_ASSIGNED",
          targetTechnicianId: technicianId,
          note: payload.note || null,
        },
        tx
      );
    }
  });

  return getServiceRecordById(serviceRecordId, actor);
}

async function unassignTechnician(serviceRecordId, technicianId, actor) {
  await prisma.$transaction(async (tx) => {
    const record = await tx.serviceRecord.findUnique({
      where: { id: serviceRecordId },
      include: { assignments: true },
    });

    if (!record) {
      throw new NotFoundError("Service record not found");
    }

    if (record.status === "COMPLETED") {
      throw new BadRequestError("Cannot remove technician assignments from a completed service record");
    }

    const assignment = record.assignments.find((a) => a.technicianId === technicianId);
    if (!assignment) {
      throw new NotFoundError("Technician is not assigned to this service record");
    }

    if (
      (record.status === "BOOKED" || record.status === "IN_SERVICE") &&
      record.assignments.length <= 1
    ) {
      throw new BadRequestError(
        `Cannot remove the last assigned technician while service is ${record.status}; assign another technician first`
      );
    }

    await tx.technicianAssignment.delete({
      where: { id: assignment.id },
    });

    await appendTimelineEvent(
      {
        serviceRecordId,
        actorId: actor.id,
        eventType: "TECHNICIAN_UNASSIGNED",
        targetTechnicianId: technicianId,
      },
      tx
    );
  });

  return getServiceRecordById(serviceRecordId, actor);
}

async function transitionServiceStatus(serviceRecordId, payload, actor) {
  const {
    status: targetStatus,
    scheduledDate,
    technicianIds = [],
    serviceDate,
    completedOdometer,
    laborCostInr,
    note,
  } = payload;

  await prisma.$transaction(async (tx) => {
    const record = await tx.serviceRecord.findUnique({
      where: { id: serviceRecordId },
      include: {
        vehicle: true,
        assignments: true,
      },
    });

    if (!record) {
      throw new NotFoundError("Service record not found");
    }

    const allowedNext = ALLOWED_TRANSITIONS[record.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      if (record.status === "COMPLETED") {
        throw new BadRequestError(
          `Illegal status transition from 'COMPLETED' to '${targetStatus}'. Completed service records cannot be transitioned further.`
        );
      }
      throw new BadRequestError(
        `Illegal status transition from '${record.status}' to '${targetStatus}'. Allowed next status from '${record.status}' is '${allowedNext[0]}'.`
      );
    }

    if (targetStatus === "BOOKED") {
      if (actor.role !== "FLEET_MANAGER") {
        throw new AuthorizationError(
          "Only fleet managers can book service records and assign technicians"
        );
      }

      const effectiveScheduledDate = scheduledDate || record.scheduledDate;
      if (!effectiveScheduledDate) {
        throw new BadRequestError("Booking a service record requires a scheduledDate");
      }

      const validNewIds = await validateTechnicianUsers(technicianIds, tx);
      const existingIds = new Set(record.assignments.map((a) => a.technicianId));
      const idsToAdd = validNewIds.filter((id) => !existingIds.has(id));

      if (record.assignments.length + idsToAdd.length === 0) {
        throw new BadRequestError(
          "Booking a service record requires at least one assigned technician"
        );
      }

      if (idsToAdd.length > 0) {
        await tx.technicianAssignment.createMany({
          data: idsToAdd.map((technicianId) => ({
            serviceRecordId,
            technicianId,
          })),
        });

        for (const technicianId of idsToAdd) {
          await appendTimelineEvent(
            {
              serviceRecordId,
              actorId: actor.id,
              eventType: "TECHNICIAN_ASSIGNED",
              targetTechnicianId: technicianId,
            },
            tx
          );
        }
      }

      await tx.serviceRecord.update({
        where: { id: serviceRecordId },
        data: {
          status: "BOOKED",
          scheduledDate: effectiveScheduledDate,
        },
      });

      await appendTimelineEvent(
        {
          serviceRecordId,
          actorId: actor.id,
          eventType: "STATUS_CHANGED",
          previousStatus: "DUE",
          newStatus: "BOOKED",
          note: note || null,
          metadata: { scheduledDate: effectiveScheduledDate },
        },
        tx
      );
      return;
    }

    // BOOKED -> IN_SERVICE or IN_SERVICE -> COMPLETED
    assertCanAccessRecord(record, actor);

    if (targetStatus === "IN_SERVICE") {
      await tx.serviceRecord.update({
        where: { id: serviceRecordId },
        data: { status: "IN_SERVICE" },
      });

      await appendTimelineEvent(
        {
          serviceRecordId,
          actorId: actor.id,
          eventType: "STATUS_CHANGED",
          previousStatus: "BOOKED",
          newStatus: "IN_SERVICE",
          note: note || null,
        },
        tx
      );
      return;
    }

    if (targetStatus === "COMPLETED") {
      if (completedOdometer === undefined || completedOdometer === null) {
        throw new BadRequestError(
          "Completing a service record requires completedOdometer reading"
        );
      }

      if (completedOdometer < record.vehicle.currentOdometer) {
        throw new BadRequestError(
          `Completion odometer reading (${completedOdometer}) cannot be lower than the vehicle's current odometer reading (${record.vehicle.currentOdometer})`
        );
      }

      const effectiveServiceDate = serviceDate || new Date();
      const completedAt = new Date();

      await tx.serviceRecord.update({
        where: { id: serviceRecordId },
        data: {
          status: "COMPLETED",
          serviceDate: effectiveServiceDate,
          completedAt,
          completedOdometer,
          ...(laborCostInr !== undefined ? { laborCostInr } : {}),
        },
      });

      const updatedVehicle = await tx.vehicle.update({
        where: { id: record.vehicleId },
        data: {
          lastServiceDate: effectiveServiceDate,
          lastServiceOdometer: completedOdometer,
          currentOdometer: Math.max(record.vehicle.currentOdometer, completedOdometer),
        },
      });

      const nextSummary = computeVehicleMaintenanceStatus(updatedVehicle, completedAt);

      await appendTimelineEvent(
        {
          serviceRecordId,
          actorId: actor.id,
          eventType: "STATUS_CHANGED",
          previousStatus: "IN_SERVICE",
          newStatus: "COMPLETED",
          note: note || null,
          metadata: {
            serviceDate: effectiveServiceDate,
            completedOdometer,
            nextDueDate: nextSummary.nextDueDate,
            nextDueOdometer: nextSummary.nextDueOdometer,
          },
        },
        tx
      );

      await syncVehicleMaintenanceState(record.vehicleId, actor.id, tx, completedAt);
    }
  });

  return getServiceRecordById(serviceRecordId, actor);
}

async function addServiceNote(serviceRecordId, note, actor) {
  const record = await prisma.serviceRecord.findUnique({
    where: { id: serviceRecordId },
    include: { assignments: true },
  });

  if (!record) {
    throw new NotFoundError("Service record not found");
  }

  assertCanAccessRecord(record, actor);

  const event = await appendTimelineEvent({
    serviceRecordId,
    actorId: actor.id,
    eventType: "NOTE_ADDED",
    note,
  });

  return event;
}

async function getServiceTimeline(serviceRecordId, actor) {
  const record = await prisma.serviceRecord.findUnique({
    where: { id: serviceRecordId },
    include: { assignments: true },
  });

  if (!record) {
    throw new NotFoundError("Service record not found");
  }

  assertCanAccessRecord(record, actor);
  return listTimelineEvents(serviceRecordId);
}

async function exportServiceHistoryCsv(filters = {}) {
  const where = {};
  if (filters.vehicleId) where.vehicleId = filters.vehicleId;
  if (filters.status) where.status = filters.status;

  const records = await prisma.serviceRecord.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    include: SERVICE_INCLUDE,
  });

  const columns = [
    { label: "serviceRecordId", value: (r) => r.id },
    { label: "registrationNumber", value: (r) => r.vehicle.registrationNumber },
    { label: "make", value: (r) => r.vehicle.make },
    { label: "model", value: (r) => r.vehicle.model },
    { label: "year", value: (r) => r.vehicle.year ?? "" },
    { label: "vehicleArchived", value: (r) => (r.vehicle.isArchived ? "true" : "false") },
    { label: "description", value: (r) => r.description },
    { label: "status", value: (r) => r.status },
    { label: "scheduledDate", value: (r) => r.scheduledDate ?? "" },
    { label: "serviceDate", value: (r) => r.serviceDate ?? "" },
    { label: "completedAt", value: (r) => r.completedAt ?? "" },
    { label: "completedOdometer", value: (r) => r.completedOdometer ?? "" },
    { label: "vehicleCurrentOdometer", value: (r) => r.vehicle.currentOdometer },
    {
      label: "assignedTechnicians",
      value: (r) => r.assignments.map((a) => `${a.technician.name} (${a.technician.email})`).join("; "),
    },
    { label: "dueSince", value: (r) => r.dueSince },
    { label: "createdAt", value: (r) => r.createdAt },
    { label: "updatedAt", value: (r) => r.updatedAt },
  ];

  return toCsv(columns, records);
}

module.exports = {
  createServiceRecord,
  listServiceRecords,
  getVehicleServiceHistory,
  getServiceRecordById,
  updateServiceRecord,
  assignTechnicians,
  unassignTechnician,
  transitionServiceStatus,
  addServiceNote,
  getServiceTimeline,
  exportServiceHistoryCsv,
};
