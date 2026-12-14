import { verifyAccessToken } from "../services/tokenService.js";
import { HttpError, unauthorized } from "../utils/httpError.js";

function getBearerToken(req) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  return scheme === "Bearer" && token ? token : null;
}

export function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return next(unauthorized("Authentication required"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch {
    next(unauthorized("Invalid or expired token"));
  }
}

export function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return next(unauthorized("Authentication required"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new HttpError(403, "Forbidden"));
    }
    next();
  };
}
