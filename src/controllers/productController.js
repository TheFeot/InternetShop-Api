import * as productService from "../services/productService.js";

export async function getProducts(req, res, next) {
  try {
    res.json(await productService.listProducts(req.validated));
  } catch (error) {
    next(error);
  }
}

export async function getProductById(req, res, next) {
  try {
    res.json(await productService.getProduct(req.validated.id));
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    res.status(201).json(await productService.createProduct(req.validated));
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const { id, ...changes } = req.validated;
    res.json(await productService.updateProduct(id, changes));
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    res.json(await productService.deleteProduct(req.validated.id));
  } catch (error) {
    next(error);
  }
}
