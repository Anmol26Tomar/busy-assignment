const { prisma } = require("../../db/prisma");
const { NotFoundError } = require("../../utils/errors");
const { MS_PER_DAY } = require("../maintenance/maintenance.engine");
const { assertVehicleAccess } = require("../vehicles/vehicleAccess");

function evaluateExpiryStatus(expiryDate, now = new Date()) {
  if (!expiryDate) {
    return { status: "UNSET", daysRemaining: null };
  }
  const diffDays = Math.ceil((new Date(expiryDate).getTime() - now.getTime()) / MS_PER_DAY);
  if (diffDays < 0) {
    return { status: "EXPIRED", daysRemaining: diffDays };
  }
  if (diffDays <= 30) {
    return { status: "EXPIRING_SOON", daysRemaining: diffDays };
  }
  return { status: "VALID", daysRemaining: diffDays };
}

function getScopedVehicleFilter(actor) {
  if (actor.role === "FLEET_MANAGER") {
    return { isArchived: false };
  }
  return {
    isArchived: false,
    serviceRecords: {
      some: { assignments: { some: { technicianId: actor.id } } },
    },
  };
}

async function listRenewalReminders(actor, now = new Date()) {
  const vehicles = await prisma.vehicle.findMany({
    where: getScopedVehicleFilter(actor),
    orderBy: [{ registrationNumber: "asc" }],
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      hubLocation: true,
      insuranceProvider: true,
      insurancePolicyNumber: true,
      insuranceExpiryDate: true,
      registrationExpiryDate: true,
      pucExpiryDate: true,
    },
  });

  let expiredCount = 0;
  let expiringSoonCount = 0;

  const reminders = vehicles.map((v) => {
    const insurance = evaluateExpiryStatus(v.insuranceExpiryDate, now);
    const registration = evaluateExpiryStatus(v.registrationExpiryDate, now);
    const puc = evaluateExpiryStatus(v.pucExpiryDate, now);

    const statuses = [insurance.status, registration.status, puc.status];
    if (statuses.includes("EXPIRED")) expiredCount += 1;
    else if (statuses.includes("EXPIRING_SOON")) expiringSoonCount += 1;

    return {
      ...v,
      insuranceStatus: insurance,
      registrationStatus: registration,
      pucStatus: puc,
    };
  });

  return {
    reminders,
    summary: {
      totalVehicles: reminders.length,
      expiredCount,
      expiringSoonCount,
      compliantCount: reminders.length - expiredCount - expiringSoonCount,
    },
  };
}

async function updateCompliance(vehicleId, data) {
  const existing = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!existing) throw new NotFoundError("Vehicle not found");

  return prisma.vehicle.update({
    where: { id: vehicleId },
    data,
  });
}

async function assignDriver(vehicleId, data) {
  const existing = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!existing) throw new NotFoundError("Vehicle not found");

  return prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      assignedDriverName: data.assignedDriverName || null,
      assignedDriverPhone: data.assignedDriverPhone || null,
      assignedDriverLicense: data.assignedDriverLicense || null,
    },
  });
}

async function listLocations(actor) {
  const vehicles = await prisma.vehicle.findMany({
    where: getScopedVehicleFilter(actor),
    orderBy: [{ registrationNumber: "asc" }],
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      vehicleType: true,
      hubLocation: true,
      assignedDriverName: true,
      assignedDriverPhone: true,
      currentOdometer: true,
      currentLat: true,
      currentLng: true,
      lastLocationName: true,
      locationUpdatedAt: true,
      trackingStatus: true,
    },
  });

  const movingCount = vehicles.filter((v) => v.trackingStatus === "Moving").length;
  const inBayCount = vehicles.filter((v) => v.trackingStatus === "In Service Bay").length;

  return {
    vehicles,
    summary: {
      trackedCount: vehicles.filter((v) => v.currentLat !== null && v.currentLng !== null).length,
      movingCount,
      inBayCount,
    },
  };
}

async function updateLocation(vehicleId, data, actor) {
  return prisma.$transaction(async (tx) => {
    await assertVehicleAccess(vehicleId, actor, tx);
    return tx.vehicle.update({
      where: { id: vehicleId },
      data: {
        currentLat: data.currentLat,
        currentLng: data.currentLng,
        lastLocationName: data.lastLocationName,
        trackingStatus: data.trackingStatus,
        locationUpdatedAt: new Date(),
      },
    });
  });
}

async function getCostReport({ vehicleId, months = 6 }, actor) {
  const now = new Date();
  const startMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));

  const vehicleWhere = {
    ...getScopedVehicleFilter(actor),
    ...(vehicleId ? { id: vehicleId } : {}),
  };

  const vehicles = await prisma.vehicle.findMany({
    where: vehicleWhere,
    orderBy: [{ registrationNumber: "asc" }],
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      currentOdometer: true,
      fuelLogs: {
        where: { fillDate: { gte: startMonth } },
        select: { fillDate: true, costInr: true },
      },
      serviceRecords: {
        select: {
          createdAt: true,
          serviceDate: true,
          completedAt: true,
          laborCostInr: true,
          partUsages: {
            select: { quantity: true, unitCostInr: true, createdAt: true },
          },
        },
      },
      tripLogs: {
        where: { tripDate: { gte: startMonth } },
        select: { distanceKm: true },
      },
    },
  });

  const monthBuckets = [];
  const bucketMap = new Map();
  for (let i = 0; i < months; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1) + i, 1));
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
    const entry = {
      monthKey: key,
      monthLabel: label,
      fuelCostInr: 0,
      laborCostInr: 0,
      partsCostInr: 0,
      totalCostInr: 0,
    };
    monthBuckets.push(entry);
    bucketMap.set(key, entry);
  }

  let totalFuelSpendInr = 0;
  let totalLaborSpendInr = 0;
  let totalPartsSpendInr = 0;

  const vehicleCosts = vehicles.map((v) => {
    let fuelCostInr = 0;
    let laborCostInr = 0;
    let partsCostInr = 0;

    for (const fl of v.fuelLogs) {
      fuelCostInr += fl.costInr;
      const key = new Date(fl.fillDate).toISOString().slice(0, 7);
      const b = bucketMap.get(key);
      if (b) b.fuelCostInr += fl.costInr;
    }

    for (const sr of v.serviceRecords) {
      const refDate = sr.serviceDate || sr.completedAt || sr.createdAt;
      const key = new Date(refDate).toISOString().slice(0, 7);
      const labor = sr.laborCostInr || 0;
      laborCostInr += labor;
      const b = bucketMap.get(key);
      if (b) b.laborCostInr += labor;

      for (const pu of sr.partUsages) {
        const sub = pu.quantity * pu.unitCostInr;
        partsCostInr += sub;
        const pKey = new Date(pu.createdAt || refDate).toISOString().slice(0, 7);
        const pb = bucketMap.get(pKey) || b;
        if (pb) pb.partsCostInr += sub;
      }
    }

    totalFuelSpendInr += fuelCostInr;
    totalLaborSpendInr += laborCostInr;
    totalPartsSpendInr += partsCostInr;

    const totalCostInr = Number((fuelCostInr + laborCostInr + partsCostInr).toFixed(2));
    const trackedTripKm = v.tripLogs.reduce((s, t) => s + t.distanceKm, 0);

    return {
      vehicleId: v.id,
      registrationNumber: v.registrationNumber,
      make: v.make,
      model: v.model,
      fuelCostInr: Number(fuelCostInr.toFixed(2)),
      laborCostInr: Number(laborCostInr.toFixed(2)),
      partsCostInr: Number(partsCostInr.toFixed(2)),
      totalCostInr,
      trackedTripKm,
      costPerKm: trackedTripKm > 0 ? Number((totalCostInr / trackedTripKm).toFixed(2)) : null,
    };
  });

  for (const b of monthBuckets) {
    b.fuelCostInr = Number(b.fuelCostInr.toFixed(2));
    b.laborCostInr = Number(b.laborCostInr.toFixed(2));
    b.partsCostInr = Number(b.partsCostInr.toFixed(2));
    b.totalCostInr = Number((b.fuelCostInr + b.laborCostInr + b.partsCostInr).toFixed(2));
  }

  return {
    monthlyTrend: monthBuckets,
    vehicleCosts: vehicleCosts.sort((a, b) => b.totalCostInr - a.totalCostInr),
    summary: {
      totalFuelSpendInr: Number(totalFuelSpendInr.toFixed(2)),
      totalMaintenanceSpendInr: Number((totalLaborSpendInr + totalPartsSpendInr).toFixed(2)),
      totalFleetSpendInr: Number(
        (totalFuelSpendInr + totalLaborSpendInr + totalPartsSpendInr).toFixed(2)
      ),
    },
  };
}

async function listWarrantyRecalls(actor) {
  const vehicleWhere = getScopedVehicleFilter(actor);

  const [records, vehicles] = await Promise.all([
    prisma.warrantyRecall.findMany({
      where: { vehicle: vehicleWhere },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        vehicle: {
          select: {
            id: true,
            registrationNumber: true,
            make: true,
            model: true,
            currentOdometer: true,
            warrantyProvider: true,
            warrantyExpiryDate: true,
            warrantyExpiryOdometer: true,
          },
        },
      },
    }),
    prisma.vehicle.findMany({
      where: vehicleWhere,
      orderBy: [{ registrationNumber: "asc" }],
      select: {
        id: true,
        registrationNumber: true,
        make: true,
        model: true,
        currentOdometer: true,
        warrantyProvider: true,
        warrantyExpiryDate: true,
        warrantyExpiryOdometer: true,
      },
    }),
  ]);

  const now = new Date();
  const vehicleWarranties = vehicles.map((v) => {
    const expiry = evaluateExpiryStatus(v.warrantyExpiryDate, now);
    const overKm =
      v.warrantyExpiryOdometer !== null &&
      v.warrantyExpiryOdometer !== undefined &&
      v.currentOdometer > v.warrantyExpiryOdometer;

    let warrantyStatus = expiry.status;
    if (overKm) warrantyStatus = "EXPIRED";

    return {
      ...v,
      warrantyStatus,
      daysRemaining: expiry.daysRemaining,
      kmRemaining:
        v.warrantyExpiryOdometer !== null && v.warrantyExpiryOdometer !== undefined
          ? v.warrantyExpiryOdometer - v.currentOdometer
          : null,
    };
  });

  return {
    records,
    vehicleWarranties,
    summary: {
      openRecallsCount: records.filter(
        (r) => r.recordType === "MANUFACTURER_RECALL" && r.status !== "RESOLVED"
      ).length,
      openClaimsCount: records.filter(
        (r) => r.recordType === "WARRANTY_CLAIM" && r.status !== "RESOLVED"
      ).length,
      activeWarrantyVehicles: vehicleWarranties.filter(
        (w) => w.warrantyStatus === "VALID" || w.warrantyStatus === "EXPIRING_SOON"
      ).length,
    },
  };
}

async function createWarrantyRecall(data) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: data.vehicleId } });
  if (!vehicle) throw new NotFoundError("Vehicle not found");

  return prisma.warrantyRecall.create({
    data: {
      vehicleId: data.vehicleId,
      recordType: data.recordType,
      title: data.title,
      referenceNumber: data.referenceNumber,
      status: data.status,
      expiresAt: data.expiresAt || null,
      odometerLimit: data.odometerLimit ?? null,
      coverageNotes: data.coverageNotes || null,
      resolvedAt: data.status === "RESOLVED" ? new Date() : null,
    },
    include: {
      vehicle: {
        select: { id: true, registrationNumber: true, make: true, model: true },
      },
    },
  });
}

async function updateWarrantyStatus(id, data) {
  const existing = await prisma.warrantyRecall.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Warranty/Recall record not found");

  return prisma.warrantyRecall.update({
    where: { id },
    data: {
      status: data.status,
      ...(data.coverageNotes !== undefined ? { coverageNotes: data.coverageNotes } : {}),
      resolvedAt: data.status === "RESOLVED" ? new Date() : null,
    },
    include: {
      vehicle: {
        select: { id: true, registrationNumber: true, make: true, model: true },
      },
    },
  });
}

module.exports = {
  listRenewalReminders,
  updateCompliance,
  assignDriver,
  listLocations,
  updateLocation,
  getCostReport,
  listWarrantyRecalls,
  createWarrantyRecall,
  updateWarrantyStatus,
};
