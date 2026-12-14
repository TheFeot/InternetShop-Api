import { rm } from "node:fs/promises";
import request from "supertest";
import app from "../../src/app.js";
import { config } from "../../src/config/env.js";
import { prisma } from "../../src/config/prisma.js";
import { hashPassword } from "../../src/services/passwordService.js";

// Все тестовые данные начинаются с этих префиксов: так их легко найти и удалить,
// и тесты не трогают рабочие данные в базе.
const EMAIL_PREFIX = "itest-";
const NAME_PREFIX = "ITEST ";

export const api = () => request(app);

const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function createUser(role = "user") {
  const email = `${EMAIL_PREFIX}${role}-${unique()}@example.com`;
  const password = "Password123!";

  const user = await prisma.users.create({
    data: {
      name: `${NAME_PREFIX}${role}`,
      email,
      role,
      passwordHash: await hashPassword(password),
    },
  });

  const response = await api().post("/api/auth/login").send({ email, password });
  return { user, email, password, token: response.body.accessToken };
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export function createCategory() {
  const name = `${NAME_PREFIX}category ${unique()}`;
  return prisma.categories.create({ data: { name, slug: `itest-${unique()}` } });
}

export function createProduct(categoryId, data = {}) {
  return prisma.products.create({
    data: {
      name: `${NAME_PREFIX}product ${unique()}`,
      price: 1000,
      categoryId,
      ...data,
    },
  });
}

export async function cleanupTestData() {
  const users = await prisma.users.findMany({
    where: { email: { startsWith: EMAIL_PREFIX } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);

  await prisma.order_items.deleteMany({
    where: { OR: [{ order: { userId: { in: userIds } } }, { product: { name: { startsWith: NAME_PREFIX } } }] },
  });
  await prisma.orders.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.users.deleteMany({ where: { id: { in: userIds } } });
  await prisma.products.deleteMany({ where: { name: { startsWith: NAME_PREFIX } } });
  await prisma.categories.deleteMany({ where: { name: { startsWith: NAME_PREFIX } } });
  await rm(config.uploadDir, { recursive: true, force: true });
}

export async function closeConnections() {
  await cleanupTestData();
  await prisma.$disconnect();
}
