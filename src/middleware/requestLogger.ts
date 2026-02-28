import { NextFunction, Request, Response } from "express";

export const requestLogger = (request: Request, response: Response, next: NextFunction): void => {
  response.on("finish", () => {
    console.log(`${request.method} ${request.path} ${response.statusCode}`);
  });

  next();
};
