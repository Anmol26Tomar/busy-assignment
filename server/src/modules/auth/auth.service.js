const bcrypt = require("bcryptjs");
const { prisma } = require("../../db/prisma");
const { AuthenticationError, ConflictError } = require("../../utils/errors");
const { signAuthToken } = require("../../utils/jwt");

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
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
    },
    select: USER_PUBLIC_SELECT,
  });
}

async function signupUser({ name, email, password, role }) {
  const user = await registerUser({ name, email, password, role });
  const { token } = signAuthToken(user);
  return { token, user };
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

  const { token } = signAuthToken(user);

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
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

async function listUsers({ role }) {
  return prisma.user.findMany({
    where: role ? { role } : undefined,
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: USER_PUBLIC_SELECT,
  });
}

module.exports = {
  registerUser,
  signupUser,
  loginUser,
  logoutSession,
  listUsers,
  USER_PUBLIC_SELECT,
};
