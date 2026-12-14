import cors from "cors";
import express from "express";
import helmet from "helmet";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config/env.js";
import { getHealth } from "./controllers/healthController.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import productRoutes from "./routes/productRoutes.js";

const frontendDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../frontend",
);

const app = express();

// Приложение стоит за Nginx / прокси Render: берём настоящий IP клиента для rate limit
app.set("trust proxy", 1);

app.use(
  helmet({
    // Картинки товаров должен уметь загружать клиент с другого origin
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    // Пустой список = CORS выключен, клиент работает с того же origin
    origin: config.frontendOrigins.length > 0 ? config.frontendOrigins : false,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json({ limit: "100kb" }));

// Проверка состояния не должна попадать под rate limit
app.get("/api/health", getHealth);

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api", notFoundHandler);

app.use(express.static(frontendDir));
app.use(errorHandler);

export default app;
