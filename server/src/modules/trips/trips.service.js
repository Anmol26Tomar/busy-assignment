const { prisma } = require("../../db/prisma");
const { BadRequestError, NotFoundError } = require("../../utils/errors");
const { syncVehicleMaintenanceState } = require("../maintenance/maintenance.engine");
const { assertVehicleAccess } = require("../vehicles/vehicleAccess");

async function listTrips({ vehicleId, search, page = 1, limit = 20 }, actor) {
  const where = {};

  if (vehicleId) {
    where.vehicleId = vehicleId;
  }

  if (search) {
    where.OR = [
      { driverName: { contains: search, mode: "insensitive" } },
      { origin: { contains: search, mode: "insensitive" } },
      { destination: { contains: search, mode: "insensitive" } },
      { vehicle: { registrationNumber: { contains: search, mode: "insensitive" } } },
    ];
  }

  if (actor.role === "TECHNICIAN") {
    where.vehicle = {
      ...(where.vehicle || {}),
      serviceRecords: {
        some: { assignments: { some: { technicianId: actor.id } } },
      },
    };
  }

  const skip = (page - 1) * limit;

  const [total, trips, allMatchingForDrivers] = await Promise.all([
    prisma.tripLog.count({ where }),
    prisma.tripLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ tripDate: "desc" }, { createdAt: "desc" }],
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
        loggedBy: {
          select: { id: true, name: true, role: true },
        },
      },
    }),
    prisma.tripLog.groupBy({
      by: ["driverName"],
      where,
      _count: { _all: true },
      _sum: { distanceKm: true },
    }),
  ]);

  const driverSummaries = allMatchingForDrivers
    .map((row) => ({
      driverName: row.driverName,
      tripCount: row._count._all,
      totalDistanceKm: row._sum.distanceKm || 0,
    }))
    .sort((a, b) => b.totalDistanceKm - a.totalDistanceKm);

  const totalDistanceKm = driverSummaries.reduce((sum, d) => sum + d.totalDistanceKm, 0);

  return {
    trips,
    driverSummaries,
    summary: {
      totalTrips: total,
      totalDistanceKm,
      uniqueDrivers: driverSummaries.length,
    },
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function createTrip(data, actor) {
  return prisma.$transaction(async (tx) => {
    const vehicle = await assertVehicleAccess(data.vehicleId, actor, tx);

    if (data.endOdometer < vehicle.currentOdometer) {
      throw new BadRequestError(
        `End odometer (${data.endOdometer} km) cannot be lower than vehicle's current odometer (${vehicle.currentOdometer} km)`
      );
    }

    const distanceKm = data.endOdometer - data.startOdometer;
    const trip = await tx.tripLog.create({
      data: {
        vehicleId: vehicle.id,
        driverName: data.driverName,
        driverPhone: data.driverPhone || null,
        origin: data.origin,
        destination: data.destination,
        startOdometer: data.startOdometer,
        endOdometer: data.endOdometer,
        distanceKm,
        tripDate: data.tripDate || new Date(),
        notes: data.notes || null,
        loggedById: actor.id,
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
        loggedBy: { select: { id: true, name: true, role: true } },
      },
    });

    if (data.endOdometer > vehicle.currentOdometer) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: data.endOdometer },
      });
      await syncVehicleMaintenanceState(vehicle.id, actor.id, tx);
    }

    return trip;
  });
}

async function deleteTrip(id) {
  const existing = await prisma.tripLog.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Trip log not found");
  }
  await prisma.tripLog.delete({ where: { id } });
}

module.exports = {
  listTrips,
  createTrip,
  deleteTrip,
};
