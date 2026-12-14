import { body, checkExact } from "express-validator";

const email = body("email")
  .isString()
  .bail()
  .trim()
  .isEmail()
  .withMessage("email must be a valid email address")
  .isLength({ max: 150 })
  .customSanitizer((value) => value.toLowerCase());

export const registerValidation = [
  body("name")
    .isString()
    .withMessage("name must be a string")
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("name length must be 2..100"),
  email,
  body("password")
    .isString()
    .withMessage("password must be a string")
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage("password length must be 8..128"),
  checkExact([], { locations: ["body"], message: "Unknown field" }),
];

export const loginValidation = [
  email,
  body("password")
    .isString()
    .withMessage("password must be a string")
    .bail()
    .notEmpty()
    .withMessage("password is required")
    .isLength({ max: 128 })
    .withMessage("password is too long"),
  checkExact([], { locations: ["body"], message: "Unknown field" }),
];
