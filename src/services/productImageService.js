import { unlink } from "node:fs/promises";
import { basename, join } from "node:path";
import { config } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { badRequest, notFound } from "../utils/httpError.js";
import { detectImageType } from "./imageValidationService.js";
import { categorySelect, toProductDto } from "./productMapper.js";

function imagePath(fileName) {
  // basename защищает от выхода за пределы папки, даже если в БД окажется "../x"
  return join(config.uploadDir, basename(fileName));
}

export async function removeImageFile(fileName) {
  if (fileName) {
    await unlink(imagePath(fileName)).catch(() => {});
  }
}

export async function saveProductImage(productId, file) {
  try {
    const detectedType = await detectImageType(file.path);
    if (detectedType !== file.mimetype) {
      throw badRequest("File content does not match its image type");
    }

    const product = await prisma.products.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw notFound("Product not found");
    }

    const updated = await prisma.products.update({
      where: { id: productId },
      data: {
        imageName: file.filename,
        imageMime: detectedType,
        imageSize: file.size,
      },
      include: { category: categorySelect },
    });

    await removeImageFile(product.imageName);
    return toProductDto(updated);
  } catch (error) {
    await removeImageFile(file.filename);
    throw error;
  }
}

export async function getProductImage(productId) {
  const product = await prisma.products.findUnique({
    where: { id: productId },
    select: { imageName: true, imageMime: true },
  });

  if (!product?.imageName || !product.imageMime) {
    throw notFound("Image not found");
  }

  return { path: imagePath(product.imageName), mime: product.imageMime };
}
