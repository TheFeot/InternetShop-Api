import {
  authenticateUser,
  getUserById,
  registerUser,
} from "../services/authService.js";
import { createAccessToken } from "../services/tokenService.js";

export async function register(req, res, next) {
  try {
    const user = await registerUser(req.validated);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated;
    const user = await authenticateUser(email, password);
    res.json({ user, accessToken: createAccessToken(user) });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    res.json({ user: await getUserById(req.user.id) });
  } catch (error) {
    next(error);
  }
}
