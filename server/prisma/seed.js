const bcrypt = require("bcryptjs");
const { prisma, disconnectDatabase, withDatabaseRetry } = require("../src/db/prisma");

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function truncateAllTables() {
  await withDatabaseRetry(() =>
    prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "WarrantyRecall",
        "VehicleInspection",
        "ServicePartUsage",
        "InventoryPart",
        "FuelLog",
        "TripLog",
        "OverdueAlert",
        "ServiceTimelineEvent",
        "TechnicianAssignment",
        "ServiceRecord",
        "Vehicle",
        "RevokedToken",
        "User"
      RESTART IDENTITY CASCADE
    `)
  );
}

async function seed() {
  const managerPasswordHash = await bcrypt.hash("Manager123!", 10);
  const techPasswordHash = await bcrypt.hash("Tech123!", 10);

  await truncateAllTables();

  // 1 Fleet Manager (only one manager in the entire roster)
  const manager = await prisma.user.create({
    data: {
      name: "Rajesh Sharma",
      email: "rajesh.manager@fleetops.in",
      passwordHash: managerPasswordHash,
      role: "FLEET_MANAGER",
      status: "APPROVED",
      approvedAt: daysAgo(180),
      employeeId: "EMP-1001",
      phone: "+91 98201 44510",
      specialty: "Fleet Operations & Compliance",
      experienceYears: 12,
      availability: "On Duty",
      location: "Mumbai Western Hub",
    },
  });

  // 4 Verified Technicians + 1 Pending Technician Signup (awaits Manager verification)
  const techData = [
    {
      name: "Priya Nair",
      email: "priya.tech@fleetops.in",
      status: "APPROVED",
      approvedAt: daysAgo(150),
      employeeId: "EMP-2014",
      phone: "+91 98450 31892",
      specialty: "EV Powertrain & Diagnostics",
      experienceYears: 6,
      availability: "On Duty",
      location: "Bengaluru Electronic City",
    },
    {
      name: "Arjun Deshmukh",
      email: "arjun.tech@fleetops.in",
      status: "APPROVED",
      approvedAt: daysAgo(120),
      employeeId: "EMP-2021",
      phone: "+91 97650 82914",
      specialty: "BS6 Diesel & Air Brakes",
      experienceYears: 8,
      availability: "In Bay 2",
      location: "Pune Chakan Hub",
    },
    {
      name: "Karthik Subramanian",
      email: "karthik.tech@fleetops.in",
      status: "APPROVED",
      approvedAt: daysAgo(90),
      employeeId: "EMP-2029",
      phone: "+91 99401 77620",
      specialty: "Suspension & Hydraulics",
      experienceYears: 5,
      availability: "On Duty",
      location: "Chennai Oragadam",
    },
    {
      name: "Ananya Verma",
      email: "ananya.tech@fleetops.in",
      status: "APPROVED",
      approvedAt: daysAgo(60),
      employeeId: "EMP-2034",
      phone: "+91 98112 63405",
      specialty: "Electrical & Telematics",
      experienceYears: 4,
      availability: "On Duty",
      location: "Gurugram IMT Manesar",
    },
    {
      name: "Rohan Kulkarni",
      email: "rohan.kulkarni@fleetops.in",
      status: "APPROVED",
      approvedAt: daysAgo(1),
      employeeId: "TECH-205",
      phone: "+91 98601 22419",
      specialty: "HV Battery & Thermal Loops",
      experienceYears: 4,
      availability: "On Duty",
      location: "Pune Hinjewadi Hub",
    },
    {
      name: "Sneha Patil",
      email: "sneha.patil@fleetops.in",
      status: "PENDING",
      approvedAt: null,
      employeeId: "EMP-2042",
      phone: "+91 97640 31852",
      specialty: "Air Suspension & HVAC Systems",
      experienceYears: 3,
      availability: "Pending Approval",
      location: "Nashik Ambad Hub",
    },
  ];

  const technicians = {};
  for (const t of techData) {
    technicians[t.email] = await prisma.user.create({
      data: {
        name: t.name,
        email: t.email,
        passwordHash: techPasswordHash,
        role: "TECHNICIAN",
        status: t.status,
        approvedAt: t.approvedAt,
        employeeId: t.employeeId,
        phone: t.phone,
        specialty: t.specialty,
        experienceYears: t.experienceYears,
        availability: t.availability,
        location: t.location,
      },
    });
  }

  const priya = technicians["priya.tech@fleetops.in"];
  const arjun = technicians["arjun.tech@fleetops.in"];
  const karthik = technicians["karthik.tech@fleetops.in"];
  const ananya = technicians["ananya.tech@fleetops.in"];

  // 6 Active Indian Vehicles + 1 Archived Vehicle
  const vehicles = {};
  const vehicleDefinitions = [
    {
      key: "tataPrima",
      registrationNumber: "MH12 AB 4821",
      make: "Tata Motors",
      model: "Prima 5530.S",
      year: 2023,
      vehicleType: "Heavy Commercial Truck",
      ownerName: "Sahyadri Freight Logistics",
      hubLocation: "Pune Chakan Hub",
      currentOdometer: 68420,
      dateIntervalDays: 90,
      mileageInterval: 12000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(99),
      lastServiceOdometer: 57200,
      assignedDriverName: "Vikram Jadhav",
      assignedDriverPhone: "+91 98221 51090",
      assignedDriverLicense: "MH12-2019-0482192",
      insuranceProvider: "ICICI Lombard Commercial",
      insurancePolicyNumber: "ICICI-CV-884120",
      insuranceExpiryDate: daysFromNow(18),
      registrationExpiryDate: daysFromNow(640),
      pucExpiryDate: daysAgo(4),
      warrantyProvider: "Tata Motors Suraksha Plus",
      warrantyExpiryDate: daysFromNow(410),
      warrantyExpiryOdometer: 150000,
      currentLat: 18.7606,
      currentLng: 73.7982,
      lastLocationName: "Chakan MIDC Phase II, Pune",
      locationUpdatedAt: daysAgo(0),
      trackingStatus: "Moving",
    },
    {
      key: "mahindraBlazo",
      registrationNumber: "UP32 CD 7390",
      make: "Mahindra",
      model: "Blazo X 28",
      year: 2022,
      vehicleType: "Medium Duty Carrier",
      ownerName: "Awadh Roadlines Pvt Ltd",
      hubLocation: "Lucknow Transport Nagar",
      currentOdometer: 112600,
      dateIntervalDays: 120,
      mileageInterval: 15000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(135),
      lastServiceOdometer: 97100,
      assignedDriverName: "Sandeep Yadav",
      assignedDriverPhone: "+91 94150 67231",
      assignedDriverLicense: "UP32-2017-0193842",
      insuranceProvider: "HDFC ERGO Fleet Shield",
      insurancePolicyNumber: "HDFC-CV-339104",
      insuranceExpiryDate: daysFromNow(24),
      registrationExpiryDate: daysFromNow(480),
      pucExpiryDate: daysFromNow(45),
      warrantyProvider: "Mahindra Shield Extended",
      warrantyExpiryDate: daysFromNow(180),
      warrantyExpiryOdometer: 180000,
      currentLat: 26.7606,
      currentLng: 80.8842,
      lastLocationName: "Lucknow Transport Nagar NH-27",
      locationUpdatedAt: daysAgo(0),
      trackingStatus: "Moving",
    },
    {
      key: "marutiEeco",
      registrationNumber: "KA03 EF 2154",
      make: "Maruti Suzuki",
      model: "Eeco Cargo",
      year: 2024,
      vehicleType: "Last-Mile Delivery Van",
      ownerName: "Deccan Urban Dispatch",
      hubLocation: "Bengaluru Electronic City",
      currentOdometer: 34350,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(92),
      lastServiceOdometer: 24900,
      assignedDriverName: "Mahesh Gowda",
      assignedDriverPhone: "+91 99001 44328",
      assignedDriverLicense: "KA03-2021-0881204",
      insuranceProvider: "New India Assurance",
      insurancePolicyNumber: "NIA-LCV-662019",
      insuranceExpiryDate: daysFromNow(165),
      registrationExpiryDate: daysFromNow(920),
      pucExpiryDate: daysFromNow(12),
      warrantyProvider: "Maruti Commercial Care",
      warrantyExpiryDate: daysFromNow(590),
      warrantyExpiryOdometer: 100000,
      currentLat: 12.8452,
      currentLng: 77.6602,
      lastLocationName: "Electronic City Phase 1, Bengaluru",
      locationUpdatedAt: daysAgo(0),
      trackingStatus: "Idle",
    },
    {
      key: "hyundaiXcent",
      registrationNumber: "DL08 GH 6042",
      make: "Hyundai",
      model: "Aura Prime CNG",
      year: 2023,
      vehicleType: "Corporate Shuttle Sedan",
      ownerName: "Capital Metro Fleet",
      hubLocation: "Gurugram IMT Manesar",
      currentOdometer: 52100,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(90),
      lastServiceOdometer: 42300,
      assignedDriverName: "Deepak Chauhan",
      assignedDriverPhone: "+91 98104 33910",
      assignedDriverLicense: "DL08-2020-0559182",
      insuranceProvider: "Bajaj Allianz Fleet",
      insurancePolicyNumber: "BAGIC-FLT-221903",
      insuranceExpiryDate: daysFromNow(140),
      registrationExpiryDate: daysFromNow(710),
      pucExpiryDate: daysFromNow(88),
      warrantyProvider: "Hyundai Shield of Trust",
      warrantyExpiryDate: daysFromNow(365),
      warrantyExpiryOdometer: 120000,
      currentLat: 28.3587,
      currentLng: 76.9371,
      lastLocationName: "IMT Manesar Sector 8, Gurugram",
      locationUpdatedAt: daysAgo(1),
      trackingStatus: "Idle",
    },
    {
      key: "toyotaHilux",
      registrationNumber: "GJ01 JK 8819",
      make: "Toyota",
      model: "Hilux Utility 4x4",
      year: 2023,
      vehicleType: "Utility Field Pickup",
      ownerName: "Sabarmati Industrial Works",
      hubLocation: "Ahmedabad Sanand Hub",
      currentOdometer: 46800,
      dateIntervalDays: 120,
      mileageInterval: 15000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(118),
      lastServiceOdometer: 32100,
      assignedDriverName: "Harshvardhan Patel",
      assignedDriverPhone: "+91 98250 11843",
      assignedDriverLicense: "GJ01-2018-0719234",
      insuranceProvider: "Tata AIG Commercial",
      insurancePolicyNumber: "TAIG-CV-449012",
      insuranceExpiryDate: daysAgo(6),
      registrationExpiryDate: daysFromNow(540),
      pucExpiryDate: daysFromNow(110),
      warrantyProvider: "Toyota Q-Service Warranty",
      warrantyExpiryDate: daysFromNow(520),
      warrantyExpiryOdometer: 150000,
      currentLat: 22.9901,
      currentLng: 72.3712,
      lastLocationName: "Sanand GIDC Bay 1, Ahmedabad",
      locationUpdatedAt: daysAgo(0),
      trackingStatus: "In Service Bay",
    },
    {
      key: "kiaCarens",
      registrationNumber: "TN09 LM 3407",
      make: "Kia",
      model: "Carens Fleet EV",
      year: 2024,
      vehicleType: "Electric Executive MPV",
      ownerName: "Coromandel Mobility",
      hubLocation: "Chennai Oragadam",
      currentOdometer: 22400,
      dateIntervalDays: 180,
      mileageInterval: 15000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(16),
      lastServiceOdometer: 20800,
      assignedDriverName: "Senthil Nathan",
      assignedDriverPhone: "+91 94440 28195",
      assignedDriverLicense: "TN09-2022-0338129",
      insuranceProvider: "ICICI Lombard EV Protect",
      insurancePolicyNumber: "ICICI-EV-902114",
      insuranceExpiryDate: daysFromNow(270),
      registrationExpiryDate: daysFromNow(1100),
      pucExpiryDate: null,
      warrantyProvider: "Kia EV Battery & Drive 5Yr",
      warrantyExpiryDate: daysFromNow(1200),
      warrantyExpiryOdometer: 160000,
      currentLat: 12.8384,
      currentLng: 79.9481,
      lastLocationName: "Oragadam Industrial Corridor, Chennai",
      locationUpdatedAt: daysAgo(0),
      trackingStatus: "Moving",
    },
    {
      key: "tataUltraArchived",
      registrationNumber: "MH14 PQ 9012",
      make: "Tata Motors",
      model: "Ultra T.7 Electric",
      year: 2021,
      vehicleType: "Retired City Box Truck",
      ownerName: "Sahyadri Freight Logistics",
      hubLocation: "Pune Chakan Hub",
      currentOdometer: 148900,
      dateIntervalDays: 90,
      mileageInterval: 12000,
      gracePeriodDays: 7,
      lastServiceDate: daysAgo(95),
      lastServiceOdometer: 148500,
      assignedDriverName: null,
      assignedDriverPhone: null,
      assignedDriverLicense: null,
      insuranceProvider: "New India Assurance",
      insurancePolicyNumber: "NIA-RET-109422",
      insuranceExpiryDate: daysAgo(40),
      registrationExpiryDate: daysFromNow(190),
      pucExpiryDate: null,
      warrantyProvider: "Tata EV Standard (Expired)",
      warrantyExpiryDate: daysAgo(60),
      warrantyExpiryOdometer: 140000,
      currentLat: 18.6298,
      currentLng: 73.7997,
      lastLocationName: "Pimpri Decommission Yard, Pune",
      locationUpdatedAt: daysAgo(15),
      trackingStatus: "Parked at Hub",
      isArchived: true,
    },
  ];

  for (const def of vehicleDefinitions) {
    const { key, ...data } = def;
    vehicles[key] = await prisma.vehicle.create({ data });
  }

  // Helper to create ServiceRecord + Assignments + TimelineEvents cleanly
  async function createService({
    vehicleId,
    status,
    description,
    dueSince,
    scheduledDate = null,
    serviceDate = null,
    completedAt = null,
    completedOdometer = null,
    laborCostInr = 0,
    techs = [],
    alertDismissed = false,
  }) {
    const rec = await prisma.serviceRecord.create({
      data: {
        vehicleId,
        status,
        description,
        dueSince,
        scheduledDate,
        serviceDate,
        completedAt,
        completedOdometer,
        laborCostInr,
        assignments: {
          create: techs.map((t) => ({ technicianId: t.id })),
        },
      },
    });

    await prisma.serviceTimelineEvent.create({
      data: {
        serviceRecordId: rec.id,
        actorId: manager.id,
        eventType: "RECORD_CREATED",
        newStatus: "DUE",
        note: "Service work order initialized",
        createdAt: dueSince,
      },
    });

    for (const tech of techs) {
      await prisma.serviceTimelineEvent.create({
        data: {
          serviceRecordId: rec.id,
          actorId: manager.id,
          eventType: "TECHNICIAN_ASSIGNED",
          targetTechnicianId: tech.id,
          createdAt: scheduledDate || dueSince,
        },
      });
    }

    if (status === "BOOKED" || status === "IN_SERVICE" || status === "COMPLETED") {
      await prisma.serviceTimelineEvent.create({
        data: {
          serviceRecordId: rec.id,
          actorId: manager.id,
          eventType: "STATUS_CHANGED",
          previousStatus: "DUE",
          newStatus: "BOOKED",
          note: "Bay and technician slot confirmed",
          createdAt: scheduledDate || dueSince,
        },
      });
    }

    if (status === "IN_SERVICE" || status === "COMPLETED") {
      await prisma.serviceTimelineEvent.create({
        data: {
          serviceRecordId: rec.id,
          actorId: (techs[0] || manager).id,
          eventType: "STATUS_CHANGED",
          previousStatus: "BOOKED",
          newStatus: "IN_SERVICE",
          note: "Vehicle checked into maintenance bay",
          createdAt: serviceDate || scheduledDate || dueSince,
        },
      });
    }

    if (status === "COMPLETED") {
      await prisma.serviceTimelineEvent.create({
        data: {
          serviceRecordId: rec.id,
          actorId: (techs[0] || manager).id,
          eventType: "STATUS_CHANGED",
          previousStatus: "IN_SERVICE",
          newStatus: "COMPLETED",
          note: "Maintenance sign-off completed and interval baseline reset",
          createdAt: completedAt || serviceDate || dueSince,
        },
      });
    }

    if (status === "DUE" && dueSince <= daysAgo(8)) {
      await prisma.overdueAlert.create({
        data: {
          serviceRecordId: rec.id,
          vehicleId,
          cycleNumber: 1,
          isDismissed: alertDismissed,
          dismissedAt: alertDismissed ? daysAgo(2) : null,
          dismissedById: alertDismissed ? manager.id : null,
          createdAt: new Date(dueSince.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      });
    }

    return rec;
  }

  // Active open work orders (2 Overdue DUE, 1 Due, 1 Booked, 1 In Service)
  await createService({
    vehicleId: vehicles.tataPrima.id,
    status: "DUE",
    description: "12,000 km BS6 DPF regeneration, AdBlue injector clean & brake liner inspection",
    dueSince: daysAgo(16),
    techs: [arjun],
    alertDismissed: false,
  });

  await createService({
    vehicleId: vehicles.mahindraBlazo.id,
    status: "DUE",
    description: "Heavy axle hub greasing, leaf-spring shackle torque & clutch bleed",
    dueSince: daysAgo(13),
    techs: [arjun],
    alertDismissed: true,
  });

  await createService({
    vehicleId: vehicles.marutiEeco.id,
    status: "DUE",
    description: "10,000 km city delivery oil service, air filter & front pad check",
    dueSince: daysAgo(2),
    techs: [priya],
  });

  const bookedHyundai = await createService({
    vehicleId: vehicles.hyundaiXcent.id,
    status: "BOOKED",
    description: "CNG pressure regulator leak check, spark plug replacement & alignment",
    dueSince: daysAgo(6),
    scheduledDate: daysFromNow(2),
    techs: [ananya],
  });

  const inServiceHilux = await createService({
    vehicleId: vehicles.toyotaHilux.id,
    status: "IN_SERVICE",
    description: "4x4 transfer-case oil change, suspension bush replacement & coolant flush",
    dueSince: daysAgo(10),
    scheduledDate: daysAgo(2),
    serviceDate: daysAgo(0),
    laborCostInr: 4200,
    techs: [arjun, karthik],
  });

  // Historical COMPLETED Services spaced cleanly across the last 5 months & last 8 weeks
  const completedServices = [];
  const completedSpecs = [
    {
      vehicle: vehicles.kiaCarens,
      desc: "EV 15,000 km high-voltage coolant loop check, BMS diagnostics & tyre rotation",
      daysBack: 2,
      odo: 20800,
      labor: 3600,
      techs: [priya],
    },
    {
      vehicle: vehicles.hyundaiXcent,
      desc: "Routine engine oil, CNG filter kit & AC condenser coil wash",
      daysBack: 9,
      odo: 48600,
      labor: 2950,
      techs: [ananya],
    },
    {
      vehicle: vehicles.marutiEeco,
      desc: "Pre-monsoon wiper motor replacement, alternator belt & brake shoe adjustment",
      daysBack: 16,
      odo: 29800,
      labor: 2600,
      techs: [priya],
    },
    {
      vehicle: vehicles.tataPrima,
      desc: "Air dryer cartridge service, ABS wheel speed sensor calibration",
      daysBack: 23,
      odo: 61500,
      labor: 6400,
      techs: [arjun],
    },
    {
      vehicle: vehicles.toyotaHilux,
      desc: "Diesel fuel water-separator drain, front disk skimming & battery load test",
      daysBack: 30,
      odo: 39400,
      labor: 4800,
      techs: [karthik],
    },
    {
      vehicle: vehicles.mahindraBlazo,
      desc: "Transmission oil flush, propeller shaft U-joint grease & horn relay fix",
      daysBack: 38,
      odo: 103200,
      labor: 7100,
      techs: [arjun, karthik],
    },
    {
      vehicle: vehicles.kiaCarens,
      desc: "Cabin HEPA filter replacement & regenerative braking software patch",
      daysBack: 46,
      odo: 14900,
      labor: 2400,
      techs: [priya],
    },
    {
      vehicle: vehicles.tataUltraArchived,
      desc: "Decommissioning inspection & HV pack isolation prior to fleet retirement",
      daysBack: 72,
      odo: 148500,
      labor: 5200,
      techs: [priya],
    },
    {
      vehicle: vehicles.tataPrima,
      desc: "120-day highway preventive overhaul & differential breather service",
      daysBack: 99,
      odo: 57200,
      labor: 7800,
      techs: [arjun],
    },
    {
      vehicle: vehicles.mahindraBlazo,
      desc: "Intercooler hose clamp upgrade & radiator pressure test",
      daysBack: 135,
      odo: 97100,
      labor: 6200,
      techs: [karthik],
    },
  ];

  for (const s of completedSpecs) {
    const completedDate = daysAgo(s.daysBack);
    const rec = await createService({
      vehicleId: s.vehicle.id,
      status: "COMPLETED",
      description: s.desc,
      dueSince: daysAgo(s.daysBack + 5),
      scheduledDate: daysAgo(s.daysBack + 2),
      serviceDate: completedDate,
      completedAt: completedDate,
      completedOdometer: s.odo,
      laborCostInr: s.labor,
      techs: s.techs,
    });
    completedServices.push(rec);
  }

  // Parts Inventory (6 realistic OEM parts, 2 at/below reorderLevel for reorder signals)
  const parts = await Promise.all([
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-TATA-OIL",
        name: "15W-40 BS6 Synthetic Diesel Oil (10L)",
        category: "Lubricants",
        stockQty: 14,
        reorderLevel: 5,
        unitCostInr: 3450,
        supplier: "Castrol India Commercial",
      },
    }),
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-MAH-BRK",
        name: "Heavy Duty Air Brake Pad Set",
        category: "Braking",
        stockQty: 4,
        reorderLevel: 5,
        unitCostInr: 4200,
        supplier: "WABCO TVS Pune",
      },
    }),
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-MAR-FLT",
        name: "OEM Dual-Stage Air & Oil Filter Kit",
        category: "Filtration",
        stockQty: 11,
        reorderLevel: 4,
        unitCostInr: 980,
        supplier: "MGP Bengaluru Hub",
      },
    }),
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-BOS-BAT",
        name: "12V 80Ah Fleet AGM Auxiliary Battery",
        category: "Electrical",
        stockQty: 3,
        reorderLevel: 4,
        unitCostInr: 6800,
        supplier: "Amara Raja Industrial",
      },
    }),
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-TYT-CLN",
        name: "Super Long Life Pink Coolant (5L)",
        category: "Cooling",
        stockQty: 9,
        reorderLevel: 3,
        unitCostInr: 1850,
        supplier: "Toyota Genuine Parts",
      },
    }),
    prisma.inventoryPart.create({
      data: {
        sku: "PRT-KIA-CAB",
        name: "Activated Carbon EV Cabin HEPA Filter",
        category: "Filtration",
        stockQty: 8,
        reorderLevel: 3,
        unitCostInr: 1450,
        supplier: "Mobis India Chennai",
      },
    }),
  ]);

  const [partOil, partBrake, partFilter, partBattery, partCoolant, partCabin] = parts;

  // Link realistic part usages to ServiceRecords (in-service + recent completed)
  await prisma.servicePartUsage.createMany({
    data: [
      {
        serviceRecordId: inServiceHilux.id,
        partId: partCoolant.id,
        quantity: 2,
        unitCostInr: partCoolant.unitCostInr,
        addedById: karthik.id,
        createdAt: daysAgo(0),
      },
      {
        serviceRecordId: completedServices[0].id,
        partId: partCabin.id,
        quantity: 1,
        unitCostInr: partCabin.unitCostInr,
        addedById: priya.id,
        createdAt: daysAgo(2),
      },
      {
        serviceRecordId: completedServices[1].id,
        partId: partFilter.id,
        quantity: 1,
        unitCostInr: partFilter.unitCostInr,
        addedById: ananya.id,
        createdAt: daysAgo(9),
      },
      {
        serviceRecordId: completedServices[3].id,
        partId: partBrake.id,
        quantity: 2,
        unitCostInr: partBrake.unitCostInr,
        addedById: arjun.id,
        createdAt: daysAgo(23),
      },
      {
        serviceRecordId: completedServices[4].id,
        partId: partBattery.id,
        quantity: 1,
        unitCostInr: partBattery.unitCostInr,
        addedById: karthik.id,
        createdAt: daysAgo(30),
      },
      {
        serviceRecordId: completedServices[5].id,
        partId: partOil.id,
        quantity: 2,
        unitCostInr: partOil.unitCostInr,
        addedById: arjun.id,
        createdAt: daysAgo(38),
      },
      {
        serviceRecordId: completedServices[8].id,
        partId: partOil.id,
        quantity: 2,
        unitCostInr: partOil.unitCostInr,
        addedById: arjun.id,
        createdAt: daysAgo(99),
      },
      {
        serviceRecordId: completedServices[9].id,
        partId: partCoolant.id,
        quantity: 2,
        unitCostInr: partCoolant.unitCostInr,
        addedById: karthik.id,
        createdAt: daysAgo(135),
      },
    ],
  });

  // 8 Trip Logs across active drivers
  await prisma.tripLog.createMany({
    data: [
      {
        vehicleId: vehicles.tataPrima.id,
        driverName: "Vikram Jadhav",
        driverPhone: "+91 98221 51090",
        origin: "Pune Chakan MIDC",
        destination: "JNPT Nhava Sheva Terminal",
        startOdometer: 68140,
        endOdometer: 68420,
        distanceKm: 280,
        tripDate: daysAgo(1),
        notes: "Export auto-component container dispatch via Expressway",
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.mahindraBlazo.id,
        driverName: "Sandeep Yadav",
        driverPhone: "+91 94150 67231",
        origin: "Lucknow Transport Nagar",
        destination: "Kanpur Panki ICD",
        startOdometer: 112290,
        endOdometer: 112600,
        distanceKm: 310,
        tripDate: daysAgo(2),
        notes: "Return pharma cold-chain load",
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.marutiEeco.id,
        driverName: "Mahesh Gowda",
        driverPhone: "+91 99001 44328",
        origin: "Electronic City Phase 1",
        destination: "Whitefield ITPL",
        startOdometer: 34240,
        endOdometer: 34350,
        distanceKm: 110,
        tripDate: daysAgo(1),
        notes: "Morning last-mile parcel loop",
        loggedById: priya.id,
      },
      {
        vehicleId: vehicles.hyundaiXcent.id,
        driverName: "Deepak Chauhan",
        driverPhone: "+91 98104 33910",
        origin: "IMT Manesar Sector 8",
        destination: "IGI Airport T3",
        startOdometer: 51965,
        endOdometer: 52100,
        distanceKm: 135,
        tripDate: daysAgo(3),
        notes: "Executive shuttle transfer",
        loggedById: ananya.id,
      },
      {
        vehicleId: vehicles.toyotaHilux.id,
        driverName: "Harshvardhan Patel",
        driverPhone: "+91 98250 11843",
        origin: "Sanand GIDC",
        destination: "Mundra Port Yard",
        startOdometer: 46120,
        endOdometer: 46800,
        distanceKm: 680,
        tripDate: daysAgo(4),
        notes: "Site engineering inspection convoy",
        loggedById: karthik.id,
      },
      {
        vehicleId: vehicles.kiaCarens.id,
        driverName: "Senthil Nathan",
        driverPhone: "+91 94440 28195",
        origin: "Oragadam EV Hub",
        destination: "Chennai Guindy IT Park",
        startOdometer: 22245,
        endOdometer: 22400,
        distanceKm: 155,
        tripDate: daysAgo(1),
        notes: "Smooth regen efficiency 6.2 km/kWh",
        loggedById: priya.id,
      },
      {
        vehicleId: vehicles.tataPrima.id,
        driverName: "Vikram Jadhav",
        driverPhone: "+91 98221 51090",
        origin: "Nashik Ambad MIDC",
        destination: "Pune Chakan MIDC",
        startOdometer: 67910,
        endOdometer: 68140,
        distanceKm: 230,
        tripDate: daysAgo(8),
        notes: "Steel coil transfer",
        loggedById: arjun.id,
      },
      {
        vehicleId: vehicles.mahindraBlazo.id,
        driverName: "Sandeep Yadav",
        driverPhone: "+91 94150 67231",
        origin: "Varanasi Ramnagar",
        destination: "Lucknow Transport Nagar",
        startOdometer: 111820,
        endOdometer: 112290,
        distanceKm: 470,
        tripDate: daysAgo(12),
        notes: "Agri machinery cargo run",
        loggedById: manager.id,
      },
    ],
  });

  // Fuel Logs across last 5 months (chronological odometer increases per vehicle for real efficiency & monthly cost charts)
  await prisma.fuelLog.createMany({
    data: [
      {
        vehicleId: vehicles.tataPrima.id,
        fillDate: daysAgo(138),
        odometer: 53100,
        litres: 310,
        costInr: 28210,
        fuelType: "Diesel",
        stationName: "IOCL Highway Express, Lonavala",
        fullTank: true,
        loggedById: arjun.id,
      },
      {
        vehicleId: vehicles.tataPrima.id,
        fillDate: daysAgo(94),
        odometer: 58900,
        litres: 340,
        costInr: 31280,
        fuelType: "Diesel",
        stationName: "BPCL Chakan Fleet Plaza",
        fullTank: true,
        loggedById: arjun.id,
      },
      {
        vehicleId: vehicles.tataPrima.id,
        fillDate: daysAgo(34),
        odometer: 64100,
        litres: 355,
        costInr: 32660,
        fuelType: "Diesel",
        stationName: "HPCL Khalapur Toll Plaza",
        fullTank: true,
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.tataPrima.id,
        fillDate: daysAgo(3),
        odometer: 68250,
        litres: 315,
        costInr: 29140,
        fuelType: "Diesel",
        stationName: "IOCL Expressway Pump, Panvel",
        fullTank: true,
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.mahindraBlazo.id,
        fillDate: daysAgo(62),
        odometer: 105200,
        litres: 280,
        costInr: 25480,
        fuelType: "Diesel",
        stationName: "BPCL Lucknow NH-27",
        fullTank: true,
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.mahindraBlazo.id,
        fillDate: daysAgo(5),
        odometer: 112100,
        litres: 360,
        costInr: 32760,
        fuelType: "Diesel",
        stationName: "IOCL Unnao Express",
        fullTank: true,
        loggedById: manager.id,
      },
      {
        vehicleId: vehicles.marutiEeco.id,
        fillDate: daysAgo(41),
        odometer: 30400,
        litres: 36,
        costInr: 3670,
        fuelType: "Petrol",
        stationName: "Shell Hosur Road, Bengaluru",
        fullTank: true,
        loggedById: priya.id,
      },
      {
        vehicleId: vehicles.marutiEeco.id,
        fillDate: daysAgo(2),
        odometer: 34280,
        litres: 38,
        costInr: 3895,
        fuelType: "Petrol",
        stationName: "HPCL Electronic City",
        fullTank: true,
        loggedById: priya.id,
      },
      {
        vehicleId: vehicles.hyundaiXcent.id,
        fillDate: daysAgo(7),
        odometer: 51900,
        litres: 26,
        costInr: 2210,
        fuelType: "CNG",
        stationName: "IGL Manesar CNG Station",
        fullTank: true,
        loggedById: ananya.id,
      },
      {
        vehicleId: vehicles.toyotaHilux.id,
        fillDate: daysAgo(6),
        odometer: 46550,
        litres: 72,
        costInr: 6624,
        fuelType: "Diesel",
        stationName: "Nayara Energy, Sanand",
        fullTank: true,
        loggedById: karthik.id,
      },
    ],
  });

  // 5 Structured Vehicle Inspection Checklists
  await prisma.vehicleInspection.createMany({
    data: [
      {
        vehicleId: vehicles.tataPrima.id,
        inspectorId: arjun.id,
        inspectionType: "SAFETY_AUDIT",
        overallStatus: "FAIL",
        odometer: 68400,
        items: [
          { name: "Service Air Brakes & Pressure", status: "FAIL", remarks: "Rear left liner below 4mm threshold" },
          { name: "Headlights, Indicators & Reflectors", status: "PASS", remarks: "Compliant AIS-090" },
          { name: "Tyre Tread & Lug Nut Torque", status: "PASS", remarks: "Front 9mm / Rear 7.5mm" },
          { name: "PUC & Exhaust Smoke Opacity", status: "FAIL", remarks: "PUC expired; schedule BS6 check" },
        ],
        notes: "Flagged for overdue brake liner & PUC renewal before long-haul dispatch",
        inspectedAt: daysAgo(1),
      },
      {
        vehicleId: vehicles.toyotaHilux.id,
        serviceRecordId: inServiceHilux.id,
        inspectorId: karthik.id,
        inspectionType: "BAY_CHECKIN",
        overallStatus: "PASS_WITH_NOTES",
        odometer: 46800,
        items: [
          { name: "4x4 Transfer Case & Diff Seals", status: "PASS_WITH_NOTES", remarks: "Minor weep near drain plug" },
          { name: "Coolant Reservoir & Hoses", status: "PASS", remarks: "Flushed in bay" },
          { name: "Chassis Underbody & Skid Plate", status: "PASS", remarks: "No impact cracks" },
        ],
        notes: "Washer seal replaced during Bay 1 service",
        inspectedAt: daysAgo(0),
      },
      {
        vehicleId: vehicles.kiaCarens.id,
        serviceRecordId: completedServices[0].id,
        inspectorId: priya.id,
        inspectionType: "POST_SERVICE",
        overallStatus: "PASS",
        odometer: 20800,
        items: [
          { name: "HV Battery SoH & Thermal Loop", status: "PASS", remarks: "SoH 97.4%" },
          { name: "Regenerative Braking & ABS", status: "PASS", remarks: "Zero fault codes" },
          { name: "Fast-Charge CCS2 Port Lock", status: "PASS", remarks: "Clean contacts" },
        ],
        notes: "Cleared for highway executive corridor",
        inspectedAt: daysAgo(2),
      },
      {
        vehicleId: vehicles.hyundaiXcent.id,
        serviceRecordId: bookedHyundai.id,
        inspectorId: ananya.id,
        inspectionType: "PRE_TRIP",
        overallStatus: "PASS",
        odometer: 52100,
        items: [
          { name: "CNG Cylinder Hydro-Test Tag", status: "PASS", remarks: "Valid through next year" },
          { name: "Cabin AC & Defogger", status: "PASS", remarks: "8.2 C vent output" },
          { name: "Tyre Pressure & Spare Jack", status: "PASS", remarks: "33 PSI all corners" },
        ],
        notes: "Ready ahead of scheduled Bay 3 check",
        inspectedAt: daysAgo(1),
      },
      {
        vehicleId: vehicles.marutiEeco.id,
        inspectorId: priya.id,
        inspectionType: "PRE_TRIP",
        overallStatus: "PASS_WITH_NOTES",
        odometer: 34350,
        items: [
          { name: "Engine Oil Level & Filter", status: "PASS_WITH_NOTES", remarks: "Due for 10k km service change" },
          { name: "Cargo Latch & Door Hinges", status: "PASS", remarks: "Lubricated" },
          { name: "Horn, Wipers & Washer Fluid", status: "PASS", remarks: "Topped up" },
        ],
        notes: "Schedule oil change this week",
        inspectedAt: daysAgo(2),
      },
    ],
  });

  // 4 Manufacturer Recalls & Extended Warranty Claims
  await prisma.warrantyRecall.createMany({
    data: [
      {
        vehicleId: vehicles.tataPrima.id,
        recordType: "MANUFACTURER_RECALL",
        title: "BS6 Phase-2 AdBlue Dosing Module Firmware Campaign",
        referenceNumber: "TML-RC-2026-041",
        status: "OPEN",
        expiresAt: daysFromNow(120),
        odometerLimit: 150000,
        coverageNotes: "Free OEM ECU calibration at authorized Tata Commercial bay",
      },
      {
        vehicleId: vehicles.kiaCarens.id,
        recordType: "MANUFACTURER_RECALL",
        title: "ICCU Software Safety Update & Thermal Sensor Calibration",
        referenceNumber: "KIA-EV-RC-118",
        status: "IN_PROGRESS",
        expiresAt: daysFromNow(240),
        odometerLimit: 160000,
        coverageNotes: "Scheduled for verification at Oragadam EV Hub",
      },
      {
        vehicleId: vehicles.toyotaHilux.id,
        recordType: "WARRANTY_CLAIM",
        title: "Transfer Case Output Flange Seal Coverage Claim",
        referenceNumber: "TYT-WC-2026-882",
        status: "OPEN",
        expiresAt: daysFromNow(520),
        odometerLimit: 150000,
        coverageNotes: "Part + 2.5 hrs labor covered under Toyota Q-Service powertrain warranty",
      },
      {
        vehicleId: vehicles.marutiEeco.id,
        recordType: "WARRANTY_CLAIM",
        title: "Alternator Pulley Bearing Replacement Claim",
        referenceNumber: "MSIL-WC-2026-309",
        status: "RESOLVED",
        expiresAt: daysFromNow(590),
        odometerLimit: 100000,
        coverageNotes: "Replaced zero-cost under commercial vehicle warranty",
        resolvedAt: daysAgo(16),
      },
    ],
  });

  console.log("Seed completed: 1 manager, 4 approved technicians, 1 pending technician, 7 Indian vehicles, clean balanced metrics.");
}

seed()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
