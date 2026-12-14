import { prisma } from "../src/config/prisma.js";
import { hashPassword } from "../src/services/passwordService.js";

const isProduction = process.env.NODE_ENV === "production";

const categories = [
  { name: "Ноутбуки", slug: "laptops" },
  { name: "Аксессуары", slug: "accessories" },
  { name: "Смартфоны", slug: "smartphones" },
];

const products = [
  { name: "Laptop Pro 15", price: 420000, category: "laptops", description: "Мощный ноутбук для работы и разработки: 16 ГБ ОЗУ, SSD 512 ГБ." },
  { name: "Laptop Air 13", price: 310000, category: "laptops", description: "Лёгкий ультрабук с дисплеем 13 дюймов и автономностью до 14 часов." },
  { name: "Wireless Mouse", price: 12000, category: "accessories", description: "Беспроводная мышь с тихими клавишами и аккумулятором." },
  { name: "Mechanical Keyboard", price: 38000, category: "accessories", description: "Механическая клавиатура с подсветкой и переключателями Brown." },
  { name: "USB-C Hub 7-in-1", price: 15000, category: "accessories", description: "Хаб с HDMI, USB 3.0, картридером и зарядкой Power Delivery." },
  { name: "Phone X 128GB", price: 280000, category: "smartphones", description: "Смартфон с OLED-экраном и тройной камерой." },
  { name: "Phone Lite 64GB", price: 95000, category: "smartphones", description: "Доступный смартфон для повседневных задач.", inStock: false },
];

async function seedCategories() {
  const bySlug = {};
  for (const { name, slug } of categories) {
    bySlug[slug] = await prisma.categories.upsert({
      where: { name },
      update: { slug },
      create: { name, slug },
    });
  }
  return bySlug;
}

async function seedProducts(categoriesBySlug) {
  for (const { category, inStock = true, ...data } of products) {
    const existing = await prisma.products.findFirst({
      where: { name: data.name },
    });
    if (!existing) {
      await prisma.products.create({
        data: { ...data, inStock, categoryId: categoriesBySlug[category].id },
      });
    }
  }
}

async function seedUser({ name, email, password, role }) {
  await prisma.users.upsert({
    where: { email },
    update: {},
    create: { name, email, role, passwordHash: await hashPassword(password) },
  });
}

async function seedUsers() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@shop.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (isProduction && !adminPassword) {
    throw new Error("В production необходимо задать SEED_ADMIN_PASSWORD");
  }

  await seedUser({
    name: "Администратор",
    email: adminEmail,
    password: adminPassword ?? "Admin12345!",
    role: "admin",
  });

  // Демонстрационный покупатель нужен только для разработки
  if (!isProduction) {
    await seedUser({
      name: "Покупатель",
      email: "user@shop.local",
      password: "User12345!",
      role: "user",
    });
  }
}

try {
  await seedProducts(await seedCategories());
  await seedUsers();
  console.log("Seed выполнен");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
