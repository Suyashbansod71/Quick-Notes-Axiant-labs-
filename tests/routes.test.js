const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");

let app;
let notesStore;
let server;
let baseUrl;

const jsonHeaders = {
  "Content-Type": "application/json"
};

const apiCall = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, options);
  const rawBody = await response.text();

  let body = null;
  if (rawBody) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      body = rawBody;
    }
  }

  return {
    status: response.status,
    body
  };
};

const loginAndGetToken = async (userId) => {
  const result = await apiCall("/auth/mock-login", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ userId })
  });

  assert.equal(result.status, 200);
  assert.equal(typeof result.body.token, "string");
  return result.body.token;
};

const createNoteForUser = async (token, payload) => {
  return apiCall("/notes", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
};

test.before(async () => {
  app = require("../dist/app").default;
  notesStore = require("../dist/data/notesStore").notesStore;

  server = app.listen(0);
  await once(server, "listening");

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Unable to resolve test server address");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

test.beforeEach(() => {
  notesStore.clear();
});

test("GET /health returns ok status payload", async () => {
  const result = await apiCall("/health");

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { status: "ok" });
});

test("POST /auth/mock-login returns token and validates userId", async () => {
  const success = await apiCall("/auth/mock-login", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ userId: "user-123" })
  });

  assert.equal(success.status, 200);
  assert.equal(typeof success.body.token, "string");

  const invalid = await apiCall("/auth/mock-login", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ userId: "   " })
  });

  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body, { error: "userId is required" });
});

test("/notes routes require authentication", async () => {
  const result = await apiCall("/notes");

  assert.equal(result.status, 401);
  assert.equal(typeof result.body.error, "string");
});

test("POST /notes creates a note and enforces validation", async () => {
  const token = await loginAndGetToken("user-1");

  const success = await createNoteForUser(token, {
    title: "My Note",
    body: "hello"
  });

  assert.equal(success.status, 201);
  assert.equal(success.body.title, "My Note");
  assert.equal(success.body.ownerId, "user-1");

  const invalid = await createNoteForUser(token, {
    title: "   "
  });

  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body, { error: "title cannot be empty" });
});

test("GET /notes returns only user notes sorted newest first", async () => {
  const userToken = await loginAndGetToken("user-1");
  const otherToken = await loginAndGetToken("user-2");

  const first = await createNoteForUser(userToken, {
    title: "Older note"
  });
  assert.equal(first.status, 201);

  await new Promise((resolve) => setTimeout(resolve, 5));

  const second = await createNoteForUser(userToken, {
    title: "Newer note"
  });
  assert.equal(second.status, 201);

  const other = await createNoteForUser(otherToken, {
    title: "Another user note"
  });
  assert.equal(other.status, 201);

  const list = await apiCall("/notes", {
    headers: {
      Authorization: `Bearer ${userToken}`
    }
  });

  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  assert.equal(list.body[0].title, "Newer note");
  assert.equal(list.body[1].title, "Older note");
  assert.ok(list.body.every((note) => note.ownerId === "user-1"));
});

test("PATCH /notes/:id returns 400 when no valid fields are provided", async () => {
  const token = await loginAndGetToken("user-1");
  const created = await createNoteForUser(token, { title: "Patch me" });

  const result = await apiCall(`/notes/${created.body.id}`, {
    method: "PATCH",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({})
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, { error: "No valid fields provided for update" });
});

test("PATCH /notes/:id returns 404 when note is not found", async () => {
  const token = await loginAndGetToken("user-1");

  const result = await apiCall("/notes/non-existent-id", {
    method: "PATCH",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ title: "Updated" })
  });

  assert.equal(result.status, 404);
  assert.deepEqual(result.body, { error: "Note not found" });
});

test("PATCH /notes/:id returns 403 for non-owner and 200 for owner", async () => {
  const ownerToken = await loginAndGetToken("owner-id");
  const attackerToken = await loginAndGetToken("attacker-id");

  const created = await createNoteForUser(ownerToken, { title: "Owner note" });

  const forbidden = await apiCall(`/notes/${created.body.id}`, {
    method: "PATCH",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${attackerToken}`
    },
    body: JSON.stringify({ title: "Hacked" })
  });

  assert.equal(forbidden.status, 403);
  assert.deepEqual(forbidden.body, { error: "Forbidden" });

  const allowed = await apiCall(`/notes/${created.body.id}`, {
    method: "PATCH",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${ownerToken}`
    },
    body: JSON.stringify({ title: "Updated safely" })
  });

  assert.equal(allowed.status, 200);
  assert.equal(allowed.body.title, "Updated safely");
});

test("DELETE /notes/:id returns 403, 404, and 204 in correct scenarios", async () => {
  const ownerToken = await loginAndGetToken("owner-id");
  const otherToken = await loginAndGetToken("other-id");

  const created = await createNoteForUser(ownerToken, { title: "Delete me" });

  const forbidden = await apiCall(`/notes/${created.body.id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${otherToken}`
    }
  });

  assert.equal(forbidden.status, 403);
  assert.deepEqual(forbidden.body, { error: "Forbidden" });

  const success = await apiCall(`/notes/${created.body.id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${ownerToken}`
    }
  });

  assert.equal(success.status, 204);
  assert.equal(success.body, null);

  const notFound = await apiCall(`/notes/${created.body.id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${ownerToken}`
    }
  });

  assert.equal(notFound.status, 404);
  assert.deepEqual(notFound.body, { error: "Note not found" });
});
