const { prisma } = require("../../db/prisma");
const {
  evaluateFleetMaintenance,
  isServiceRecordOverdue,
  MS_PER_DAY,
} = require("../maintenance/maintenance.engine");

function getUtcWeekStart(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d;
}

function formatWeekLabel(weekStart) {
  return weekStart.toISOString().slice(0, 10);
}

async function getDashboardSummary(actor, now = new Date()) {
  if (actor.role === "FLEET_MANAGER") {
    await evaluateFleetMaintenance(actor.id, now);
  }

  const isTech = actor.role === "TECHNICIAN";
  const recordScopeWhere = isTech
    ? { assignments: { some: { technicianId: actor.id } } }
    : {};

  const currentWeekStart = getUtcWeekStart(now);
  const eightWeeksStart = new Date(currentWeekStart.getTime() - 7 * 7 * MS_PER_DAY);

  const [openDueRecords, inServiceVehicles, statusGroups, technicians, completedInWindow] =
    await Promise.all([
      prisma.serviceRecord.findMany({
        where: {
          ...recordScopeWhere,
          status: "DUE",
          vehicle: { isArchived: false },
        },
        select: {
          id: true,
          vehicleId: true,
          status: true,
          dueSince: true,
          vehicle: {
            select: { gracePeriodDays: true },
          },
        },
      }),
      prisma.serviceRecord.findMany({
        where: {
          ...recordScopeWhere,
          status: "IN_SERVICE",
          vehicle: { isArchived: false },
        },
        distinct: ["vehicleId"],
        select: { vehicleId: true },
      }),
      prisma.serviceRecord.groupBy({
        by: ["status"],
        where: recordScopeWhere,
        _count: { _all: true },
      }),
      prisma.user.findMany({
        where: {
          role: "TECHNICIAN",
          status: "APPROVED",
          ...(isTech ? { id: actor.id } : {}),
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          employeeId: true,
          phone: true,
          specialty: true,
          experienceYears: true,
          availability: true,
          location: true,
          assignments: {
            select: {
              serviceRecord: {
                select: { status: true },
              },
            },
          },
        },
      }),
      prisma.serviceRecord.findMany({
        where: {
          ...recordScopeWhere,
          status: "COMPLETED",
          OR: [
            { serviceDate: { gte: eightWeeksStart } },
            { serviceDate: null, completedAt: { gte: eightWeeksStart } },
          ],
        },
        select: {
          id: true,
          serviceDate: true,
          completedAt: true,
        },
      }),
    ]);

  const dueVehicleIds = new Set();
  const overdueVehicleIds = new Set();
  for (const rec of openDueRecords) {
    dueVehicleIds.add(rec.vehicleId);
    if (isServiceRecordOverdue(rec, rec.vehicle, now)) {
      overdueVehicleIds.add(rec.vehicleId);
    }
  }

  const statusBreakdown = {
    DUE: 0,
    BOOKED: 0,
    IN_SERVICE: 0,
    COMPLETED: 0,
  };
  for (const group of statusGroups) {
    statusBreakdown[group.status] = group._count._all;
  }

  const technicianBreakdown = technicians.map((tech) => {
    const counts = {
      DUE: 0,
      BOOKED: 0,
      IN_SERVICE: 0,
      COMPLETED: 0,
    };
    for (const assignment of tech.assignments) {
      const s = assignment.serviceRecord.status;
      counts[s] = (counts[s] || 0) + 1;
    }
    return {
      technicianId: tech.id,
      name: tech.name,
      email: tech.email,
      employeeId: tech.employeeId,
      phone: tech.phone,
      specialty: tech.specialty,
      experienceYears: tech.experienceYears,
      availability: tech.availability,
      location: tech.location,
      totalAssigned: tech.assignments.length,
      due: counts.DUE,
      booked: counts.BOOKED,
      inService: counts.IN_SERVICE,
      completed: counts.COMPLETED,
      activeCount: counts.DUE + counts.BOOKED + counts.IN_SERVICE,
    };
  });

  // Build 8 ordered weekly buckets (oldest -> current week)
  const weekBuckets = [];
  const bucketMap = new Map();
  for (let i = 0; i < 8; i += 1) {
    const weekStart = new Date(eightWeeksStart.getTime() + i * 7 * MS_PER_DAY);
    const key = formatWeekLabel(weekStart);
    const bucket = {
      weekStart: weekStart.toISOString(),
      weekLabel: key,
      count: 0,
    };
    weekBuckets.push(bucket);
    bucketMap.set(key, bucket);
  }

  let servicesCompletedThisWeek = 0;
  const currentWeekKey = formatWeekLabel(currentWeekStart);

  for (const rec of completedInWindow) {
    const completionDate = rec.serviceDate || rec.completedAt;
    if (!completionDate) continue;
    const key = formatWeekLabel(getUtcWeekStart(completionDate));
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count += 1;
    }
    if (key === currentWeekKey) {
      servicesCompletedThisWeek += 1;
    }
  }

  return {
    headline: {
      vehiclesDue: dueVehicleIds.size,
      vehiclesInService: inServiceVehicles.length,
      servicesCompletedThisWeek,
      vehiclesOverdue: overdueVehicleIds.size,
    },
    statusBreakdown,
    technicianBreakdown,
    weeklyCompletions: weekBuckets,
  };
}

module.exports = {
  getDashboardSummary,
  getUtcWeekStart,
};
