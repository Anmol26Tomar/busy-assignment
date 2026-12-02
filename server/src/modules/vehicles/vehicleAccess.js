const { AuthorizationError, NotFoundError } = require("../../utils/errors");

/**
 * Ensures a vehicle exists and verifies whether the actor can operate on it.
 * Fleet Managers can access any vehicle; Technicians can access vehicles
 * linked to at least one service record assigned to them.
 */
async function assertVehicleAccess(vehicleId, actor, tx) {
  const vehicle = await tx.vehicle.findUnique({
    where: { id: vehicleId },
  });
  if (!vehicle) {
    throw new NotFoundError("Vehicle not found");
  }

  if (actor.role === "FLEET_MANAGER") {
    return vehicle;
  }

  const assignedCount = await tx.serviceRecord.count({
    where: {
      vehicleId,
      assignments: { some: { technicianId: actor.id } },
    },
  });

  if (assignedCount === 0) {
    throw new AuthorizationError("You do not have permission to log activity for this vehicle");
  }

  return vehicle;
}

module.exports = { assertVehicleAccess };
