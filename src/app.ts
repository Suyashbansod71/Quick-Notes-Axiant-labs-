import express from "express";
import authRouter from "./routes/authRoutes";
import healthRouter from "./routes/healthRoutes";
import notesRouter from "./routes/noteRoutes";
import { authenticate } from "./middleware/authenticate";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";

const app = express();

app.use(express.json());
app.use(requestLogger);

app.use(healthRouter);
app.use("/auth", authRouter);
app.use("/notes", authenticate, notesRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
