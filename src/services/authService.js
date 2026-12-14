import { prisma } from "../config/prisma.js";
import { conflict, unauthorized } from "../utils/httpError.js";
import { hashPassword, verifyPassword } from "./passwordService.js";

// Поля пользователя, которые можно отдавать наружу. Хеш пароля сюда не входит
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
};

export async function registerUser({ name, email, password }) {
  const existing = await prisma.users.findUnique({ where: { email } });
  if (existing) {
    throw conflict("Email already registered");
  }

  const passwordHash = await hashPassword(password);

  // Роль всегда "user": администратора создаёт только seed
  return prisma.users.create({
    data: { name, email, passwordHash },
    select: publicUserSelect,
  });
}

export async function authenticateUser(email, password) {
  const user = await prisma.users.findUnique({ where: { email } });
  const valid = user && (await verifyPassword(user.passwordHash, password));

  if (!valid) {
    throw unauthorized("Invalid email or password");
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function getUserById(id) {
  const user = await prisma.users.findUnique({
    where: { id },
    select: publicUserSelect,
  });

  if (!user) {
    throw unauthorized("User not found");
  }
  return user;
}
