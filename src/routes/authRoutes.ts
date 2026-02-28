import { Router } from "express";
import { mockLogin } from "../controllers/authController";

const authRouter = Router();

authRouter.post("/mock-login", mockLogin);

export default authRouter;
