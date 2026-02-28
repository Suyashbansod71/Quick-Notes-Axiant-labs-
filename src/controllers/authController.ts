import { Request, Response } from "express";
import { createMockToken } from "../utils/token";

export const mockLogin = (request: Request, response: Response): void => {
  const userIdInput = request.body?.userId;
  const userId = typeof userIdInput === "string" ? userIdInput.trim() : "";

  if (!userId) {
    response.status(400).json({ error: "userId is required" });
    return;
  }

  const token = createMockToken(userId);
  response.status(200).json({ token });
};
