import { body, checkExact, param, query } from "express-validator";
import { badRequest } from "../utils/httpError.js";

const name = body("name")
  .isString()
  .withMessage("name must be a string")
  .bail()
  .trim()
  .isLength({ min: 2, max: 150 })
  .withMessage("name length must be 2..150");

const price = body("price")
  .isInt({ min: 1, max: 100000000 })
  .withMessage("price must be a positive integer")
  .toInt();

const categoryId = body("categoryId")
  .isInt({ min: 1 })
  .withMessage("categoryId must be a positive integer")
  .toInt();

const description = body("description")
  .optional({ values: "null" })
  .isString()
  .withMessage("description must be a string")
  .bail()
  .trim()
  .isLength({ max: 2000 })
  .withMessage("description is too long");

const inStock = body("inStock")
  .isBoolean()
  .withMessage("inStock must be boolean")
  .toBoolean();

const unknownFields = checkExact([], {
  locations: ["body"],
  message: "Unknown field",
});

export const productIdValidation = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("id must be a positive integer")
    .toInt(),
];

export const createProductValidation = [
  name,
  price,
  categoryId,
  description,
  inStock.optional(),
  unknownFields,
];

// Пустой PATCH не имеет смысла
function requireNonEmptyBody(req, res, next) {
  if (Object.keys(req.body ?? {}).length === 0) {
    return next(badRequest("At least one field is required"));
  }
  next();
}

export const updateProductValidation = [
  requireNonEmptyBody,
  ...productIdValidation,
  name.optional(),
  price.optional(),
  categoryId.optional(),
  description,
  inStock.optional(),
  unknownFields,
];

export const listProductsValidation = [
  query("categoryId").optional().isInt({ min: 1 }).toInt(),
  query("search").optional().isString().trim().isLength({ max: 100 }),
  query("minPrice").optional().isInt({ min: 0 }).toInt(),
  query("maxPrice").optional().isInt({ min: 0 }).toInt(),
  query("inStock").optional().isBoolean().toBoolean(),
  query("sort")
    .optional()
    .isIn(["newest", "price_asc", "price_desc", "name"])
    .withMessage("sort must be newest, price_asc, price_desc or name"),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
];
