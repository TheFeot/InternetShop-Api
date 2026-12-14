import { api, bearer, cleanupTestData, closeConnections, createUser } from "./helpers.js";

const email = `itest-register-${Date.now()}@example.com`;
const credentials = { name: "Itest Newbie", email, password: "Password123!" };

beforeAll(cleanupTestData);
afterAll(closeConnections);

describe("POST /api/auth/register", () => {
  test("201: создаёт пользователя с ролью user и без хеша пароля", async () => {
    const response = await api().post("/api/auth/register").send(credentials);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ email, role: "user" });
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
  });

  test("409: повторная регистрация с тем же email", async () => {
    const response = await api().post("/api/auth/register").send(credentials);

    expect(response.status).toBe(409);
  });

  test("400: слишком короткий пароль и неверный email", async () => {
    const response = await api()
      .post("/api/auth/register")
      .send({ name: "Itest Bad", email: "not-an-email", password: "123" });

    expect(response.status).toBe(400);
    expect(response.body.details.length).toBeGreaterThanOrEqual(2);
  });

  test("400: поле role в запросе отклоняется (нельзя стать админом)", async () => {
    const response = await api()
      .post("/api/auth/register")
      .send({ ...credentials, email: `itest-role-${Date.now()}@example.com`, role: "admin" });

    expect(response.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  test("200: возвращает токен и пользователя", async () => {
    const response = await api()
      .post("/api/auth/login")
      .send({ email, password: credentials.password });

    expect(response.status).toBe(200);
    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user.email).toBe(email);
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash/);
  });

  test("401: неверный пароль", async () => {
    const response = await api()
      .post("/api/auth/login")
      .send({ email, password: "wrong-password" });

    expect(response.status).toBe(401);
  });

  test("400: отсутствует пароль", async () => {
    const response = await api().post("/api/auth/login").send({ email });

    expect(response.status).toBe(400);
  });
});

describe("GET /api/auth/me", () => {
  test("401: без токена", async () => {
    const response = await api().get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  test("401: с неверным токеном", async () => {
    const response = await api().get("/api/auth/me").set(bearer("garbage.token.value"));

    expect(response.status).toBe(401);
  });

  test("200: с корректным токеном возвращает профиль", async () => {
    const { token, user } = await createUser("user");

    const response = await api().get("/api/auth/me").set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: user.id, role: "user" });
  });
});
