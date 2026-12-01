const { prisma } = require("../../db/prisma");
const { ConflictError, NotFoundError } = require("../../utils/errors");
const { evaluateFleetMaintenance } = require("../maintenance/maintenance.engine");

function buildAlertWhere({ includeDismissed = false }, actor) {
  const where = {
    vehicle: { isArchived: false },
  };

  if (!includeDismissed) {
    where.isDismissed = false;
    where.serviceRecord = {
      status: "DUE",
      ...(actor.role === "TECHNICIAN"
        ? { assignments: { some: { technicianId: actor.id } } }
        : {}),
    };
  } else if (actor.role === "TECHNICIAN") {
    where.serviceRecord = {
      assignments: { some: { technicianId: actor.id } },
    };
  }

  return where;
}

async function listAlerts({ includeDismissed = "false" }, actor) {
  if (actor.role === "FLEET_MANAGER") {
    await evaluateFleetMaintenance(actor.id);
  }

  const showDismissed = includeDismissed === "true";
  const where = buildAlertWhere({ includeDismissed: showDismissed }, actor);

  const alerts = await prisma.overdueAlert.findMany({
    where,
    orderBy: [{ isDismissed: "asc" }, { createdAt: "desc" }],
    include: {
      vehicle: {
        select: {
          id: true,
          registrationNumber: true,
          make: true,
          model: true,
          currentOdometer: true,
          gracePeriodDays: true,
          isArchived: true,
        },
      },
      serviceRecord: {
        select: {
          id: true,
          description: true,
          status: true,
          dueSince: true,
          createdAt: true,
        },
      },
      dismissedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return alerts;
}

async function getActiveAlertCount(actor) {
  if (actor.role === "FLEET_MANAGER") {
    await evaluateFleetMaintenance(actor.id);
  }

  const where = buildAlertWhere({ includeDismissed: false }, actor);
  const activeCount = await prisma.overdueAlert.count({ where });
  return { activeCount };
}

async function dismissAlert(alertId, actor) {
  const existing = await prisma.overdueAlert.findUnique({
    where: { id: alertId },
  });

  if (!existing) {
    throw new NotFoundError("Overdue alert not found");
  }

  if (existing.isDismissed) {
    throw new ConflictError("Overdue alert has already been dismissed for this cycle");
  }

  const dismissed = await prisma.overdueAlert.update({
    where: { id: alertId },
    data: {
      isDismissed: true,
      dismissedAt: new Date(),
      dismissedById: actor.id,
    },
    include: {
      vehicle: {
        select: { id: true, registrationNumber: true, make: true, model: true },
      },
      serviceRecord: {
        select: { id: true, description: true, status: true, dueSince: true },
      },
      dismissedBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return dismissed;
}

module.exports = {
  listAlerts,
  getActiveAlertCount,
  dismissAlert,
};
