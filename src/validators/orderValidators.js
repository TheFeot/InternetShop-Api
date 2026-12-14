import { body, checkExact, param } from "express-validator";

export const createOrderValidation = [
  body("items")
    .isArray({ min: 1, max: 50 })
    .withMessage("items must contain 1..50 positions"),
  body("items.*.productId")
    .isInt({ min: 1 })
    .withMessage("productId must be positive integer")
    .toInt(),
  body("items.*.quantity")
    .isInt({ min: 1, max: 100 })
    .withMessage("quantity must be 1..100")
    .toInt(),
  checkExact([], { locations: ["body"], message: "Unknown field" }),
];

export const orderIdValidation = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("id must be a positive integer")
    .toInt(),
];
