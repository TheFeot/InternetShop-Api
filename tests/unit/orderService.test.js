import { jest } from "@jest/globals";

const txMock = {
  products: { findMany: jest.fn() },
  orders: { create: jest.fn() },
};
const prismaMock = {
  $transaction: jest.fn((callback) => callback(txMock)),
  orders: { findFirst: jest.fn(), findUnique: jest.fn() },
};
jest.unstable_mockModule("../../src/config/prisma.js", () => ({
  prisma: prismaMock,
}));

const { createOrder, getUserOrder, mergeOrderItems, toOrderDto } =
  await import("../../src/services/orderService.js");

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.$transaction.mockImplementation((callback) => callback(txMock));
});

describe("mergeOrderItems", () => {
  test("одинаковые товары объединяются, количество суммируется", () => {
    expect(
      mergeOrderItems([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
        { productId: 1, quantity: 3 },
      ]),
    ).toEqual([
      { productId: 1, quantity: 5 },
      { productId: 2, quantity: 1 },
    ]);
  });
});

describe("createOrder", () => {
  test("несуществующий товар даёт 404", async () => {
    txMock.products.findMany.mockResolvedValue([]);

    await expect(
      createOrder(1, [{ productId: 10, quantity: 1 }]),
    ).rejects.toMatchObject({ status: 404 });
    expect(txMock.orders.create).not.toHaveBeenCalled();
  });

  test("товар не в наличии даёт 409", async () => {
    txMock.products.findMany.mockResolvedValue([
      { id: 10, price: 100, inStock: false },
    ]);

    await expect(
      createOrder(1, [{ productId: 10, quantity: 1 }]),
    ).rejects.toMatchObject({ status: 409 });
  });

  test("в заказ записывается актуальная цена товара из базы", async () => {
    txMock.products.findMany.mockResolvedValue([
      { id: 10, price: 500, inStock: true },
    ]);
    txMock.orders.create.mockResolvedValue({
      id: 1,
      userId: 7,
      status: "new",
      createdAt: new Date(),
      items: [],
    });

    await createOrder(7, [{ productId: 10, quantity: 2 }]);

    const { data } = txMock.orders.create.mock.calls[0][0];
    expect(data.userId).toBe(7);
    expect(data.items.create).toEqual([
      { productId: 10, quantity: 2, price: 500 },
    ]);
  });
});

describe("toOrderDto", () => {
  test("считает сумму позиций и итог заказа", () => {
    const dto = toOrderDto({
      id: 1,
      userId: 2,
      status: "new",
      createdAt: new Date(0),
      items: [
        { productId: 1, price: 100, quantity: 2, product: { name: "A" } },
        { productId: 2, price: 50, quantity: 1, product: { name: "B" } },
      ],
    });

    expect(dto.items[0].subtotal).toBe(200);
    expect(dto.total).toBe(250);
  });
});

describe("getUserOrder", () => {
  test("чужой или несуществующий заказ даёт 404", async () => {
    prismaMock.orders.findFirst.mockResolvedValue(null);

    await expect(getUserOrder(5, 1)).rejects.toMatchObject({ status: 404 });
    expect(prismaMock.orders.findFirst.mock.calls[0][0].where).toEqual({
      id: 5,
      userId: 1,
    });
  });
});
