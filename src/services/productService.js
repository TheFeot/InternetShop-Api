import { prisma } from "../config/prisma.js";
import { badRequest, conflict, notFound } from "../utils/httpError.js";
import { categorySelect, toProductDto } from "./productMapper.js";
import { removeImageFile } from "./productImageService.js";

const DEFAULT_PAGE_SIZE = 12;

const orderByOptions = {
  newest: { id: "desc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
  name: { name: "asc" },
};

export function buildProductFilter(filters) {
  const { categoryId, search, minPrice, maxPrice, inStock } = filters;
  const price = {};
  if (minPrice !== undefined) price.gte = minPrice;
  if (maxPrice !== undefined) price.lte = maxPrice;

  return {
    ...(categoryId !== undefined && { categoryId }),
    ...(inStock !== undefined && { inStock }),
    ...(Object.keys(price).length > 0 && { price }),
    ...(search && { name: { contains: search, mode: "insensitive" } }),
  };
}

export async function listProducts(filters = {}) {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const where = buildProductFilter(filters);

  const [items, total] = await Promise.all([
    prisma.products.findMany({
      where,
      include: { category: categorySelect },
      orderBy: orderByOptions[filters.sort] ?? orderByOptions.newest,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.products.count({ where }),
  ]);

  return {
    items: items.map(toProductDto),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProduct(id) {
  const product = await prisma.products.findUnique({
    where: { id },
    include: { category: categorySelect },
  });

  if (!product) {
    throw notFound("Product not found");
  }
  return toProductDto(product);
}

async function assertCategoryExists(categoryId) {
  const category = await prisma.categories.findUnique({
    where: { id: categoryId },
  });
  if (!category) {
    throw badRequest("Category not found");
  }
}

export async function createProduct(data) {
  await assertCategoryExists(data.categoryId);

  const product = await prisma.products.create({
    data: {
      name: data.name,
      price: data.price,
      description: data.description ?? null,
      categoryId: data.categoryId,
      inStock: data.inStock ?? true,
    },
    include: { category: categorySelect },
  });
  return toProductDto(product);
}

export async function updateProduct(id, changes) {
  await getProduct(id);
  if (changes.categoryId !== undefined) {
    await assertCategoryExists(changes.categoryId);
  }

  const product = await prisma.products.update({
    where: { id },
    data: {
      name: changes.name,
      price: changes.price,
      description: changes.description,
      categoryId: changes.categoryId,
      inStock: changes.inStock,
    },
    include: { category: categorySelect },
  });
  return toProductDto(product);
}

export async function deleteProduct(id) {
  const product = await prisma.products.findUnique({ where: { id } });
  if (!product) {
    throw notFound("Product not found");
  }

  const ordersCount = await prisma.order_items.count({
    where: { productId: id },
  });
  if (ordersCount > 0) {
    throw conflict("Product is used in orders, mark it as out of stock instead");
  }

  await prisma.products.delete({ where: { id } });
  await removeImageFile(product.imageName);

  return toProductDto(product);
}
