import { jest } from "@jest/globals";

const prismaMock = {
  products: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  },
  categories: { findUnique: jest.fn() },
  order_items: { count: jest.fn() },
};
jest.unstable_mockModule("../../src/config/prisma.js", () => ({
  prisma: prismaMock,
}));

const {
  buildProductFilter,
  createProduct,
  deleteProduct,
  listProducts,
} = await import("../../src/services/productService.js");
const { toProductDto } = await import("../../src/services/productMapper.js");

beforeEach(() => jest.resetAllMocks());

describe("buildProductFilter", () => {
  test("без фильтров условие пустое", () => {
    expect(buildProductFilter({})).toEqual({});
  });

  test("диапазон цен превращается в gte/lte", () => {
    expect(buildProductFilter({ minPrice: 10, maxPrice: 99 })).toEqual({
      price: { gte: 10, lte: 99 },
    });
  });

  test("поиск не зависит от регистра", () => {
    expect(buildProductFilter({ search: "lap" })).toEqual({
      name: { contains: "lap", mode: "insensitive" },
    });
  });

  test("inStock=false сохраняется как условие", () => {
    expect(buildProductFilter({ inStock: false, categoryId: 3 })).toEqual({
      inStock: false,
      categoryId: 3,
    });
  });
});

describe("toProductDto", () => {
  test("скрывает служебные поля изображения и добавляет ссылку", () => {
    const dto = toProductDto({
      id: 4,
      name: "Mouse",
      imageName: "abc.png",
      imageMime: "image/png",
      imageSize: 10,
    });

    expect(dto).not.toHaveProperty("imageName");
    expect(dto).not.toHaveProperty("imageMime");
    expect(dto.imageUrl).toBe("/api/products/4/image?v=abc");
  });

  test("без изображения imageUrl равен null", () => {
    expect(toProductDto({ id: 1, imageName: null }).imageUrl).toBeNull();
  });
});

describe("listProducts", () => {
  test("считает страницы и применяет skip/take", async () => {
    prismaMock.products.findMany.mockResolvedValue([]);
    prismaMock.products.count.mockResolvedValue(25);

    const result = await listProducts({ page: 3, limit: 10 });

    expect(prismaMock.products.findMany.mock.calls[0][0]).toMatchObject({
      skip: 20,
      take: 10,
    });
    expect(result).toMatchObject({ total: 25, pages: 3, page: 3 });
  });
});

describe("createProduct", () => {
  test("несуществующая категория даёт 400", async () => {
    prismaMock.categories.findUnique.mockResolvedValue(null);

    await expect(
      createProduct({ name: "X", price: 1, categoryId: 99 }),
    ).rejects.toMatchObject({ status: 400 });
    expect(prismaMock.products.create).not.toHaveBeenCalled();
  });
});

describe("deleteProduct", () => {
  test("несуществующий товар даёт 404", async () => {
    prismaMock.products.findUnique.mockResolvedValue(null);
    await expect(deleteProduct(1)).rejects.toMatchObject({ status: 404 });
  });

  test("товар из заказов удалить нельзя (409)", async () => {
    prismaMock.products.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.order_items.count.mockResolvedValue(2);

    await expect(deleteProduct(1)).rejects.toMatchObject({ status: 409 });
    expect(prismaMock.products.delete).not.toHaveBeenCalled();
  });
});
