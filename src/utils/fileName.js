import { randomUUID } from "node:crypto";

const extensionByMime = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export const allowedImageMimeTypes = Object.keys(extensionByMime);

// Имя файла полностью генерирует сервер: имя от клиента не используется никогда
export function createImageFilename(mimetype) {
  return `${randomUUID()}${extensionByMime[mimetype] ?? ".bin"}`;
}
