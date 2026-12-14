import { jest } from "@jest/globals";

const prismaMock = {
  users: { findUnique: jest.fn(), create: jest.fn() },
};
jest.unstable_mockModule("../../src/config/prisma.js", () => ({
  prisma: prismaMock,
}));

const { registerUser, authenticateUser, getUserById } = await import(
  "../../src/services/authService.js"
);
const { hashPassword } = await import("../../src/services/passwordService.js");

beforeEach(() => jest.resetAllMocks());

describe("registerUser", () => {
  const input = { name: "Ann", email: "ann@example.com", password: "password1" };

  test("занятый email даёт 409", async () => {
    prismaMock.users.findUnique.mockResolvedValue({ id: 1 });

    await expect(registerUser(input)).rejects.toMatchObject({
      status: 409,
      message: "Email already registered",
    });
    expect(prismaMock.users.create).not.toHaveBeenCalled();
  });

  test("в базу пишется хеш, а не пароль", async () => {
    prismaMock.users.findUnique.mockResolvedValue(null);
    prismaMock.users.create.mockResolvedValue({ id: 5 });

    await registerUser(input);

    const { data } = prismaMock.users.create.mock.calls[0][0];
    expect(data.passwordHash).toMatch(/^\$argon2/);
    expect(data).not.toHaveProperty("password");
  });

  test("роль не передаётся из запроса, а хеш не возвращается", async () => {
    prismaMock.users.findUnique.mockResolvedValue(null);
    prismaMock.users.create.mockResolvedValue({ id: 5 });

    await registerUser({ ...input, role: "admin" });

    const args = prismaMock.users.create.mock.calls[0][0];
    expect(args.data).not.toHaveProperty("role");
    expect(args.select).not.toHaveProperty("passwordHash");
  });
});

describe("authenticateUser", () => {
  test("неизвестный email даёт 401", async () => {
    prismaMock.users.findUnique.mockResolvedValue(null);

    await expect(authenticateUser("no@example.com", "x")).rejects.toMatchObject(
      { status: 401 },
    );
  });

  test("неверный пароль даёт 401", async () => {
    prismaMock.users.findUnique.mockResolvedValue({
      id: 1,
      passwordHash: await hashPassword("right-password"),
    });

    await expect(
      authenticateUser("a@example.com", "wrong-password"),
    ).rejects.toMatchObject({ status: 401 });
  });

  test("при успехе возвращаются только публичные поля", async () => {
    prismaMock.users.findUnique.mockResolvedValue({
      id: 1,
      name: "Ann",
      email: "a@example.com",
      role: "user",
      passwordHash: await hashPassword("right-password"),
    });

    const user = await authenticateUser("a@example.com", "right-password");

    expect(user).toEqual({
      id: 1,
      name: "Ann",
      email: "a@example.com",
      role: "user",
    });
  });
});

describe("getUserById", () => {
  test("несуществующий пользователь даёт 401", async () => {
    prismaMock.users.findUnique.mockResolvedValue(null);
    await expect(getUserById(99)).rejects.toMatchObject({ status: 401 });
  });
});
