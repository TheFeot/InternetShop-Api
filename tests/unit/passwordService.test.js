import {
  hashPassword,
  verifyPassword,
} from "../../src/services/passwordService.js";

describe("passwordService", () => {
  test("хеш не содержит исходный пароль", async () => {
    const hash = await hashPassword("secret-pass-1");
    expect(hash).not.toContain("secret-pass-1");
    expect(hash.startsWith("$argon2")).toBe(true);
  });

  test("один и тот же пароль даёт разные хеши (соль)", async () => {
    const [first, second] = await Promise.all([
      hashPassword("same-password"),
      hashPassword("same-password"),
    ]);
    expect(first).not.toBe(second);
  });

  test("верный пароль проходит проверку", async () => {
    const hash = await hashPassword("correct-horse");
    await expect(verifyPassword(hash, "correct-horse")).resolves.toBe(true);
  });

  test("неверный пароль не проходит проверку", async () => {
    const hash = await hashPassword("correct-horse");
    await expect(verifyPassword(hash, "wrong-horse")).resolves.toBe(false);
  });

  test("повреждённый хеш даёт false, а не исключение", async () => {
    await expect(verifyPassword("not-a-hash", "whatever")).resolves.toBe(false);
  });
});
