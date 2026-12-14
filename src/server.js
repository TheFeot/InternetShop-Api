import app from "./app.js";
import { assertRequiredEnv, config } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { checkDatabase } from "./services/healthService.js";

assertRequiredEnv();

if (!(await checkDatabase())) {
  console.error("Не удалось подключиться к PostgreSQL, проверьте DATABASE_URL");
  process.exit(1);
}
console.log("Подключение к PostgreSQL успешно");

const server = app.listen(config.port, () => {
  console.log(`Сервер запущен: http://localhost:${config.port}`);
});

// systemd и Render останавливают процесс сигналом SIGTERM
async function shutdown(signal) {
  console.log(`${signal}: останавливаем сервер`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
