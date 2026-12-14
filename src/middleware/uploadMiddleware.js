import multer from "multer";
import { mkdir } from "node:fs/promises";
import { config } from "../config/env.js";
import { badRequest } from "../utils/httpError.js";
import {
  allowedImageMimeTypes,
  createImageFilename,
} from "../utils/fileName.js";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  // Папка создаётся при загрузке: она могла быть удалена или не существовать на новом сервере
  destination(req, file, callback) {
    mkdir(config.uploadDir, { recursive: true })
      .then(() => callback(null, config.uploadDir))
      .catch(callback);
  },
  filename(req, file, callback) {
    callback(null, createImageFilename(file.mimetype));
  },
});

function fileFilter(req, file, callback) {
  if (!allowedImageMimeTypes.includes(file.mimetype)) {
    return callback(badRequest("Unsupported file type"));
  }
  callback(null, true);
}

export const uploadProductImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
});
