import jwt from "jsonwebtoken";
import {
  createAccessToken,
  verifyAccessToken,
} from "../../src/services/tokenService.js";

const user = { id: 42, role: "admin" };

describe("tokenService", () => {
  test("токен содержит id пользователя в sub и роль", () => {
    const payload = verifyAccessToken(createAccessToken(user));
    expect(payload.sub).toBe("42");
    expect(payload.role).toBe("admin");
  });

  test("в токен не попадают пароль и email", () => {
    const token = createAccessToken({
      ...user,
      email: "a@b.c",
      passwordHash: "hash",
    });
    const payload = jwt.decode(token);
    expect(payload).not.toHaveProperty("email");
    expect(payload).not.toHaveProperty("passwordHash");
  });

  test("токен, подписанный другим секретом, отклоняется", () => {
    const forged = jwt.sign({ role: "admin" }, "another-secret", {
      subject: "1",
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
    });
    expect(() => verifyAccessToken(forged)).toThrow();
  });

  test("просроченный токен отклоняется", () => {
    const expired = jwt.sign({ role: "user" }, process.env.JWT_SECRET, {
      subject: "1",
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      expiresIn: -10,
    });
    expect(() => verifyAccessToken(expired)).toThrow(/expired/);
  });

  test("токен для другой аудитории отклоняется", () => {
    const wrongAudience = jwt.sign({ role: "user" }, process.env.JWT_SECRET, {
      subject: "1",
      issuer: process.env.JWT_ISSUER,
      audience: "someone-else",
    });
    expect(() => verifyAccessToken(wrongAudience)).toThrow();
  });
});
