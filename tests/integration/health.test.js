import { api, closeConnections } from "./helpers.js";

afterAll(closeConnections);

describe("GET /api/health", () => {
  test("возвращает 200 и статус базы данных", async () => {
    const response = await api().get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: "ok", database: "up" });
  });

  test("неизвестный маршрут API возвращает 404 в JSON", async () => {
    const response = await api().get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Route not found");
  });

  test("заголовки безопасности Helmet включены", async () => {
    const response = await api().get("/api/health");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });
});
