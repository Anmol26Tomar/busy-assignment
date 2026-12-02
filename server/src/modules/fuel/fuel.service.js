const { prisma } = require("../../db/prisma");
const { BadRequestError, NotFoundError } = require("../../utils/errors");
const { syncVehicleMaintenanceState } = require("../maintenance/maintenance.engine");
const { assertVehicleAccess } = require("../vehicles/vehicleAccess");

function computeEfficiencyMetrics(orderedLogs) {
  const byVehicle = new Map();
  for (const log of orderedLogs) {
    if (!byVehicle.has(log.vehicleId)) {
      byVehicle.set(log.vehicleId, []);
    }
    byVehicle.get(log.vehicleId).push(log);
  }

  const enrichedById = new Map();
  const vehicleStats = [];

  for (const [vehicleId, logs] of byVehicle.entries()) {
    const sorted = [...logs].sort(
      (a, b) => a.odometer - b.odometer || new Date(a.fillDate) - new Date(b.fillDate)
    );

    let totalKmTracked = 0;
    let totalLitresForEfficiency = 0;
    let totalCostForEfficiency = 0;
    let totalLitres = 0;
    let totalCostInr = 0;

    for (let i = 0; i < sorted.length; i += 1) {
      const curr = sorted[i];
      totalLitres += curr.litres;
      totalCostInr += curr.costInr;

      let deltaKm = null;
      let kmPerLitre = null;
      let costPerKm = null;

      if (i > 0) {
        const prev = sorted[i - 1];
        const diff = curr.odometer - prev.odometer;
        if (diff > 0 && curr.litres > 0) {
          deltaKm = diff;
          kmPerLitre = Number((diff / curr.litres).toFixed(2));
          costPerKm = Number((curr.costInr / diff).toFixed(2));
          totalKmTracked += diff;
          totalLitresForEfficiency += curr.litres;
          totalCostForEfficiency += curr.costInr;
        }
      }

      enrichedById.set(curr.id, {
        ...curr,
        deltaKm,
        kmPerLitre,
        costPerKm,
      });
    }

    const vInfo = sorted[0].vehicle;
    vehicleStats.push({
      vehicleId,
      registrationNumber: vInfo.registrationNumber,
      make: vInfo.make,
      model: vInfo.model,
      fillsCount: sorted.length,
      totalLitres: Number(totalLitres.toFixed(1)),
      totalCostInr: Number(totalCostInr.toFixed(2)),
      avgKmPerLitre:
        totalLitresForEfficiency > 0
          ? Number((totalKmTracked / totalLitresForEfficiency).toFixed(2))
          : null,
      avgCostPerKm:
        totalKmTracked > 0
          ? Number((totalCostForEfficiency / totalKmTracked).toFixed(2))
          : null,
    });
  }

  return { enrichedById, vehicleStats };
}

async function listFuelLogs({ vehicleId, search, page = 1, limit = 20 }, actor) {
  const where = {};
  if (vehicleId) where.vehicleId = vehicleId;
  if (search) {
    where.OR = [
      { stationName: { contains: search, mode: "insensitive" } },
      { fuelType: { contains: search, mode: "insensitive" } },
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

  const allScoped = await prisma.fuelLog.findMany({
    where,
    orderBy: [{ fillDate: "desc" }, { createdAt: "desc" }],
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

  const { enrichedById, vehicleStats } = computeEfficiencyMetrics(allScoped);

  const total = allScoped.length;
  const skip = (page - 1) * limit;
  const pageLogs = allScoped.slice(skip, skip + limit).map((l) => enrichedById.get(l.id));

  const totalLitres = allScoped.reduce((acc, l) => acc + l.litres, 0);
  const totalCostInr = allScoped.reduce((acc, l) => acc + l.costInr, 0);

  const effEntries = pageLogs.length
    ? Array.from(enrichedById.values()).filter((l) => l.kmPerLitre !== null)
    : [];
  const avgKmPerLitre =
    effEntries.length > 0
      ? Number(
          (
            effEntries.reduce((acc, l) => acc + l.kmPerLitre, 0) / effEntries.length
          ).toFixed(2)
        )
      : null;
  const avgCostPerKm =
    effEntries.length > 0
      ? Number(
          (effEntries.reduce((acc, l) => acc + l.costPerKm, 0) / effEntries.length).toFixed(
            2
          )
        )
      : null;

  return {
    fuelLogs: pageLogs,
    vehicleEfficiency: vehicleStats.sort(
      (a, b) => (b.avgKmPerLitre || 0) - (a.avgKmPerLitre || 0)
    ),
    summary: {
      totalFills: total,
      totalLitres: Number(totalLitres.toFixed(1)),
      totalCostInr: Number(totalCostInr.toFixed(2)),
      avgKmPerLitre,
      avgCostPerKm,
    },
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function createFuelLog(data, actor) {
  return prisma.$transaction(async (tx) => {
    const vehicle = await assertVehicleAccess(data.vehicleId, actor, tx);

    if (data.odometer < vehicle.currentOdometer) {
      throw new BadRequestError(
        `Fuel odometer (${data.odometer} km) cannot be lower than vehicle's current odometer (${vehicle.currentOdometer} km)`
      );
    }

    const log = await tx.fuelLog.create({
      data: {
        vehicleId: vehicle.id,
        fillDate: data.fillDate || new Date(),
        odometer: data.odometer,
        litres: data.litres,
        costInr: data.costInr,
        fuelType: data.fuelType,
        stationName: data.stationName || null,
        fullTank: data.fullTank,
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

    if (data.odometer > vehicle.currentOdometer) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: data.odometer },
      });
      await syncVehicleMaintenanceState(vehicle.id, actor.id, tx);
    }

    return log;
  });
}

async function deleteFuelLog(id) {
  const existing = await prisma.fuelLog.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Fuel log not found");
  }
  await prisma.fuelLog.delete({ where: { id } });
}

module.exports = {
  listFuelLogs,
  createFuelLog,
  deleteFuelLog,
};
