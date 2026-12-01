const { prisma } = require("../../db/prisma");
const { appendTimelineEvent } = require("../../db/timeline");

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function addDays(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/**
 * Computes whether a vehicle has reached its maintenance due threshold based on
 * whichever comes first: date interval elapsed or mileage interval reached.
 */
function computeVehicleMaintenanceStatus(vehicle, now = new Date()) {
  const baseDate = vehicle.lastServiceDate || vehicle.createdAt;
  const nextDueDate = baseDate ? addDays(new Date(baseDate), vehicle.dateIntervalDays) : null;

  const baseOdometer = vehicle.lastServiceOdometer ?? vehicle.currentOdometer;
  const nextDueOdometer = baseOdometer + vehicle.mileageInterval;

  const isDateIntervalReached = nextDueDate ? now >= nextDueDate : false;
  const isMileageIntervalReached = vehicle.currentOdometer >= nextDueOdometer;
  const isIntervalReached = isDateIntervalReached || isMileageIntervalReached;

  let dueReason = null;
  if (isDateIntervalReached && isMileageIntervalReached) {
    dueReason = "BOTH";
  } else if (isDateIntervalReached) {
    dueReason = "DATE_INTERVAL";
  } else if (isMileageIntervalReached) {
    dueReason = "MILEAGE_INTERVAL";
  }

  return {
    baseDate,
    baseOdometer,
    nextDueDate,
    nextDueOdometer,
    isDateIntervalReached,
    isMileageIntervalReached,
    isIntervalReached,
    dueReason,
    gracePeriodDays: vehicle.gracePeriodDays ?? 7,
  };
}

function isServiceRecordOverdue(serviceRecord, vehicle, now = new Date()) {
  if (!serviceRecord || serviceRecord.status !== "DUE") {
    return false;
  }
  const graceDays = vehicle?.gracePeriodDays ?? 7;
  const overdueThreshold = addDays(new Date(serviceRecord.dueSince), graceDays);
  return now >= overdueThreshold;
}

function buildAutoDueDescription(vehicle, summary) {
  if (summary.dueReason === "BOTH") {
    return `Scheduled ${vehicle.dateIntervalDays}-day / ${vehicle.mileageInterval.toLocaleString()}-mile preventative maintenance`;
  }
  if (summary.dueReason === "MILEAGE_INTERVAL") {
    return `Mileage interval (${vehicle.mileageInterval.toLocaleString()} mi) preventative maintenance`;
  }
  return `Date interval (${vehicle.dateIntervalDays}-day) preventative maintenance`;
}

/**
 * Evaluates a single vehicle inside a transaction:
 * - If non-archived, interval is reached, and no open (DUE/BOOKED/IN_SERVICE) record exists,
 *   creates a DUE ServiceRecord and logs RECORD_CREATED on its timeline.
 * - If a DUE record has remained unbooked past the vehicle's grace period, ensures an
 *   OverdueAlert exists for that maintenance cycle.
 */
async function syncVehicleMaintenanceState(vehicleId, actorId, tx = prisma, now = new Date()) {
  const vehicle = await tx.vehicle.findUnique({
    where: { id: vehicleId },
    include: {
      serviceRecords: {
        where: { status: { in: ["DUE", "BOOKED", "IN_SERVICE"] } },
        orderBy: [{ createdAt: "desc" }],
      },
      overdueAlerts: {
        orderBy: [{ cycleNumber: "desc" }],
        take: 1,
      },
    },
  });

  if (!vehicle || vehicle.isArchived) {
    return {
      vehicle,
      summary: vehicle ? computeVehicleMaintenanceStatus(vehicle, now) : null,
      createdServiceRecord: null,
      createdAlert: null,
    };
  }

  const summary = computeVehicleMaintenanceStatus(vehicle, now);
  let activeDueRecord = vehicle.serviceRecords.find((r) => r.status === "DUE") || null;
  let createdServiceRecord = null;
  let createdAlert = null;

  if (summary.isIntervalReached && vehicle.serviceRecords.length === 0) {
    createdServiceRecord = await tx.serviceRecord.create({
      data: {
        vehicleId: vehicle.id,
        description: buildAutoDueDescription(vehicle, summary),
        status: "DUE",
        dueSince: now,
      },
    });
    activeDueRecord = createdServiceRecord;

    if (actorId) {
      await appendTimelineEvent(
        {
          serviceRecordId: createdServiceRecord.id,
          actorId,
          eventType: "RECORD_CREATED",
          newStatus: "DUE",
          note: `Auto-flagged due (${summary.dueReason}).`,
          metadata: {
            dueReason: summary.dueReason,
            currentOdometer: vehicle.currentOdometer,
            nextDueOdometer: summary.nextDueOdometer,
            nextDueDate: summary.nextDueDate,
          },
        },
        tx
      );
    }
  }

  if (activeDueRecord && isServiceRecordOverdue(activeDueRecord, vehicle, now)) {
    const existingAlert = await tx.overdueAlert.findUnique({
      where: { serviceRecordId: activeDueRecord.id },
    });

    if (!existingAlert) {
      const nextCycleNumber = (vehicle.overdueAlerts[0]?.cycleNumber ?? 0) + 1;
      createdAlert = await tx.overdueAlert.create({
        data: {
          vehicleId: vehicle.id,
          serviceRecordId: activeDueRecord.id,
          cycleNumber: nextCycleNumber,
        },
      });
    }
  }

  return {
    vehicle,
    summary,
    createdServiceRecord,
    createdAlert,
  };
}

async function evaluateFleetMaintenance(actorId, now = new Date()) {
  const activeVehicles = await prisma.vehicle.findMany({
    where: { isArchived: false },
    include: {
      serviceRecords: {
        where: { status: { in: ["DUE", "BOOKED", "IN_SERVICE"] } },
        include: { overdueAlert: { select: { id: true } } },
      },
    },
  });

  const vehiclesNeedingSync = activeVehicles.filter((vehicle) => {
    const summary = computeVehicleMaintenanceStatus(vehicle, now);
    const needsNewDue = summary.isIntervalReached && vehicle.serviceRecords.length === 0;
    const activeDue = vehicle.serviceRecords.find((r) => r.status === "DUE");
    const needsNewAlert =
      Boolean(activeDue) &&
      !activeDue.overdueAlert &&
      isServiceRecordOverdue(activeDue, vehicle, now);
    const createdDueAlsoOverdue =
      needsNewDue && (vehicle.gracePeriodDays ?? 7) === 0;

    return needsNewDue || needsNewAlert || createdDueAlsoOverdue;
  });

  let createdRecordsCount = 0;
  let createdAlertsCount = 0;

  for (const v of vehiclesNeedingSync) {
    const result = await prisma.$transaction((tx) =>
      syncVehicleMaintenanceState(v.id, actorId, tx, now)
    );
    if (result.createdServiceRecord) createdRecordsCount += 1;
    if (result.createdAlert) createdAlertsCount += 1;
  }

  return {
    evaluatedVehicles: activeVehicles.length,
    createdRecordsCount,
    createdAlertsCount,
  };
}

module.exports = {
  MS_PER_DAY,
  addDays,
  computeVehicleMaintenanceStatus,
  isServiceRecordOverdue,
  syncVehicleMaintenanceState,
  evaluateFleetMaintenance,
};
