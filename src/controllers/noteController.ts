import { randomUUID } from "crypto";
import { Request, Response } from "express";
import { notesStore } from "../data/notesStore";
import { Note, UpdateNoteInput } from "../types/note";

const MAX_TITLE_LENGTH = 80;
const MAX_BODY_LENGTH = 500;

const sendError = (response: Response, statusCode: number, message: string): void => {
  response.status(statusCode).json({ error: message });
};

const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const getRequestBody = (request: Request): Record<string, unknown> => {
  return isObject(request.body) ? request.body : {};
};

const readNoteId = (request: Request): string | null => {
  const rawId = request.params.id;

  if (Array.isArray(rawId)) {
    return rawId[0] ?? null;
  }

  return rawId ?? null;
};

const validateTitle = (title: unknown): { value?: string; error?: string } => {
  if (typeof title !== "string") {
    return { error: "title is required and must be a string" };
  }

  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    return { error: "title cannot be empty" };
  }

  if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    return { error: "title cannot exceed 80 characters" };
  }

  return { value: trimmedTitle };
};

const validateBody = (body: unknown): { value: string | undefined; error?: string } => {
  if (body === undefined) {
    return { value: undefined };
  }

  if (typeof body !== "string") {
    return { value: undefined, error: "body must be a string" };
  }

  if (body.length > MAX_BODY_LENGTH) {
    return { value: undefined, error: "body cannot exceed 500 characters" };
  }

  return { value: body };
};

const ensureOwnerCanMutate = (note: Note, userId: string, response: Response): boolean => {
  // Ownership check: only the creator of a note can update/delete it.
  if (note.ownerId !== userId) {
    sendError(response, 403, "Forbidden");
    return false;
  }

  return true;
};

const getAuthenticatedUserId = (request: Request, response: Response): string | null => {
  if (!request.userId) {
    sendError(response, 401, "Unauthorized");
    return null;
  }

  return request.userId;
};

export const createNote = (request: Request, response: Response): void => {
  const userId = getAuthenticatedUserId(request, response);

  if (!userId) {
    return;
  }

  const requestBody = getRequestBody(request);
  const titleValidation = validateTitle(requestBody.title);

  if (titleValidation.error) {
    sendError(response, 400, titleValidation.error);
    return;
  }

  const bodyValidation = validateBody(requestBody.body);

  if (bodyValidation.error) {
    sendError(response, 400, bodyValidation.error);
    return;
  }

  const now = new Date().toISOString();
  const note: Note = {
    id: randomUUID(),
    ownerId: userId,
    title: titleValidation.value as string,
    body: bodyValidation.value,
    createdAt: now,
    updatedAt: now
  };

  notesStore.add(note);
  response.status(201).json(note);
};

export const getNotes = (request: Request, response: Response): void => {
  const userId = getAuthenticatedUserId(request, response);

  if (!userId) {
    return;
  }

  const notes = notesStore
    .getByOwner(userId)
    .sort((firstNote, secondNote) => secondNote.createdAt.localeCompare(firstNote.createdAt));

  response.status(200).json(notes);
};

export const updateNote = (request: Request, response: Response): void => {
  const userId = getAuthenticatedUserId(request, response);

  if (!userId) {
    return;
  }

  const noteId = readNoteId(request);

  if (!noteId) {
    sendError(response, 404, "Note not found");
    return;
  }

  const note = notesStore.findById(noteId);

  if (!note) {
    sendError(response, 404, "Note not found");
    return;
  }

  if (!ensureOwnerCanMutate(note, userId, response)) {
    return;
  }

  const requestBody = getRequestBody(request);
  const updates: UpdateNoteInput = {};

  if (Object.prototype.hasOwnProperty.call(requestBody, "title")) {
    const titleValidation = validateTitle(requestBody.title);

    if (titleValidation.error) {
      sendError(response, 400, titleValidation.error);
      return;
    }

    updates.title = titleValidation.value;
  }

  if (Object.prototype.hasOwnProperty.call(requestBody, "body")) {
    const bodyValidation = validateBody(requestBody.body);

    if (bodyValidation.error) {
      sendError(response, 400, bodyValidation.error);
      return;
    }

    updates.body = bodyValidation.value;
  }

  if (Object.keys(updates).length === 0) {
    sendError(response, 400, "No valid fields provided for update");
    return;
  }

  if (updates.title !== undefined) {
    note.title = updates.title;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "body")) {
    note.body = updates.body;
  }

  note.updatedAt = new Date().toISOString();
  response.status(200).json(note);
};

export const deleteNote = (request: Request, response: Response): void => {
  const userId = getAuthenticatedUserId(request, response);

  if (!userId) {
    return;
  }

  const noteId = readNoteId(request);

  if (!noteId) {
    sendError(response, 404, "Note not found");
    return;
  }

  const note = notesStore.findById(noteId);

  if (!note) {
    sendError(response, 404, "Note not found");
    return;
  }

  if (!ensureOwnerCanMutate(note, userId, response)) {
    return;
  }

  notesStore.removeById(noteId);
  response.status(204).send();
};
