import * as orderService from "../services/orderService.js";

export async function createOrderController(req, res, next) {
  try {
    const order = await orderService.createOrder(
      req.user.id,
      req.validated.items,
    );
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    res.json(await orderService.listUserOrders(req.user.id));
  } catch (error) {
    next(error);
  }
}

export async function getMyOrder(req, res, next) {
  try {
    res.json(await orderService.getUserOrder(req.validated.id, req.user.id));
  } catch (error) {
    next(error);
  }
}

export async function getOrderById(req, res, next) {
  try {
    res.json(await orderService.getOrder(req.validated.id));
  } catch (error) {
    next(error);
  }
}
