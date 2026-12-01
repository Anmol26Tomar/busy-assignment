const { prisma } = require("./prisma");

/**
 * Append-only repository for ServiceTimelineEvent.
 * Intentionally exposes only create and read operations; existing timeline rows
 * cannot be edited or deleted through the application or database.
 */
async function appendTimelineEvent(input, tx = prisma) {
  const {
    serviceRecordId,
    actorId,
    eventType,
    previousStatus = null,
    newStatus = null,
    targetTechnicianId = null,
    note = null,
    metadata = null,
  } = input;

  if (!serviceRecordId || !actorId || !eventType) {
    throw new Error("serviceRecordId, actorId, and eventType are required for timeline events");
  }

  if (eventType === "STATUS_CHANGED" && (!previousStatus || !newStatus)) {
    throw new Error("STATUS_CHANGED timeline events require previousStatus and newStatus");
  }

  if (
    (eventType === "TECHNICIAN_ASSIGNED" || eventType === "TECHNICIAN_UNASSIGNED") &&
    !targetTechnicianId
  ) {
    throw new Error(`${eventType} timeline events require targetTechnicianId`);
  }

  return tx.serviceTimelineEvent.create({
    data: {
      serviceRecordId,
      actorId,
      eventType,
      previousStatus,
      newStatus,
      targetTechnicianId,
      note,
      metadata,
    },
  });
}

async function listTimelineEvents(serviceRecordId, tx = prisma) {
  return tx.serviceTimelineEvent.findMany({
    where: { serviceRecordId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      actor: {
        select: { id: true, name: true, email: true, role: true },
      },
      targetTechnician: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });
}

module.exports = {
  appendTimelineEvent,
  listTimelineEvents,
};
