import { writeFile } from "node:fs/promises";
import {
  api,
  bearer,
  cleanupTestData,
  closeConnections,
  createCategory,
  createProduct,
  createUser,
} from "./helpers.js";

// Минимальный валидный PNG 1x1
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

let admin;
let customer;
let category;

beforeAll(async () => {
  await cleanupTestData();
  admin = await createUser("admin");
  customer = await createUser("user");
  category = await createCategory();
});
afterAll(closeConnections);

const newProduct = (overrides = {}) => ({
  name: "ITEST Keyboard",
  price: 25000,
  categoryId: category.id,
  description: "Тестовый товар",
  ...overrides,
});

describe("создание товара: POST /api/products", () => {
  test("401: без токена", async () => {
    const response = await api().post("/api/products").send(newProduct());

    expect(response.status).toBe(401);
  });

  test("403: обычный пользователь не может создавать товары", async () => {
    const response = await api()
      .post("/api/products")
      .set(bearer(customer.token))
      .send(newProduct());

    expect(response.status).toBe(403);
  });

  test("400: некорректная цена", async () => {
    const response = await api()
      .post("/api/products")
      .set(bearer(admin.token))
      .send(newProduct({ price: -5 }));

    expect(response.status).toBe(400);
  });

  test("400: несуществующая категория", async () => {
    const response = await api()
      .post("/api/products")
      .set(bearer(admin.token))
      .send(newProduct({ categoryId: 999999 }));

    expect(response.status).toBe(400);
  });

  test("201: администратор создаёт товар", async () => {
    const response = await api()
      .post("/api/products")
      .set(bearer(admin.token))
      .send(newProduct());

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: "ITEST Keyboard",
      price: 25000,
      inStock: true,
      imageUrl: null,
    });
  });
});

describe("чтение товаров: GET /api/products", () => {
  let product;

  beforeAll(async () => {
    product = await createProduct(category.id, {
      name: "ITEST Searchable Gadget",
      price: 5000,
    });
    await createProduct(category.id, {
      name: "ITEST Other Thing",
      price: 90000,
    });
  });

  test("200: список с пагинацией", async () => {
    const response = await api().get("/api/products?limit=2");

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeLessThanOrEqual(2);
    expect(response.body).toMatchObject({ page: 1, limit: 2 });
  });

  test("200: фильтр по категории и диапазону цены", async () => {
    const response = await api().get(
      `/api/products?categoryId=${category.id}&minPrice=1000&maxPrice=10000`,
    );

    expect(response.status).toBe(200);
    expect(response.body.items.map((item) => item.id)).toContain(product.id);
    expect(response.body.items.every((item) => item.price <= 10000)).toBe(true);
  });

  test("200: поиск по названию без учёта регистра", async () => {
    const response = await api().get("/api/products?search=itest searchable");

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].id).toBe(product.id);
  });

  test("400: некорректный параметр сортировки", async () => {
    const response = await api().get("/api/products?sort=random");

    expect(response.status).toBe(400);
  });

  test("200: карточка товара", async () => {
    const response = await api().get(`/api/products/${product.id}`);

    expect(response.status).toBe(200);
    expect(response.body.category.id).toBe(category.id);
  });

  test("404: товара не существует", async () => {
    const response = await api().get("/api/products/99999999");

    expect(response.status).toBe(404);
  });

  test("400: id не число", async () => {
    const response = await api().get("/api/products/abc");

    expect(response.status).toBe(400);
  });
});

describe("изменение и удаление товара", () => {
  let product;

  beforeEach(async () => {
    product = await createProduct(category.id);
  });

  test("403: PATCH от обычного пользователя", async () => {
    const response = await api()
      .patch(`/api/products/${product.id}`)
      .set(bearer(customer.token))
      .send({ price: 1 });

    expect(response.status).toBe(403);
  });

  test("200: PATCH меняет только переданные поля", async () => {
    const response = await api()
      .patch(`/api/products/${product.id}`)
      .set(bearer(admin.token))
      .send({ price: 777, inStock: false });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      price: 777,
      inStock: false,
      name: product.name,
    });
  });

  test("400: пустой PATCH и неизвестное поле", async () => {
    const empty = await api()
      .patch(`/api/products/${product.id}`)
      .set(bearer(admin.token))
      .send({});
    const unknown = await api()
      .patch(`/api/products/${product.id}`)
      .set(bearer(admin.token))
      .send({ hacked: true });

    expect(empty.status).toBe(400);
    expect(unknown.status).toBe(400);
  });

  test("404: PATCH несуществующего товара", async () => {
    const response = await api()
      .patch("/api/products/99999999")
      .set(bearer(admin.token))
      .send({ price: 1 });

    expect(response.status).toBe(404);
  });

  test("200: DELETE удаляет товар, повторный DELETE даёт 404", async () => {
    const first = await api()
      .delete(`/api/products/${product.id}`)
      .set(bearer(admin.token));
    const second = await api()
      .delete(`/api/products/${product.id}`)
      .set(bearer(admin.token));

    expect(first.status).toBe(200);
    expect(second.status).toBe(404);
  });
});

describe("изображения: POST /api/products/:id/image", () => {
  let product;

  beforeAll(async () => {
    product = await createProduct(category.id);
  });

  test("403: загружать изображения может только администратор", async () => {
    const response = await api()
      .post(`/api/products/${product.id}/image`)
      .set(bearer(customer.token))
      .attach("image", PNG, { filename: "a.png", contentType: "image/png" });

    expect(response.status).toBe(403);
  });

  test("400: файл неразрешённого типа", async () => {
    const response = await api()
      .post(`/api/products/${product.id}/image`)
      .set(bearer(admin.token))
      .attach("image", Buffer.from("hello"), {
        filename: "a.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(400);
  });

  test("400: расширение png, но содержимое не изображение", async () => {
    const response = await api()
      .post(`/api/products/${product.id}/image`)
      .set(bearer(admin.token))
      .attach("image", Buffer.from("<?php echo 1; ?>"), {
        filename: "evil.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(400);
  });

  test("413: файл больше 5 МБ", async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024 + 1)]);
    const response = await api()
      .post(`/api/products/${product.id}/image`)
      .set(bearer(admin.token))
      .attach("image", big, { filename: "big.png", contentType: "image/png" });

    expect(response.status).toBe(413);
  });

  test("404: у товара без изображения GET отдаёт 404", async () => {
    const response = await api().get(`/api/products/${product.id}/image`);

    expect(response.status).toBe(404);
  });

  test("200: загрузка PNG, имя файла генерирует сервер, изображение доступно", async () => {
    const upload = await api()
      .post(`/api/products/${product.id}/image`)
      .set(bearer(admin.token))
      .attach("image", PNG, {
        filename: "../../etc/passwd.png",
        contentType: "image/png",
      });

    expect(upload.status).toBe(200);
    expect(upload.body.product.imageUrl).toContain(
      `/api/products/${product.id}/image`,
    );
    expect(JSON.stringify(upload.body)).not.toContain("passwd");

    const image = await api().get(`/api/products/${product.id}/image`);
    expect(image.status).toBe(200);
    expect(image.headers["content-type"]).toBe("image/png");
  });
});
