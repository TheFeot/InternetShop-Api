import { listCategories } from "../services/categoryService.js";

export async function getCategories(req, res, next) {
  try {
    res.json(await listCategories());
  } catch (error) {
    next(error);
  }
}
