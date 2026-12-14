import "dotenv/config";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function parseList(value) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const config = {
  projectRoot,
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL,
  frontendOrigins: parseList(process.env.FRONTEND_ORIGIN),
  uploadDir: resolve(
    projectRoot,
    process.env.UPLOAD_DIR ?? "storage/product-images",
  ),
  rateLimitDisabled: process.env.RATE_LIMIT_DISABLED === "true",
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN ?? "15m",
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
  },
};

const requiredVariables = {
  DATABASE_URL: config.databaseUrl,
  JWT_SECRET: config.jwt.secret,
  JWT_ISSUER: config.jwt.issuer,
  JWT_AUDIENCE: config.jwt.audience,
};

// Вызывается при старте сервера: лучше упасть сразу, чем получить 500 при первом входе
export function assertRequiredEnv() {
  const missing = Object.entries(requiredVariables)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(`Не заданы переменные окружения: ${missing.join(", ")}`);
  }
}
