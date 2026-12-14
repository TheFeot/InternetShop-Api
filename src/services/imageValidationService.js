import { open } from "node:fs/promises";

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// Определяет тип по первым байтам файла, а не по расширению и заголовку запроса
export function detectImageTypeFromBuffer(buffer) {
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "image/png";
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return isWebp ? "image/webp" : null;
}

export async function detectImageType(filePath) {
  const file = await open(filePath, "r");
  const buffer = Buffer.alloc(12);

  try {
    await file.read(buffer, 0, buffer.length, 0);
  } finally {
    await file.close();
  }

  return detectImageTypeFromBuffer(buffer);
}
