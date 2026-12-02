const { prisma } = require("../../db/prisma");
const {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../../utils/errors");
const {
  computeVehicleMaintenanceStatus,
  syncVehicleMaintenanceState,
} = require("../maintenance/maintenance.engine");

async function createVehicle(data, actorId) {
  if (
    data.lastServiceOdometer !== undefined &&
    data.lastServiceOdometer !== null &&
    data.lastServiceOdometer > data.currentOdometer
  ) {
    throw new BadRequestError(
      "Last service odometer cannot exceed the vehicle's current odometer reading"
    );
  }

  const existing = await prisma.vehicle.findUnique({
    where: { registrationNumber: data.registrationNumber },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictError(
      `Vehicle with registration '${data.registrationNumber}' already exists`
    );
  }

  const now = new Date();
  const vehicle = await prisma.$transaction(async (tx) => {
    const created = await tx.vehicle.create({
      data: {
        ...data,
        lastServiceDate:
          data.lastServiceDate !== undefined ? data.lastServiceDate : now,
        lastServiceOdometer:
          data.lastServiceOdometer !== undefined
            ? data.lastServiceOdometer
            : data.currentOdometer,
      },
    });

    await syncVehicleMaintenanceState(created.id, actorId, tx, now);
    return created;
  });

  return {
    ...vehicle,
    maintenanceSummary: computeVehicleMaintenanceStatus(vehicle),
  };
}

async function listVehicles({ archived = "false", search, page = 1, limit = 20 }, actor) {
  const where = {};

  if (archived === "false") {
    where.isArchived = false;
  } else if (archived === "true") {
    where.isArchived = true;
  }

  if (search) {
    where.OR = [
      { registrationNumber: { contains: search, mode: "insensitive" } },
      { make: { contains: search, mode: "insensitive" } },
      { model: { contains: search, mode: "insensitive" } },
      { ownerName: { contains: search, mode: "insensitive" } },
      { vehicleType: { contains: search, mode: "insensitive" } },
      { hubLocation: { contains: search, mode: "insensitive" } },
    ];
  }

  if (actor.role === "TECHNICIAN") {
    where.serviceRecords = {
      some: {
        assignments: {
          some: { technicianId: actor.id },
        },
      },
    };
  }

  const skip = (page - 1) * limit;

  const [total, items] = await Promise.all([
    prisma.vehicle.count({ where }),
    prisma.vehicle.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isArchived: "asc" }, { registrationNumber: "asc" }],
      include: {
        _count: {
          select: {
            serviceRecords: true,
          },
        },
        overdueAlerts: {
          where: { isDismissed: false },
          select: { id: true, serviceRecordId: true, cycleNumber: true, createdAt: true },
        },
      },
    }),
  ]);

  const vehicles = items.map((vehicle) => ({
    ...vehicle,
    maintenanceSummary: computeVehicleMaintenanceStatus(vehicle),
  }));

  return {
    vehicles,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getVehicleById(id, actor) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      serviceRecords: {
        orderBy: [{ createdAt: "desc" }],
        include: {
          assignments: {
            include: {
              technician: {
                select: { id: true, name: true, email: true, role: true },
              },
            },
          },
          overdueAlert: true,
        },
      },
      overdueAlerts: {
        orderBy: [{ cycleNumber: "desc" }],
      },
      tripLogs: {
        orderBy: [{ tripDate: "desc" }, { createdAt: "desc" }],
        take: 10,
      },
      fuelLogs: {
        orderBy: [{ fillDate: "desc" }, { createdAt: "desc" }],
        take: 10,
      },
      inspections: {
        orderBy: [{ inspectedAt: "desc" }],
        take: 10,
        include: {
          inspector: { select: { id: true, name: true, employeeId: true } },
        },
      },
      warrantyRecalls: {
        orderBy: [{ createdAt: "desc" }],
      },
    },
  });

  if (!vehicle) {
    throw new NotFoundError("Vehicle not found");
  }

  if (actor.role === "TECHNICIAN") {
    const assignedRecords = vehicle.serviceRecords.filter((record) =>
      record.assignments.some((assignment) => assignment.technicianId === actor.id)
    );

    if (assignedRecords.length === 0) {
      throw new AuthorizationError(
        "Technicians can only view vehicles with service records assigned to them"
      );
    }

    return {
      ...vehicle,
      serviceRecords: assignedRecords,
      maintenanceSummary: computeVehicleMaintenanceStatus(vehicle),
    };
  }

  return {
    ...vehicle,
    maintenanceSummary: computeVehicleMaintenanceStatus(vehicle),
  };
}

async function updateVehicle(id, data, actorId) {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Vehicle not found");
  }

  if (
    data.currentOdometer !== undefined &&
    data.currentOdometer < existing.currentOdometer
  ) {
    throw new BadRequestError(
      `Odometer reading (${data.currentOdometer}) cannot be lower than the current recorded reading (${existing.currentOdometer})`
    );
  }

  const effectiveOdometer = data.currentOdometer ?? existing.currentOdometer;
  const effectiveLastServiceOdometer =
    data.lastServiceOdometer !== undefined
      ? data.lastServiceOdometer
      : existing.lastServiceOdometer;

  if (
    effectiveLastServiceOdometer !== null &&
    effectiveLastServiceOdometer !== undefined &&
    effectiveLastServiceOdometer > effectiveOdometer
  ) {
    throw new BadRequestError(
      "Last service odometer cannot exceed the vehicle's current odometer reading"
    );
  }

  if (data.registrationNumber && data.registrationNumber !== existing.registrationNumber) {
    const duplicate = await prisma.vehicle.findUnique({
      where: { registrationNumber: data.registrationNumber },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError(
        `Vehicle with registration '${data.registrationNumber}' already exists`
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const vehicle = await tx.vehicle.update({
      where: { id },
      data,
    });
    await syncVehicleMaintenanceState(vehicle.id, actorId, tx);
    return vehicle;
  });

  return {
    ...updated,
    maintenanceSummary: computeVehicleMaintenanceStatus(updated),
  };
}

async function archiveVehicle(id) {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Vehicle not found");
  }

  if (existing.isArchived) {
    throw new ConflictError("Vehicle is already archived");
  }

  const archived = await prisma.vehicle.update({
    where: { id },
    data: {
      isArchived: true,
      archivedAt: new Date(),
    },
  });

  return {
    ...archived,
    maintenanceSummary: computeVehicleMaintenanceStatus(archived),
  };
}

async function restoreVehicle(id) {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Vehicle not found");
  }

  if (!existing.isArchived) {
    throw new ConflictError("Vehicle is not archived");
  }

  const restored = await prisma.vehicle.update({
    where: { id },
    data: {
      isArchived: false,
      archivedAt: null,
    },
  });

  return {
    ...restored,
    maintenanceSummary: computeVehicleMaintenanceStatus(restored),
  };
}

async function deleteVehicle(id) {
  const existing = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      _count: {
        select: { serviceRecords: true, overdueAlerts: true },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError("Vehicle not found");
  }

  if (existing._count.serviceRecords > 0 || existing._count.overdueAlerts > 0) {
    throw new ConflictError(
      "Vehicles with service history cannot be permanently deleted; archive the vehicle instead."
    );
  }

  await prisma.vehicle.delete({ where: { id } });
}

module.exports = {
  createVehicle,
  listVehicles,
  getVehicleById,
  updateVehicle,
  archiveVehicle,
  restoreVehicle,
  deleteVehicle,
  computeMaintenanceSummary: computeVehicleMaintenanceStatus,
};
