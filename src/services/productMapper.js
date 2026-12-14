export const categorySelect = { select: { id: true, name: true, slug: true } };

// Скрываем служебные поля изображения и отдаём готовую ссылку на него
export function toProductDto(product) {
  const { imageName, imageMime, imageSize, ...rest } = product;
  return {
    ...rest,
    imageUrl: imageName
      ? `/api/products/${product.id}/image?v=${imageName.split(".")[0]}`
      : null,
  };
}
