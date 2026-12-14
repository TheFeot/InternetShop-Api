import {
  api,
  bearer,
  cleanupTestData,
  closeConnections,
  createCategory,
  createProduct,
  createUser,
} from "./helpers.js";

let admin;
let alice;
let bob;
let laptop;
let mouse;
let soldOut;

beforeAll(async () => {
  await cleanupTestData();
  [admin, alice, bob] = await Promise.all([
    createUser("admin"),
    createUser("user"),
    createUser("user"),
  ]);
  const category = await createCategory();
  laptop = await createProduct(category.id, { price: 400000 });
  mouse = await createProduct(category.id, { price: 12000 });
  soldOut = await createProduct(category.id, { inStock: false });
});
afterAll(closeConnections);

describe("POST /api/orders", () => {
  test("401: без токена", async () => {
    const response = await api()
      .post("/api/orders")
      .send({ items: [{ productId: laptop.id, quantity: 1 }] });

    expect(response.status).toBe(401);
  });

  test("400: пустая корзина", async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({ items: [] });

    expect(response.status).toBe(400);
  });

  test("400: количество должно быть положительным", async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({ items: [{ productId: laptop.id, quantity: 0 }] });

    expect(response.status).toBe(400);
  });

  test("404: товара не существует", async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({ items: [{ productId: 99999999, quantity: 1 }] });

    expect(response.status).toBe(404);
  });

  test("409: товара нет в наличии", async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({ items: [{ productId: soldOut.id, quantity: 1 }] });

    expect(response.status).toBe(409);
  });

  test("201: заказ создаётся, цены фиксируются, повторы объединяются, хеша нет", async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({
        items: [
          { productId: laptop.id, quantity: 1 },
          { productId: mouse.id, quantity: 1 },
          { productId: mouse.id, quantity: 2 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("new");
    expect(response.body.items).toHaveLength(2);
    expect(response.body.total).toBe(400000 + 3 * 12000);
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
  });
});

describe("просмотр заказов", () => {
  let order;

  beforeAll(async () => {
    const response = await api()
      .post("/api/orders")
      .set(bearer(alice.token))
      .send({ items: [{ productId: mouse.id, quantity: 1 }] });
    order = response.body;
  });

  test("401: список заказов без токена", async () => {
    const response = await api().get("/api/orders/my");

    expect(response.status).toBe(401);
  });

  test("200: пользователь видит только свои заказы", async () => {
    const mine = await api().get("/api/orders/my").set(bearer(alice.token));
    const others = await api().get("/api/orders/my").set(bearer(bob.token));

    expect(mine.status).toBe(200);
    expect(mine.body.length).toBeGreaterThanOrEqual(2);
    expect(mine.body.every((item) => item.userId === alice.user.id)).toBe(true);
    expect(others.body).toEqual([]);
  });

  test("200: свой заказ по id", async () => {
    const response = await api().get(`/api/orders/my/${order.id}`).set(bearer(alice.token));

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(order.id);
  });

  test("404: чужой заказ через /my/:id не виден", async () => {
    const response = await api().get(`/api/orders/my/${order.id}`).set(bearer(bob.token));

    expect(response.status).toBe(404);
  });

  test("403: GET /api/orders/:id доступен только администратору", async () => {
    const response = await api().get(`/api/orders/${order.id}`).set(bearer(alice.token));

    expect(response.status).toBe(403);
  });

  test("200: администратор видит любой заказ", async () => {
    const response = await api().get(`/api/orders/${order.id}`).set(bearer(admin.token));

    expect(response.status).toBe(200);
    expect(response.body.userId).toBe(alice.user.id);
  });

  test("404: администратор запрашивает несуществующий заказ", async () => {
    const response = await api().get("/api/orders/99999999").set(bearer(admin.token));

    expect(response.status).toBe(404);
  });
});
