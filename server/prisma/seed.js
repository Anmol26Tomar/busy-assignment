const bcrypt = require("bcryptjs");
const { prisma, disconnectDatabase } = require("../src/db/prisma");

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function seedTimelineIfEmpty(manager, tech1, tech2) {
  const existingTimelineCount = await prisma.serviceTimelineEvent.count();
  if (existingTimelineCount > 0) {
    return;
  }

  const records = await prisma.serviceRecord.findMany({
    include: { vehicle: true },
  });
  const byReg = Object.fromEntries(records.map((r) => [r.vehicle.registrationNumber, r]));

  const events = [];

  if (byReg["FLT-101"]) {
    events.push({
      serviceRecordId: byReg["FLT-101"].id,
      actorId: manager.id,
      eventType: "RECORD_CREATED",
      newStatus: "DUE",
      note: "Vehicle exceeded 90-day and 10,000-mile maintenance threshold.",
      createdAt: daysAgo(12),
    });
  }

  if (byReg["FLT-102"]) {
    events.push({
      serviceRecordId: byReg["FLT-102"].id,
      actorId: manager.id,
      eventType: "RECORD_CREATED",
      newStatus: "DUE",
      note: "Mileage interval (12,000 mi) reached since last service.",
      createdAt: daysAgo(2),
    });
  }

  if (byReg["FLT-103"]) {
    const id = byReg["FLT-103"].id;
    events.push(
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        note: "Vehicle reached 8,000-mile interval.",
        createdAt: daysAgo(5),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "TECHNICIAN_ASSIGNED",
        targetTechnicianId: tech1.id,
        note: "Assigned Samira Patel for DPF cleaning and chassis lube.",
        createdAt: daysAgo(4),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "DUE",
        newStatus: "BOOKED",
        note: "Scheduled bay appointment.",
        createdAt: daysAgo(4),
      }
    );
  }

  if (byReg["FLT-104"]) {
    const id = byReg["FLT-104"].id;
    events.push(
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        createdAt: daysAgo(8),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "TECHNICIAN_ASSIGNED",
        targetTechnicianId: tech1.id,
        createdAt: daysAgo(6),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "TECHNICIAN_ASSIGNED",
        targetTechnicianId: tech2.id,
        createdAt: daysAgo(6),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "DUE",
        newStatus: "BOOKED",
        createdAt: daysAgo(6),
      },
      {
        serviceRecordId: id,
        actorId: tech1.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "BOOKED",
        newStatus: "IN_SERVICE",
        note: "Van pulled into bay 2; awaiting front rotor hardware.",
        createdAt: daysAgo(1),
      },
      {
        serviceRecordId: id,
        actorId: tech2.id,
        eventType: "NOTE_ADDED",
        note: "Transmission fluid drained; inspecting pan magnet.",
        createdAt: daysAgo(0.5),
      }
    );
  }

  if (byReg["FLT-105"]) {
    const id = byReg["FLT-105"].id;
    events.push(
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        createdAt: daysAgo(20),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "TECHNICIAN_ASSIGNED",
        targetTechnicianId: tech2.id,
        createdAt: daysAgo(18),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "DUE",
        newStatus: "BOOKED",
        createdAt: daysAgo(18),
      },
      {
        serviceRecordId: id,
        actorId: tech2.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "BOOKED",
        newStatus: "IN_SERVICE",
        createdAt: daysAgo(15),
      },
      {
        serviceRecordId: id,
        actorId: tech2.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "IN_SERVICE",
        newStatus: "COMPLETED",
        note: "Completed air brake inspection and coolant flush at 112,000 mi.",
        metadata: { completedOdometer: 112000 },
        createdAt: daysAgo(14),
      }
    );
  }

  if (byReg["FLT-099"]) {
    const id = byReg["FLT-099"].id;
    events.push(
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        createdAt: daysAgo(130),
      },
      {
        serviceRecordId: id,
        actorId: manager.id,
        eventType: "TECHNICIAN_ASSIGNED",
        targetTechnicianId: tech1.id,
        createdAt: daysAgo(125),
      },
      {
        serviceRecordId: id,
        actorId: tech1.id,
        eventType: "STATUS_CHANGED",
        previousStatus: "BOOKED",
        newStatus: "COMPLETED",
        note: "Final safety inspection completed prior to vehicle retirement.",
        metadata: { completedOdometer: 145000 },
        createdAt: daysAgo(120),
      }
    );
  }

  if (events.length > 0) {
    await prisma.serviceTimelineEvent.createMany({ data: events });
  }
}

async function seedMultiCycleAndWeeklyHistory(manager, tech1, tech2, tech3, vehicles) {
  const flt106Count = await prisma.serviceRecord.count({
    where: { vehicleId: vehicles["FLT-106"].id },
  });

  if (flt106Count === 0) {
    // Cycle 1 for FLT-106: became overdue, alert dismissed by manager, then completed
    const cycle1 = await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-106"].id,
        description: "60-day / 5,000 mi cooling system check and oil service (Cycle 1)",
        status: "COMPLETED",
        dueSince: daysAgo(85),
        scheduledDate: daysAgo(74),
        serviceDate: daysAgo(72),
        completedAt: daysAgo(72),
        completedOdometer: 52000,
        assignments: {
          create: [{ technicianId: tech3.id }],
        },
        timelineEvents: {
          create: [
            {
              actorId: manager.id,
              eventType: "RECORD_CREATED",
              newStatus: "DUE",
              createdAt: daysAgo(85),
            },
            {
              actorId: manager.id,
              eventType: "TECHNICIAN_ASSIGNED",
              targetTechnicianId: tech3.id,
              createdAt: daysAgo(75),
            },
            {
              actorId: manager.id,
              eventType: "STATUS_CHANGED",
              previousStatus: "DUE",
              newStatus: "BOOKED",
              createdAt: daysAgo(75),
            },
            {
              actorId: tech3.id,
              eventType: "STATUS_CHANGED",
              previousStatus: "BOOKED",
              newStatus: "COMPLETED",
              note: "Completed Cycle 1 service at 52,000 mi.",
              metadata: { completedOdometer: 52000 },
              createdAt: daysAgo(72),
            },
          ],
        },
      },
    });

    await prisma.overdueAlert.create({
      data: {
        vehicleId: vehicles["FLT-106"].id,
        serviceRecordId: cycle1.id,
        cycleNumber: 1,
        isDismissed: true,
        dismissedAt: daysAgo(77),
        dismissedById: manager.id,
        createdAt: daysAgo(80),
      },
    });

    // Cycle 2 for FLT-106: vehicle reached next 60-day / 5,000-mi interval and went overdue again
    const cycle2 = await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-106"].id,
        description: "60-day / 5,000 mi serpentine belt, oil, and brake pad check (Cycle 2)",
        status: "DUE",
        dueSince: daysAgo(11),
        timelineEvents: {
          create: [
            {
              actorId: manager.id,
              eventType: "RECORD_CREATED",
              newStatus: "DUE",
              note: "Cycle 2 due: 60-day and 5,000-mile interval reached after 52,000 mi service.",
              createdAt: daysAgo(11),
            },
          ],
        },
      },
    });

    await prisma.overdueAlert.create({
      data: {
        vehicleId: vehicles["FLT-106"].id,
        serviceRecordId: cycle2.id,
        cycleNumber: 2,
        isDismissed: false,
        createdAt: daysAgo(6),
      },
    });
  }

  // Ensure rich multi-week COMPLETED history for dashboard weekly trends
  const completedCount = await prisma.serviceRecord.count({
    where: { status: "COMPLETED" },
  });
  if (completedCount < 5) {
    const historicalCompletions = [
      {
        vehicleId: vehicles["FLT-101"].id,
        description: "90-day seasonal tire rotation and alignment",
        dueSince: daysAgo(125),
        scheduledDate: daysAgo(112),
        serviceDate: daysAgo(110),
        completedAt: daysAgo(110),
        completedOdometer: 38000,
        technicianIds: [tech1.id, tech3.id],
      },
      {
        vehicleId: vehicles["FLT-102"].id,
        description: "Scheduled 20,000 mi synthetic oil & cabin filter service",
        dueSince: daysAgo(45),
        scheduledDate: daysAgo(37),
        serviceDate: daysAgo(35),
        completedAt: daysAgo(35),
        completedOdometer: 19300,
        technicianIds: [tech2.id],
      },
      {
        vehicleId: vehicles["FLT-103"].id,
        description: "Recent week brake fluid flush & battery load test",
        dueSince: daysAgo(10),
        scheduledDate: daysAgo(3),
        serviceDate: daysAgo(2),
        completedAt: daysAgo(2),
        completedOdometer: 85900,
        technicianIds: [tech3.id],
      },
    ];

    for (const item of historicalCompletions) {
      await prisma.serviceRecord.create({
        data: {
          vehicleId: item.vehicleId,
          description: item.description,
          status: "COMPLETED",
          dueSince: item.dueSince,
          scheduledDate: item.scheduledDate,
          serviceDate: item.serviceDate,
          completedAt: item.completedAt,
          completedOdometer: item.completedOdometer,
          assignments: {
            create: item.technicianIds.map((technicianId) => ({ technicianId })),
          },
          timelineEvents: {
            create: [
              {
                actorId: manager.id,
                eventType: "RECORD_CREATED",
                newStatus: "DUE",
                createdAt: item.dueSince,
              },
              ...item.technicianIds.map((technicianId) => ({
                actorId: manager.id,
                eventType: "TECHNICIAN_ASSIGNED",
                targetTechnicianId: technicianId,
                createdAt: item.scheduledDate,
              })),
              {
                actorId: item.technicianIds[0],
                eventType: "STATUS_CHANGED",
                previousStatus: "IN_SERVICE",
                newStatus: "COMPLETED",
                note: `Completed at ${item.completedOdometer.toLocaleString()} mi.`,
                metadata: { completedOdometer: item.completedOdometer },
                createdAt: item.completedAt,
              },
            ],
          },
        },
      });
    }
  }

  // Ensure FLT-101's overdue DUE record has an active OverdueAlert
  const flt101Due = await prisma.serviceRecord.findFirst({
    where: {
      vehicleId: vehicles["FLT-101"].id,
      status: "DUE",
    },
  });
  if (flt101Due) {
    await prisma.overdueAlert.upsert({
      where: { serviceRecordId: flt101Due.id },
      update: {},
      create: {
        vehicleId: vehicles["FLT-101"].id,
        serviceRecordId: flt101Due.id,
        cycleNumber: 2,
        isDismissed: false,
        createdAt: daysAgo(5),
      },
    });
  }
}

async function main() {
  const managerHash = await bcrypt.hash("Manager123!", 10);
  const techHash = await bcrypt.hash("Tech123!", 10);

  const manager = await prisma.user.upsert({
    where: { email: "manager@fleet.local" },
    update: { name: "Alex Rivera", role: "FLEET_MANAGER" },
    create: {
      name: "Alex Rivera",
      email: "manager@fleet.local",
      passwordHash: managerHash,
      role: "FLEET_MANAGER",
    },
  });

  const tech1 = await prisma.user.upsert({
    where: { email: "samira.tech@fleet.local" },
    update: { name: "Samira Patel", role: "TECHNICIAN" },
    create: {
      name: "Samira Patel",
      email: "samira.tech@fleet.local",
      passwordHash: techHash,
      role: "TECHNICIAN",
    },
  });

  const tech2 = await prisma.user.upsert({
    where: { email: "marcus.tech@fleet.local" },
    update: { name: "Marcus Chen", role: "TECHNICIAN" },
    create: {
      name: "Marcus Chen",
      email: "marcus.tech@fleet.local",
      passwordHash: techHash,
      role: "TECHNICIAN",
    },
  });

  const tech3 = await prisma.user.upsert({
    where: { email: "elena.tech@fleet.local" },
    update: { name: "Elena Vance", role: "TECHNICIAN" },
    create: {
      name: "Elena Vance",
      email: "elena.tech@fleet.local",
      passwordHash: techHash,
      role: "TECHNICIAN",
    },
  });

  const vehiclesData = [
    {
      registrationNumber: "FLT-101",
      make: "Ford",
      model: "Transit 250",
      year: 2022,
      currentOdometer: 48200,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(110),
      lastServiceOdometer: 38000,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-102",
      make: "Mercedes-Benz",
      model: "Sprinter 2500",
      year: 2023,
      currentOdometer: 31450,
      dateIntervalDays: 120,
      mileageInterval: 12000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(35),
      lastServiceOdometer: 19300,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-103",
      make: "Isuzu",
      model: "NPR-HD",
      year: 2021,
      currentOdometer: 86500,
      dateIntervalDays: 90,
      mileageInterval: 8000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(95),
      lastServiceOdometer: 78500,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-104",
      make: "Ram",
      model: "ProMaster 3500",
      year: 2022,
      currentOdometer: 64100,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(100),
      lastServiceOdometer: 54000,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-105",
      make: "Freightliner",
      model: "M2 106",
      year: 2020,
      currentOdometer: 112300,
      dateIntervalDays: 180,
      mileageInterval: 15000,
      gracePeriodDays: 10,
      lastServiceDate: daysAgo(14),
      lastServiceOdometer: 112000,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-106",
      make: "Chevrolet",
      model: "Express 3500",
      year: 2021,
      currentOdometer: 57400,
      dateIntervalDays: 60,
      mileageInterval: 5000,
      gracePeriodDays: 5,
      lastServiceDate: daysAgo(72),
      lastServiceOdometer: 52000,
      isArchived: false,
    },
    {
      registrationNumber: "FLT-099",
      make: "Ford",
      model: "E-350 Cutaway",
      year: 2018,
      currentOdometer: 145800,
      dateIntervalDays: 90,
      mileageInterval: 8000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(120),
      lastServiceOdometer: 145000,
      isArchived: true,
      archivedAt: daysAgo(30),
    },
  ];

  const vehicles = {};
  for (const v of vehiclesData) {
    vehicles[v.registrationNumber] = await prisma.vehicle.upsert({
      where: { registrationNumber: v.registrationNumber },
      update: v,
      create: v,
    });
  }

  const existingRecords = await prisma.serviceRecord.count();
  if (existingRecords === 0) {
    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-101"].id,
        description: "90-day / 10,000 mi full preventative maintenance & brake inspection",
        status: "DUE",
        dueSince: daysAgo(12),
      },
    });

    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-102"].id,
        description: "Mileage interval oil change, fluid top-up, and tire rotation",
        status: "DUE",
        dueSince: daysAgo(2),
      },
    });

    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-103"].id,
        description: "Diesel particulate filter cleaning and 8,000 mi chassis lube",
        status: "BOOKED",
        dueSince: daysAgo(5),
        scheduledDate: daysFromNow(3),
        assignments: {
          create: [{ technicianId: tech1.id }],
        },
      },
    });

    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-104"].id,
        description: "Transmission service, front rotor replacement, and wheel alignment",
        status: "IN_SERVICE",
        dueSince: daysAgo(8),
        scheduledDate: daysAgo(1),
        assignments: {
          create: [{ technicianId: tech1.id }, { technicianId: tech2.id }],
        },
      },
    });

    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-105"].id,
        description: "15,000 mi air brake inspection, coolant flush, and filter replacement",
        status: "COMPLETED",
        dueSince: daysAgo(20),
        scheduledDate: daysAgo(15),
        serviceDate: daysAgo(14),
        completedAt: daysAgo(14),
        completedOdometer: 112000,
        assignments: {
          create: [{ technicianId: tech2.id }],
        },
      },
    });

    await prisma.serviceRecord.create({
      data: {
        vehicleId: vehicles["FLT-099"].id,
        description: "Pre-retirement safety inspection and oil service",
        status: "COMPLETED",
        dueSince: daysAgo(130),
        scheduledDate: daysAgo(122),
        serviceDate: daysAgo(120),
        completedAt: daysAgo(120),
        completedOdometer: 145000,
        assignments: {
          create: [{ technicianId: tech1.id }],
        },
      },
    });
  } else {
    await prisma.$executeRaw`
      UPDATE "ServiceRecord"
      SET "serviceDate" = "completedAt"
      WHERE status = 'COMPLETED' AND "serviceDate" IS NULL AND "completedAt" IS NOT NULL
    `;
  }

  await seedTimelineIfEmpty(manager, tech1, tech2);
  await seedMultiCycleAndWeeklyHistory(manager, tech1, tech2, tech3, vehicles);

  const counts = {
    users: await prisma.user.count(),
    vehicles: await prisma.vehicle.count(),
    serviceRecords: await prisma.serviceRecord.count(),
    technicianAssignments: await prisma.technicianAssignment.count(),
    serviceTimelineEvents: await prisma.serviceTimelineEvent.count(),
    overdueAlerts: await prisma.overdueAlert.count(),
    activeOverdueAlerts: await prisma.overdueAlert.count({ where: { isDismissed: false } }),
    dismissedOverdueAlerts: await prisma.overdueAlert.count({ where: { isDismissed: true } }),
  };
  console.log("Seed completed:", counts);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
