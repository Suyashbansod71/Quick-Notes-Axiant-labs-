import { NextFunction, Request, Response } from "express";
import { parseMockToken } from "../utils/token";

const unauthorized = (response: Response, message: string): void => {
  response.status(401).json({ error: message });
};

export const authenticate = (request: Request, response: Response, next: NextFunction): void => {
  const authorizationHeader = request.get("authorization");

  if (!authorizationHeader) {
    unauthorized(response, "Authorization header is required");
    return;
  }

  const [scheme, token] = authorizationHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    unauthorized(response, "Authorization must use Bearer token");
    return;
  }

  const userId = parseMockToken(token.trim());

  if (!userId) {
    unauthorized(response, "Invalid token");
    return;
  }

  request.userId = userId;
  next();
};
