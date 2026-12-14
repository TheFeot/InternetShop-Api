import { prisma } from "../config/prisma.js";
import { conflict, notFound } from "../utils/httpError.js";

const orderInclude = {
  items: {
    include: { product: { select: { id: true, name: true } } },
    orderBy: { productId: "asc" },
  },
};

export function toOrderDto(order) {
  const items = order.items.map((item) => ({
    productId: item.productId,
    name: item.product.name,
    price: item.price,
    quantity: item.quantity,
    subtotal: item.price * item.quantity,
  }));

  return {
    id: order.id,
    status: order.status,
    createdAt: order.createdAt,
    userId: order.userId,
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0),
  };
}

// Одинаковые товары в корзине складываем в одну позицию (PK order_items = заказ + товар)
export function mergeOrderItems(items) {
  const quantities = new Map();
  for (const { productId, quantity } of items) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  return [...quantities].map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export async function createOrder(userId, items) {
  const positions = mergeOrderItems(items);

  return prisma.$transaction(async (tx) => {
    const products = await tx.products.findMany({
      where: { id: { in: positions.map((item) => item.productId) } },
    });
    const productsById = new Map(products.map((p) => [p.id, p]));

    for (const { productId } of positions) {
      const product = productsById.get(productId);
      if (!product) {
        throw notFound(`Product ${productId} not found`);
      }
      if (!product.inStock) {
        throw conflict(`Product ${productId} is out of stock`);
      }
    }

    const order = await tx.orders.create({
      data: {
        userId,
        items: {
          create: positions.map(({ productId, quantity }) => ({
            productId,
            quantity,
            // Фиксируем цену на момент заказа
            price: productsById.get(productId).price,
          })),
        },
      },
      include: orderInclude,
    });

    return toOrderDto(order);
  });
}

export async function listUserOrders(userId) {
  const orders = await prisma.orders.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { id: "desc" },
  });
  return orders.map(toOrderDto);
}

export async function getUserOrder(orderId, userId) {
  const order = await prisma.orders.findFirst({
    where: { id: orderId, userId },
    include: orderInclude,
  });

  if (!order) {
    throw notFound("Order not found");
  }
  return toOrderDto(order);
}

export async function getOrder(orderId) {
  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });

  if (!order) {
    throw notFound("Order not found");
  }
  return toOrderDto(order);
}
