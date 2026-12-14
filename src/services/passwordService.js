import * as argon2 from "argon2";

// argon2id — современная замена bcrypt, соль генерируется автоматически
export function hashPassword(password) {
  return argon2.hash(password);
}

export async function verifyPassword(passwordHash, password) {
  try {
    return await argon2.verify(passwordHash, password);
  } catch {
    // Повреждённый хеш не должен давать 500 при входе
    return false;
  }
}
