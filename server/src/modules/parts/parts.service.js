const { prisma } = require("../../db/prisma");
const { appendTimelineEvent } = require("../../db/timeline");
const {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../../utils/errors");

async function listParts({ search, category, lowStockOnly }) {
  const where = {};
  if (category) {
    where.category = { equals: category, mode: "insensitive" };
  }
  if (search) {
    where.OR = [
      { sku: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
      { supplier: { contains: search, mode: "insensitive" } },
    ];
  }

  const allParts = await prisma.inventoryPart.findMany({
    where,
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { usages: true } },
    },
  });

  const enriched = allParts.map((part) => ({
    ...part,
    isLowStock: part.stockQty <= part.reorderLevel,
  }));

  const filtered = lowStockOnly === "true" ? enriched.filter((p) => p.isLowStock) : enriched;

  const lowStockCount = enriched.filter((p) => p.isLowStock).length;
  const totalInventoryValueInr = Number(
    enriched.reduce((sum, p) => sum + p.stockQty * p.unitCostInr, 0).toFixed(2)
  );
  const categories = [...new Set(enriched.map((p) => p.category))].sort();

  return {
    parts: filtered,
    categories,
    summary: {
      totalParts: enriched.length,
      lowStockCount,
      totalInventoryValueInr,
    },
  };
}

async function createPart(data) {
  const existing = await prisma.inventoryPart.findUnique({ where: { sku: data.sku } });
  if (existing) {
    throw new ConflictError(`Part with SKU '${data.sku}' already exists`);
  }

  const part = await prisma.inventoryPart.create({
    data: {
      sku: data.sku,
      name: data.name,
      category: data.category,
      stockQty: data.stockQty,
      reorderLevel: data.reorderLevel,
      unitCostInr: data.unitCostInr,
      supplier: data.supplier || null,
    },
    include: { _count: { select: { usages: true } } },
  });

  return { ...part, isLowStock: part.stockQty <= part.reorderLevel };
}

async function restockPart(id, data) {
  const existing = await prisma.inventoryPart.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Inventory part not found");
  }

  const updated = await prisma.inventoryPart.update({
    where: { id },
    data: {
      stockQty: existing.stockQty + data.addQty,
      ...(data.unitCostInr !== undefined ? { unitCostInr: data.unitCostInr } : {}),
      ...(data.reorderLevel !== undefined ? { reorderLevel: data.reorderLevel } : {}),
      ...(data.supplier !== undefined ? { supplier: data.supplier } : {}),
    },
    include: { _count: { select: { usages: true } } },
  });

  return { ...updated, isLowStock: updated.stockQty <= updated.reorderLevel };
}

async function assertCanModifyServiceParts(serviceRecordId, actor, tx) {
  const record = await tx.serviceRecord.findUnique({
    where: { id: serviceRecordId },
    include: {
      assignments: true,
    },
  });
  if (!record) {
    throw new NotFoundError("Service record not found");
  }

  if (actor.role !== "FLEET_MANAGER") {
    const isAssigned = record.assignments.some((a) => a.technicianId === actor.id);
    if (!isAssigned) {
      throw new AuthorizationError("You do not have permission to modify parts on this service record");
    }
  }

  if (record.status === "COMPLETED") {
    throw new BadRequestError("Cannot modify parts on a COMPLETED service record");
  }

  return record;
}

async function attachPartToService(serviceRecordId, { partId, quantity }, actor) {
  return prisma.$transaction(async (tx) => {
    await assertCanModifyServiceParts(serviceRecordId, actor, tx);

    const part = await tx.inventoryPart.findUnique({ where: { id: partId } });
    if (!part) {
      throw new NotFoundError("Inventory part not found");
    }
    if (part.stockQty < quantity) {
      throw new BadRequestError(
        `Insufficient stock for ${part.name} (${part.sku}): requested ${quantity}, available ${part.stockQty}`
      );
    }

    await tx.inventoryPart.update({
      where: { id: part.id },
      data: { stockQty: part.stockQty - quantity },
    });

    const usage = await tx.servicePartUsage.create({
      data: {
        serviceRecordId,
        partId: part.id,
        quantity,
        unitCostInr: part.unitCostInr,
        addedById: actor.id,
      },
      include: {
        part: true,
        addedBy: { select: { id: true, name: true, role: true } },
      },
    });

    await appendTimelineEvent(
      {
        serviceRecordId,
        actorId: actor.id,
        eventType: "NOTE_ADDED",
        note: `Used ${quantity}x ${part.name} (${part.sku}) from parts inventory.`,
        metadata: { partId: part.id, sku: part.sku, quantity, unitCostInr: part.unitCostInr },
      },
      tx
    );

    return usage;
  });
}

async function removePartFromService(serviceRecordId, usageId, actor) {
  return prisma.$transaction(async (tx) => {
    await assertCanModifyServiceParts(serviceRecordId, actor, tx);

    const usage = await tx.servicePartUsage.findUnique({
      where: { id: usageId },
      include: { part: true },
    });
    if (!usage || usage.serviceRecordId !== serviceRecordId) {
      throw new NotFoundError("Part usage entry not found on this service record");
    }

    await tx.inventoryPart.update({
      where: { id: usage.partId },
      data: { stockQty: { increment: usage.quantity } },
    });

    await tx.servicePartUsage.delete({ where: { id: usageId } });

    await appendTimelineEvent(
      {
        serviceRecordId,
        actorId: actor.id,
        eventType: "NOTE_ADDED",
        note: `Returned ${usage.quantity}x ${usage.part.name} (${usage.part.sku}) to parts inventory.`,
        metadata: { partId: usage.partId, sku: usage.part.sku, quantity: usage.quantity },
      },
      tx
    );
  });
}

module.exports = {
  listParts,
  createPart,
  restockPart,
  attachPartToService,
  removePartFromService,
};
