const { parse } = require("csv-parse/sync");
const { prisma } = require("../../db/prisma");
const { BadRequestError } = require("../../utils/errors");
const { syncVehicleMaintenanceState } = require("../maintenance/maintenance.engine");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const IDENTIFIER_ALIASES = [
  "registrationnumber",
  "registration_number",
  "registration",
  "regnumber",
  "reg",
  "vehicle",
  "vehicleidentifier",
  "vehicle_identifier",
  "vehicleid",
  "vehicle_id",
  "id",
];

const ODOMETER_ALIASES = [
  "odometer",
  "currentodometer",
  "current_odometer",
  "reading",
  "odometerreading",
  "odometer_reading",
  "mileage",
];

function normalizeHeader(header) {
  return String(header || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function pickField(record, aliases) {
  for (const [key, val] of Object.entries(record)) {
    const norm = normalizeHeader(key);
    if (aliases.includes(norm)) {
      return val;
    }
  }
  return undefined;
}

function parseStrictInteger(raw) {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim().replace(/,/g, "");
  if (!/^-?\d+$/.test(trimmed)) {
    return null;
  }
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

async function importOdometerCsv(csvText, actor) {
  if (!csvText || !String(csvText).trim()) {
    throw new BadRequestError("CSV content is empty");
  }

  let records;
  try {
    records = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });
  } catch (err) {
    throw new BadRequestError(`Failed to parse CSV file: ${err.message}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new BadRequestError("CSV file contains no data rows");
  }

  const firstHeaders = Object.keys(records[0]).map(normalizeHeader);
  const hasIdentifierCol = firstHeaders.some((h) => IDENTIFIER_ALIASES.includes(h));
  const hasOdometerCol = firstHeaders.some((h) => ODOMETER_ALIASES.includes(h));

  if (!hasIdentifierCol || !hasOdometerCol) {
    throw new BadRequestError(
      "CSV must include a vehicle identifier column (e.g. registrationNumber or vehicleId) and an odometer reading column (e.g. odometer or reading)"
    );
  }

  const results = [];
  let succeeded = 0;
  let failed = 0;

  for (let i = 0; i < records.length; i += 1) {
    const rowNumber = i + 1;
    const rawRow = records[i];
    const rawIdentifier = pickField(rawRow, IDENTIFIER_ALIASES);
    const rawReading = pickField(rawRow, ODOMETER_ALIASES);

    const identifier = rawIdentifier !== undefined ? String(rawIdentifier).trim() : "";
    const parsedReading = parseStrictInteger(rawReading);

    if (!identifier) {
      failed += 1;
      results.push({
        row: rowNumber,
        identifier: "",
        submittedReading: rawReading ?? null,
        status: "REJECTED",
        reason: "Missing vehicle identifier",
      });
      continue;
    }

    if (parsedReading === null || parsedReading < 0) {
      failed += 1;
      results.push({
        row: rowNumber,
        identifier,
        submittedReading: rawReading ?? null,
        status: "REJECTED",
        reason: "Odometer reading must be a non-negative whole number",
      });
      continue;
    }

    try {
      const outcome = await prisma.$transaction(async (tx) => {
        const vehicle = UUID_REGEX.test(identifier)
          ? await tx.vehicle.findUnique({ where: { id: identifier } })
          : await tx.vehicle.findUnique({
              where: { registrationNumber: identifier.toUpperCase() },
            });

        if (!vehicle) {
          return {
            ok: false,
            reason: `Vehicle '${identifier}' not found`,
          };
        }

        if (vehicle.isArchived) {
          return {
            ok: false,
            reason: `Vehicle '${vehicle.registrationNumber}' is archived and cannot receive odometer updates`,
          };
        }

        if (parsedReading < vehicle.currentOdometer) {
          return {
            ok: false,
            reason: `Submitted reading (${parsedReading}) is lower than current recorded reading (${vehicle.currentOdometer})`,
          };
        }

        const previousOdometer = vehicle.currentOdometer;
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { currentOdometer: parsedReading },
        });

        const syncResult = await syncVehicleMaintenanceState(vehicle.id, actor.id, tx);

        return {
          ok: true,
          vehicleId: vehicle.id,
          registrationNumber: vehicle.registrationNumber,
          previousOdometer,
          newOdometer: parsedReading,
          autoFlaggedDue: Boolean(syncResult.createdServiceRecord),
        };
      });

      if (!outcome.ok) {
        failed += 1;
        results.push({
          row: rowNumber,
          identifier,
          submittedReading: parsedReading,
          status: "REJECTED",
          reason: outcome.reason,
        });
      } else {
        succeeded += 1;
        results.push({
          row: rowNumber,
          identifier: outcome.registrationNumber,
          vehicleId: outcome.vehicleId,
          submittedReading: parsedReading,
          status: "SUCCESS",
          previousOdometer: outcome.previousOdometer,
          newOdometer: outcome.newOdometer,
          autoFlaggedDue: outcome.autoFlaggedDue,
        });
      }
    } catch (err) {
      failed += 1;
      results.push({
        row: rowNumber,
        identifier,
        submittedReading: parsedReading,
        status: "REJECTED",
        reason: err.message || "Unexpected error processing row",
      });
    }
  }

  return {
    summary: {
      totalRows: records.length,
      succeeded,
      failed,
    },
    results,
  };
}

module.exports = {
  importOdometerCsv,
};
