const bcrypt = require("bcryptjs");
const { prisma, disconnectDatabase } = require("../src/db/prisma");

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function cleanupLegacyDemoRows() {
  const legacyRegs = [
    "FLT-101",
    "FLT-102",
    "FLT-103",
    "FLT-104",
    "FLT-105",
    "FLT-106",
    "FLT-099",
  ];
  const indianRegs = [
    "MH12 AB 4821",
    "UP32 CD 7390",
    "KA03 EF 2154",
    "DL08 GH 6042",
    "GJ01 JK 8819",
    "TN09 LM 3407",
    "WB02 RS 5520",
    "MH14 PQ 9012",
  ];
  const legacyEmails = [
    "manager@fleet.local",
    "samira.tech@fleet.local",
    "marcus.tech@fleet.local",
    "elena.tech@fleet.local",
  ];
  const indianEmails = [
    "rajesh.manager@fleetops.in",
    "priya.tech@fleetops.in",
    "arjun.tech@fleetops.in",
    "karthik.tech@fleetops.in",
    "ananya.tech@fleetops.in",
  ];

  // Clear previously seeded demo fleet rows and stale test vehicles cleanly
  const targetVehicles = await prisma.vehicle.findMany({
    where: {
      OR: [
        { registrationNumber: { in: [...legacyRegs, ...indianRegs] } },
        { registrationNumber: { startsWith: "S4-" } },
        { registrationNumber: { startsWith: "S5" } },
        { registrationNumber: { startsWith: "TEST-" } },
      ],
    },
    select: { id: true },
  });
  const targetUsers = await prisma.user.findMany({
    where: { email: { in: [...legacyEmails, ...indianEmails] } },
    select: { id: true },
  });

  const vehicleIds = targetVehicles.map((v) => v.id);
  const userIds = targetUsers.map((u) => u.id);

  if (vehicleIds.length === 0 && userIds.length === 0) {
    return;
  }

  await prisma.$executeRawUnsafe(
    `ALTER TABLE "ServiceTimelineEvent" DISABLE TRIGGER service_timeline_event_immutable`
  );

  try {
    if (vehicleIds.length > 0) {
      await prisma.overdueAlert.deleteMany({
        where: { vehicleId: { in: vehicleIds } },
      });
      await prisma.serviceTimelineEvent.deleteMany({
        where: { serviceRecord: { vehicleId: { in: vehicleIds } } },
      });
      await prisma.technicianAssignment.deleteMany({
        where: { serviceRecord: { vehicleId: { in: vehicleIds } } },
      });
      await prisma.serviceRecord.deleteMany({
        where: { vehicleId: { in: vehicleIds } },
      });
      await prisma.vehicle.deleteMany({
        where: { id: { in: vehicleIds } },
      });
    }

    if (userIds.length > 0) {
      await prisma.overdueAlert.updateMany({
        where: { dismissedById: { in: userIds } },
        data: { dismissedById: null },
      });
      await prisma.serviceTimelineEvent.deleteMany({
        where: {
          OR: [{ actorId: { in: userIds } }, { targetTechnicianId: { in: userIds } }],
        },
      });
      await prisma.technicianAssignment.deleteMany({
        where: { technicianId: { in: userIds } },
      });
      await prisma.user.deleteMany({
        where: {
          email: { in: legacyEmails },
        },
      });
    }
  } finally {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "ServiceTimelineEvent" ENABLE TRIGGER service_timeline_event_immutable`
    );
  }
}

async function main() {
  await cleanupLegacyDemoRows();

  const managerHash = await bcrypt.hash("Manager123!", 10);
  const techHash = await bcrypt.hash("Tech123!", 10);

  const manager = await prisma.user.upsert({
    where: { email: "rajesh.manager@fleetops.in" },
    update: {
      name: "Rajesh Sharma",
      role: "FLEET_MANAGER",
      employeeId: "EMP-1001",
      phone: "+91 98110 42108",
      specialty: "Regional Fleet Operations Head",
      experienceYears: 11,
      availability: "Active",
      location: "Mumbai West Hub",
    },
    create: {
      name: "Rajesh Sharma",
      email: "rajesh.manager@fleetops.in",
      passwordHash: managerHash,
      role: "FLEET_MANAGER",
      employeeId: "EMP-1001",
      phone: "+91 98110 42108",
      specialty: "Regional Fleet Operations Head",
      experienceYears: 11,
      availability: "Active",
      location: "Mumbai West Hub",
    },
  });

  const tech1 = await prisma.user.upsert({
    where: { email: "priya.tech@fleetops.in" },
    update: {
      name: "Priya Nair",
      role: "TECHNICIAN",
      employeeId: "TECH-201",
      phone: "+91 98451 63209",
      specialty: "Diesel Drivetrain & BS6 Diagnostics",
      experienceYears: 7,
      availability: "In Bay 2",
      location: "Pune Chakan Hub",
    },
    create: {
      name: "Priya Nair",
      email: "priya.tech@fleetops.in",
      passwordHash: techHash,
      role: "TECHNICIAN",
      employeeId: "TECH-201",
      phone: "+91 98451 63209",
      specialty: "Diesel Drivetrain & BS6 Diagnostics",
      experienceYears: 7,
      availability: "In Bay 2",
      location: "Pune Chakan Hub",
    },
  });

  const tech2 = await prisma.user.upsert({
    where: { email: "arjun.tech@fleetops.in" },
    update: {
      name: "Arjun Deshmukh",
      role: "TECHNICIAN",
      employeeId: "TECH-202",
      phone: "+91 98204 71590",
      specialty: "Heavy Commercial & Air Brakes",
      experienceYears: 9,
      availability: "In Bay 1",
      location: "Mumbai West Hub",
    },
    create: {
      name: "Arjun Deshmukh",
      email: "arjun.tech@fleetops.in",
      passwordHash: techHash,
      role: "TECHNICIAN",
      employeeId: "TECH-202",
      phone: "+91 98204 71590",
      specialty: "Heavy Commercial & Air Brakes",
      experienceYears: 9,
      availability: "In Bay 1",
      location: "Mumbai West Hub",
    },
  });

  const tech3 = await prisma.user.upsert({
    where: { email: "karthik.tech@fleetops.in" },
    update: {
      name: "Karthik Subramanian",
      role: "TECHNICIAN",
      employeeId: "TECH-203",
      phone: "+91 98409 55812",
      specialty: "EV Thermal, Suspension & Alignment",
      experienceYears: 5,
      availability: "Available",
      location: "Bengaluru Peenya Hub",
    },
    create: {
      name: "Karthik Subramanian",
      email: "karthik.tech@fleetops.in",
      passwordHash: techHash,
      role: "TECHNICIAN",
      employeeId: "TECH-203",
      phone: "+91 98409 55812",
      specialty: "EV Thermal, Suspension & Alignment",
      experienceYears: 5,
      availability: "Available",
      location: "Bengaluru Peenya Hub",
    },
  });

  const tech4 = await prisma.user.upsert({
    where: { email: "ananya.tech@fleetops.in" },
    update: {
      name: "Ananya Verma",
      role: "TECHNICIAN",
      employeeId: "TECH-204",
      phone: "+91 98182 34901",
      specialty: "Preventive Service & Electronics",
      experienceYears: 6,
      availability: "On Shift",
      location: "Lucknow Transport Nagar",
    },
    create: {
      name: "Ananya Verma",
      email: "ananya.tech@fleetops.in",
      passwordHash: techHash,
      role: "TECHNICIAN",
      employeeId: "TECH-204",
      phone: "+91 98182 34901",
      specialty: "Preventive Service & Electronics",
      experienceYears: 6,
      availability: "On Shift",
      location: "Lucknow Transport Nagar",
    },
  });

  const vehiclesData = [
    {
      registrationNumber: "MH12 AB 4821",
      make: "Tata",
      model: "Ace Gold CX",
      year: 2023,
      vehicleType: "Mini Cargo Truck",
      ownerName: "Sahyadri Express Freight Pvt. Ltd.",
      hubLocation: "Pune, MH",
      currentOdometer: 48200,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(110),
      lastServiceOdometer: 38000,
      isArchived: false,
    },
    {
      registrationNumber: "UP32 CD 7390",
      make: "Mahindra",
      model: "Bolero Pik-Up",
      year: 2022,
      vehicleType: "Utility Pickup",
      ownerName: "Awadh Cold Chain Carriers",
      hubLocation: "Lucknow, UP",
      currentOdometer: 31450,
      dateIntervalDays: 120,
      mileageInterval: 12000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(35),
      lastServiceOdometer: 19300,
      isArchived: false,
    },
    {
      registrationNumber: "KA03 EF 2154",
      make: "Maruti Suzuki",
      model: "Eeco Cargo",
      year: 2023,
      vehicleType: "Urban Cargo Van",
      ownerName: "Deccan Last-Mile Logistics",
      hubLocation: "Bengaluru, KA",
      currentOdometer: 86500,
      dateIntervalDays: 90,
      mileageInterval: 8000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(95),
      lastServiceOdometer: 78500,
      isArchived: false,
    },
    {
      registrationNumber: "DL08 GH 6042",
      make: "Hyundai",
      model: "Staria Fleet Van",
      year: 2022,
      vehicleType: "Commercial Van",
      ownerName: "Indraprastha Metro Parcel",
      hubLocation: "New Delhi, DL",
      currentOdometer: 64100,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(100),
      lastServiceOdometer: 54000,
      isArchived: false,
    },
    {
      registrationNumber: "GJ01 JK 8819",
      make: "Toyota",
      model: "Hilux Fleet 4x4",
      year: 2023,
      vehicleType: "Crew Utility Truck",
      ownerName: "Sabarmati Industrial Movers",
      hubLocation: "Ahmedabad, GJ",
      currentOdometer: 112300,
      dateIntervalDays: 180,
      mileageInterval: 15000,
      gracePeriodDays: 10,
      lastServiceDate: daysAgo(10),
      lastServiceOdometer: 112000,
      isArchived: false,
    },
    {
      registrationNumber: "TN09 LM 3407",
      make: "Kia",
      model: "Carens Fleet MPV",
      year: 2023,
      vehicleType: "Crew Support MPV",
      ownerName: "Coromandel Rapid Transit",
      hubLocation: "Chennai, TN",
      currentOdometer: 57400,
      dateIntervalDays: 60,
      mileageInterval: 5000,
      gracePeriodDays: 5,
      lastServiceDate: daysAgo(72),
      lastServiceOdometer: 52000,
      isArchived: false,
    },
    {
      registrationNumber: "WB02 RS 5520",
      make: "Mahindra",
      model: "Supro Profit Truck",
      year: 2024,
      vehicleType: "Last-Mile Delivery Van",
      ownerName: "Hooghly Dispatch Network",
      hubLocation: "Kolkata, WB",
      currentOdometer: 22400,
      dateIntervalDays: 120,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(4),
      lastServiceOdometer: 22100,
      isArchived: false,
    },
    {
      registrationNumber: "MH14 PQ 9012",
      make: "Tata",
      model: "Ultra T.7",
      year: 2019,
      vehicleType: "Medium Box Truck",
      ownerName: "Sahyadri Express Freight Pvt. Ltd.",
      hubLocation: "Pimpri-Chinchwad, MH",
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
    vehicles[v.registrationNumber] = await prisma.vehicle.create({ data: v });
  }

  // 1. MH12 AB 4821 — Historical completed cycle + Current DUE & OVERDUE alert (Cycle 2)
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["MH12 AB 4821"].id,
      description: "90-day preventive engine oil, clutch play adjustment & wheel balancing",
      status: "COMPLETED",
      dueSince: daysAgo(120),
      scheduledDate: daysAgo(112),
      serviceDate: daysAgo(110),
      completedAt: daysAgo(110),
      completedOdometer: 38000,
      assignments: {
        create: [{ technicianId: tech1.id }, { technicianId: tech3.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(120),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech1.id,
            createdAt: daysAgo(115),
          },
          {
            actorId: tech1.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Completed 38,000 km scheduled service at Pune Chakan Hub.",
            metadata: { completedOdometer: 38000 },
            createdAt: daysAgo(110),
          },
        ],
      },
    },
  });

  const mh12Due = await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["MH12 AB 4821"].id,
      description: "90-day / 10,000 km BS6 injector clean & rear brake liner inspection",
      status: "DUE",
      dueSince: daysAgo(12),
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            note: "Vehicle exceeded both 90-day calendar limit and 10,000 km threshold.",
            createdAt: daysAgo(12),
          },
        ],
      },
    },
  });

  await prisma.overdueAlert.create({
    data: {
      vehicleId: vehicles["MH12 AB 4821"].id,
      serviceRecordId: mh12Due.id,
      cycleNumber: 2,
      isDismissed: false,
      createdAt: daysAgo(5),
    },
  });

  // 2. UP32 CD 7390 — Historical completion (5 weeks ago) + Current DUE (within grace, unassigned to Priya)
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["UP32 CD 7390"].id,
      description: "Scheduled 19,300 km synthetic oil, leaf-spring shackle & diesel filter service",
      status: "COMPLETED",
      dueSince: daysAgo(45),
      scheduledDate: daysAgo(37),
      serviceDate: daysAgo(35),
      completedAt: daysAgo(35),
      completedOdometer: 19300,
      assignments: {
        create: [{ technicianId: tech4.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(45),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech4.id,
            createdAt: daysAgo(38),
          },
          {
            actorId: tech4.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Completed at 19,300 km in Lucknow Transport Nagar bay.",
            metadata: { completedOdometer: 19300 },
            createdAt: daysAgo(35),
          },
        ],
      },
    },
  });

  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["UP32 CD 7390"].id,
      description: "12,000 km interval engine oil, AC condenser wash & suspension torque check",
      status: "DUE",
      dueSince: daysAgo(2),
      assignments: {
        create: [{ technicianId: tech4.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            note: "Mileage interval (12,000 km) reached since last service.",
            createdAt: daysAgo(2),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech4.id,
            note: "Pre-assigned to Ananya Verma at Lucknow hub.",
            createdAt: daysAgo(1),
          },
        ],
      },
    },
  });

  // 3. KA03 EF 2154 — Recent COMPLETED record (2 weeks ago) + Current BOOKED (Priya + Ananya)
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["KA03 EF 2154"].id,
      description: "CNG/petrol throttle body clean, spark plugs & brake fluid bleed",
      status: "COMPLETED",
      dueSince: daysAgo(24),
      scheduledDate: daysAgo(18),
      serviceDate: daysAgo(16),
      completedAt: daysAgo(16),
      completedOdometer: 83200,
      assignments: {
        create: [{ technicianId: tech3.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(24),
          },
          {
            actorId: tech3.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Completed throttle and brake bleed at Bengaluru Peenya Hub.",
            metadata: { completedOdometer: 83200 },
            createdAt: daysAgo(16),
          },
        ],
      },
    },
  });

  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["KA03 EF 2154"].id,
      description: "8,000 km cooling hose inspection, differential oil & chassis lubrication",
      status: "BOOKED",
      dueSince: daysAgo(5),
      scheduledDate: daysFromNow(3),
      assignments: {
        create: [{ technicianId: tech1.id }, { technicianId: tech4.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            note: "Vehicle reached 8,000 km preventive threshold.",
            createdAt: daysAgo(5),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech1.id,
            note: "Assigned Priya Nair for BS6 drivetrain inspection.",
            createdAt: daysAgo(4),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech4.id,
            createdAt: daysAgo(4),
          },
          {
            actorId: manager.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "DUE",
            newStatus: "BOOKED",
            note: "Scheduled bay appointment at Bengaluru hub.",
            createdAt: daysAgo(4),
          },
        ],
      },
    },
  });

  // 4. DL08 GH 6042 — Current IN_SERVICE (Priya + Arjun)
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["DL08 GH 6042"].id,
      description: "Automatic transmission fluid service, front rotor replacement & alignment",
      status: "IN_SERVICE",
      dueSince: daysAgo(8),
      scheduledDate: daysAgo(1),
      assignments: {
        create: [{ technicianId: tech1.id }, { technicianId: tech2.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(8),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech1.id,
            createdAt: daysAgo(6),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech2.id,
            createdAt: daysAgo(6),
          },
          {
            actorId: manager.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "DUE",
            newStatus: "BOOKED",
            createdAt: daysAgo(6),
          },
          {
            actorId: tech1.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "BOOKED",
            newStatus: "IN_SERVICE",
            note: "Hyundai Staria pulled into Bay 2; front disc rotor machining started.",
            createdAt: daysAgo(1),
          },
          {
            actorId: tech2.id,
            eventType: "NOTE_ADDED",
            note: "ATF fluid drained; inspecting magnetic pan residue and pad wear.",
            createdAt: daysAgo(0.5),
          },
        ],
      },
    },
  });

  // 5. GJ01 JK 8819 — COMPLETED (10 days ago, Arjun + Karthik)
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["GJ01 JK 8819"].id,
      description: "15,000 km 4x4 transfer case check, air brake check & coolant flush",
      status: "COMPLETED",
      dueSince: daysAgo(20),
      scheduledDate: daysAgo(12),
      serviceDate: daysAgo(10),
      completedAt: daysAgo(10),
      completedOdometer: 112000,
      assignments: {
        create: [{ technicianId: tech2.id }, { technicianId: tech3.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(20),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech2.id,
            createdAt: daysAgo(14),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech3.id,
            createdAt: daysAgo(14),
          },
          {
            actorId: manager.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "DUE",
            newStatus: "BOOKED",
            createdAt: daysAgo(14),
          },
          {
            actorId: tech2.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "BOOKED",
            newStatus: "IN_SERVICE",
            createdAt: daysAgo(11),
          },
          {
            actorId: tech2.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Completed 4x4 transfer case and coolant flush at 112,000 km.",
            metadata: { completedOdometer: 112000 },
            createdAt: daysAgo(10),
          },
        ],
      },
    },
  });

  // 6. TN09 LM 3407 — Cycle 1 dismissed alert + COMPLETED (3 weeks ago) + Cycle 2 active OVERDUE alert
  const tn09Cycle1 = await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["TN09 LM 3407"].id,
      description: "60-day / 5,000 km AC compressor, coolant & oil service (Cycle 1)",
      status: "COMPLETED",
      dueSince: daysAgo(35),
      scheduledDate: daysAgo(25),
      serviceDate: daysAgo(23),
      completedAt: daysAgo(23),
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
            createdAt: daysAgo(35),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech3.id,
            createdAt: daysAgo(26),
          },
          {
            actorId: manager.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "DUE",
            newStatus: "BOOKED",
            createdAt: daysAgo(26),
          },
          {
            actorId: tech3.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "BOOKED",
            newStatus: "COMPLETED",
            note: "Completed Cycle 1 service at 52,000 km.",
            metadata: { completedOdometer: 52000 },
            createdAt: daysAgo(23),
          },
        ],
      },
    },
  });

  await prisma.overdueAlert.create({
    data: {
      vehicleId: vehicles["TN09 LM 3407"].id,
      serviceRecordId: tn09Cycle1.id,
      cycleNumber: 1,
      isDismissed: true,
      dismissedAt: daysAgo(27),
      dismissedById: manager.id,
      createdAt: daysAgo(29),
    },
  });

  const tn09Cycle2 = await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["TN09 LM 3407"].id,
      description: "60-day / 5,000 km serpentine belt, oil & rear disc pad check (Cycle 2)",
      status: "DUE",
      dueSince: daysAgo(11),
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            note: "Cycle 2 due: 60-day and 5,000 km interval reached after 52,000 km service.",
            createdAt: daysAgo(11),
          },
        ],
      },
    },
  });

  await prisma.overdueAlert.create({
    data: {
      vehicleId: vehicles["TN09 LM 3407"].id,
      serviceRecordId: tn09Cycle2.id,
      cycleNumber: 2,
      isDismissed: false,
      createdAt: daysAgo(6),
    },
  });

  // 7. WB02 RS 5520 — This week COMPLETED (Ananya + Arjun) + Compliant status
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["WB02 RS 5520"].id,
      description: "10,000 km monsoon wiper assembly, oil filter & battery load test",
      status: "COMPLETED",
      dueSince: daysAgo(9),
      scheduledDate: daysAgo(5),
      serviceDate: daysAgo(1),
      completedAt: daysAgo(1),
      completedOdometer: 22100,
      assignments: {
        create: [{ technicianId: tech4.id }, { technicianId: tech2.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(9),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech4.id,
            createdAt: daysAgo(6),
          },
          {
            actorId: tech4.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Completed monsoon readiness service at 22,100 km in Kolkata.",
            metadata: { completedOdometer: 22100 },
            createdAt: daysAgo(1),
          },
        ],
      },
    },
  });

  // 8. MH14 PQ 9012 — Archived Tata Ultra T.7 with preserved COMPLETED history
  await prisma.serviceRecord.create({
    data: {
      vehicleId: vehicles["MH14 PQ 9012"].id,
      description: "Pre-decommission safety & RTO fitness inspection",
      status: "COMPLETED",
      dueSince: daysAgo(130),
      scheduledDate: daysAgo(122),
      serviceDate: daysAgo(120),
      completedAt: daysAgo(120),
      completedOdometer: 145000,
      assignments: {
        create: [{ technicianId: tech1.id }],
      },
      timelineEvents: {
        create: [
          {
            actorId: manager.id,
            eventType: "RECORD_CREATED",
            newStatus: "DUE",
            createdAt: daysAgo(130),
          },
          {
            actorId: manager.id,
            eventType: "TECHNICIAN_ASSIGNED",
            targetTechnicianId: tech1.id,
            createdAt: daysAgo(125),
          },
          {
            actorId: tech1.id,
            eventType: "STATUS_CHANGED",
            previousStatus: "IN_SERVICE",
            newStatus: "COMPLETED",
            note: "Final fitness inspection completed prior to vehicle retirement.",
            metadata: { completedOdometer: 145000 },
            createdAt: daysAgo(120),
          },
        ],
      },
    },
  });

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
  console.log("Indian Fleet Seed completed:", counts);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
