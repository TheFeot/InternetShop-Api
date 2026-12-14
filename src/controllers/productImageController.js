import {
  getProductImage,
  saveProductImage,
} from "../services/productImageService.js";
import { badRequest } from "../utils/httpError.js";

export async function uploadProductImageController(req, res, next) {
  try {
    if (!req.file) {
      throw badRequest("Image file is required");
    }

    const product = await saveProductImage(req.validated.id, req.file);
    res.json({ message: "Image uploaded successfully", product });
  } catch (error) {
    next(error);
  }
}

export async function sendProductImage(req, res, next) {
  try {
    const image = await getProductImage(req.validated.id);
    res.type(image.mime);
    res.sendFile(image.path, (error) => error && next(error));
  } catch (error) {
    next(error);
  }
}
