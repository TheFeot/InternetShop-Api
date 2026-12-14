import { Router } from "express";
import {
  createOrderController,
  getMyOrder,
  getMyOrders,
  getOrderById,
} from "../controllers/orderController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import {
  createOrderValidation,
  orderIdValidation,
} from "../validators/orderValidators.js";

const router = Router();

router.use(requireAuth);

router.post("/", createOrderValidation, validateRequest, createOrderController);
router.get("/my", getMyOrders);
router.get("/my/:id", orderIdValidation, validateRequest, getMyOrder);

// Чужие заказы может смотреть только администратор
router.get(
  "/:id",
  requireRole("admin"),
  orderIdValidation,
  validateRequest,
  getOrderById,
);

export default router;
