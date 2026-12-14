import { Router } from "express";
import {
  getCurrentUser,
  login,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimiters.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import {
  loginValidation,
  registerValidation,
} from "../validators/authValidators.js";

const router = Router();

router.post(
  "/register",
  registerLimiter,
  registerValidation,
  validateRequest,
  register,
);
router.post("/login", loginLimiter, loginValidation, validateRequest, login);
router.get("/me", requireAuth, getCurrentUser);

export default router;
