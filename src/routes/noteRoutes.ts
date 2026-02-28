import { Router } from "express";
import { createNote, deleteNote, getNotes, updateNote } from "../controllers/noteController";

const notesRouter = Router();

notesRouter.post("/", createNote);
notesRouter.get("/", getNotes);
notesRouter.patch("/:id", updateNote);
notesRouter.delete("/:id", deleteNote);

export default notesRouter;
