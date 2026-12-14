import multer from "multer";
import { HttpError } from "../utils/httpError.js";

// Ошибки Prisma, которые не должны превращаться в 500
const prismaErrors = {
  P2002: [409, "Record already exists"],
  P2003: [409, "Record is referenced by other data"],
  P2025: [404, "Record not found"],
};

export function notFoundHandler(req, res) {
  res.status(404).json({ error: "Route not found" });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    return res
      .status(tooLarge ? 413 : 400)
      .json({ error: tooLarge ? "Image is too large" : "Upload failed" });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large" });
  }

  if (error.code in prismaErrors) {
    const [status, message] = prismaErrors[error.code];
    return res.status(status).json({ error: message });
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" });
}
