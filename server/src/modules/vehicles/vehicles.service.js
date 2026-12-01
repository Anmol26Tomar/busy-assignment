const { prisma } = require("../../db/prisma");
const {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../../utils/errors");

function computeMaintenanceSummary(vehicle) {
  const baseDate = vehicle.lastServiceDate || vehicle.createdAt;
  const nextDueDate = baseDate
    ? new Date(baseDate.getTime() + vehicle.dateIntervalDays * 24 * 60 * 60 * 1000)
    : null;

  const baseOdometer = vehicle.lastServiceOdometer ?? 0;
  const nextDueOdometer = baseOdometer + vehicle.mileageInterval;

  const now = new Date();
  const isDateIntervalReached = nextDueDate ? now >= nextDueDate : false;
  const isMileageIntervalReached = vehicle.currentOdometer >= nextDueOdometer;

  return {
    nextDueDate,
    nextDueOdometer,
    isDateIntervalReached,
    isMileageIntervalReached,
    isIntervalReached: isDateIntervalReached || isMileageIntervalReached,
  };
}

async function createVehicle(data) {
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

  const vehicle = await prisma.vehicle.create({
    data,
  });

  return {
    ...vehicle,
    maintenanceSummary: computeMaintenanceSummary(vehicle),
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
    maintenanceSummary: computeMaintenanceSummary(vehicle),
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
      maintenanceSummary: computeMaintenanceSummary(vehicle),
    };
  }

  return {
    ...vehicle,
    maintenanceSummary: computeMaintenanceSummary(vehicle),
  };
}

async function updateVehicle(id, data) {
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

  const updated = await prisma.vehicle.update({
    where: { id },
    data,
  });

  return {
    ...updated,
    maintenanceSummary: computeMaintenanceSummary(updated),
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
    maintenanceSummary: computeMaintenanceSummary(archived),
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
    maintenanceSummary: computeMaintenanceSummary(restored),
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
  computeMaintenanceSummary,
};
