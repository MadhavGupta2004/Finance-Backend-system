import jwt from "jsonwebtoken";
import { config } from "../config.js";

export function signToken(userId, role) {
  return jwt.sign({ sub: String(userId), role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}
