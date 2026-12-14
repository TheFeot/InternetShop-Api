import { Router } from "express";
import {
  sendProductImage,
  uploadProductImageController,
} from "../controllers/productImageController.js";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../controllers/productController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { uploadProductImage } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import {
  createProductValidation,
  listProductsValidation,
  productIdValidation,
  updateProductValidation,
} from "../validators/productValidators.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("admin")];

router.get("/", listProductsValidation, validateRequest, getProducts);
router.get("/:id", productIdValidation, validateRequest, getProductById);
router.get("/:id/image", productIdValidation, validateRequest, sendProductImage);

router.post("/", adminOnly, createProductValidation, validateRequest, createProduct);
router.patch("/:id", adminOnly, updateProductValidation, validateRequest, updateProduct);
router.delete("/:id", adminOnly, productIdValidation, validateRequest, deleteProduct);

// Права и id проверяем до того, как multer начнёт писать файл на диск
router.post(
  "/:id/image",
  adminOnly,
  productIdValidation,
  validateRequest,
  uploadProductImage.single("image"),
  uploadProductImageController,
);

export default router;
