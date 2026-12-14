// Значения по умолчанию для тестов: реальные секреты и .env не нужны.
process.env.NODE_ENV = "test";
process.env.RATE_LIMIT_DISABLED = "true";
process.env.JWT_SECRET ??= "test-secret-test-secret-test-secret-123";
process.env.JWT_EXPIRES_IN ??= "15m";
process.env.JWT_ISSUER ??= "express-shop";
process.env.JWT_AUDIENCE ??= "express-shop-api";
process.env.UPLOAD_DIR = "storage/test-uploads";

// Интеграционные тесты можно направить на отдельную базу
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
