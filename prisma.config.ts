import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    // Не используем env(): иначе `prisma generate` падает, пока DATABASE_URL не задан (npm install до создания .env)
    url: process.env.DATABASE_URL,
  },
});
