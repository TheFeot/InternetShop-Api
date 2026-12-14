import { rateLimit } from "express-rate-limit";
import { config } from "../config/env.js";

function createLimiter({ windowMs, limit, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.rateLimitDisabled,
    message: { error: "Too many requests, please try again later" },
    ...options,
  });
}

// Общий лимит на весь API
export const apiLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 300 });

// Вход: считаем только неудачные попытки, чтобы защититься от подбора пароля
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

// Регистрация: ограничиваем создание аккаунтов с одного адреса
export const registerLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
});
