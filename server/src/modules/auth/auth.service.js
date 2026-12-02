const bcrypt = require("bcryptjs");
const { prisma } = require("../../db/prisma");
const {
  AuthenticationError,
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../../utils/errors");
const { signAuthToken } = require("../../utils/jwt");

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  approvedAt: true,
  employeeId: true,
  phone: true,
  specialty: true,
  experienceYears: true,
  availability: true,
  location: true,
  createdAt: true,
  updatedAt: true,
};

async function registerUser({ name, email, password, role }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      status: "APPROVED",
      approvedAt: new Date(),
    },
    select: USER_PUBLIC_SELECT,
  });
}

async function signupUser({
  name,
  email,
  password,
  phone,
  specialty,
  experienceYears,
  location,
}) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const reqCode = `REQ-${Date.now().toString().slice(-4)}`;

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "TECHNICIAN",
      status: "PENDING",
      employeeId: reqCode,
      phone,
      specialty,
      experienceYears,
      availability: "Pending Approval",
      location,
    },
    select: USER_PUBLIC_SELECT,
  });

  return { pendingApproval: true, user };
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthenticationError("Invalid email or password");
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new AuthenticationError("Invalid email or password");
  }

  if (user.status === "PENDING") {
    throw new AuthorizationError(
      "Your technician registration is pending verification by the Fleet Manager."
    );
  }

  if (user.status === "REJECTED") {
    throw new AuthorizationError(
      "Your technician registration was declined. Contact your Fleet Manager for access."
    );
  }

  const { token } = signAuthToken(user);

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    approvedAt: user.approvedAt,
    employeeId: user.employeeId,
    phone: user.phone,
    specialty: user.specialty,
    experienceYears: user.experienceYears,
    availability: user.availability,
    location: user.location,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return { token, user: safeUser };
}

async function logoutSession({ jti, exp }) {
  await prisma.revokedToken.upsert({
    where: { jti },
    update: {},
    create: {
      jti,
      expiresAt: exp,
    },
  });

  // Clean up already-expired token revocations opportunistically
  await prisma.revokedToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
}

async function listUsers({ role, status = "APPROVED" }) {
  return prisma.user.findMany({
    where: {
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: USER_PUBLIC_SELECT,
  });
}

async function listPendingTechnicians() {
  return prisma.user.findMany({
    where: {
      role: "TECHNICIAN",
      status: "PENDING",
    },
    orderBy: [{ createdAt: "desc" }],
    select: USER_PUBLIC_SELECT,
  });
}

async function approveTechnician(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError("Technician account not found");
  }
  if (user.role !== "TECHNICIAN") {
    throw new BadRequestError("Only technician registrations can be verified here");
  }

  const approvedTechCount = await prisma.user.count({
    where: { role: "TECHNICIAN", status: "APPROVED" },
  });
  const nextCode =
    user.employeeId && user.employeeId.startsWith("TECH-")
      ? user.employeeId
      : `TECH-${201 + approvedTechCount}`;

  return prisma.user.update({
    where: { id: userId },
    data: {
      status: "APPROVED",
      approvedAt: new Date(),
      availability: "Available",
      employeeId: nextCode,
    },
    select: USER_PUBLIC_SELECT,
  });
}

async function rejectTechnician(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError("Technician account not found");
  }
  if (user.role !== "TECHNICIAN") {
    throw new BadRequestError("Only technician registrations can be declined here");
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      status: "REJECTED",
      availability: "Declined",
    },
    select: USER_PUBLIC_SELECT,
  });
}

module.exports = {
  registerUser,
  signupUser,
  loginUser,
  logoutSession,
  listUsers,
  listPendingTechnicians,
  approveTechnician,
  rejectTechnician,
  USER_PUBLIC_SELECT,
};
