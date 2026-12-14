import { prisma } from "../config/prisma.js";

export function listCategories() {
  return prisma.categories.findMany({
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
}
