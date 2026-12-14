import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

export function createAccessToken(user) {
  return jwt.sign({ role: user.role }, config.jwt.secret, {
    algorithm: "HS256",
    subject: String(user.id),
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    expiresIn: config.jwt.expiresIn,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.secret, {
    algorithms: ["HS256"],
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}
