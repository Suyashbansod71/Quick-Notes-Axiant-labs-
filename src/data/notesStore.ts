import { Note } from "../types/note";

const notes: Note[] = [];

export const notesStore = {
  getAll: (): Note[] => [...notes],
  getByOwner: (ownerId: string): Note[] => notes.filter((note) => note.ownerId === ownerId),
  clear: (): void => {
    notes.length = 0;
  },
  add: (note: Note): void => {
    notes.push(note);
  },
  findById: (id: string): Note | undefined => notes.find((note) => note.id === id),
  removeById: (id: string): boolean => {
    const targetIndex = notes.findIndex((note) => note.id === id);

    if (targetIndex === -1) {
      return false;
    }

    notes.splice(targetIndex, 1);
    return true;
  }
};
