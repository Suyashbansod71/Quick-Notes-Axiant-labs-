# Quick Notes API

A modular Node.js + TypeScript + Express API with mock auth and in-memory note storage.

## Run Locally

### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
`.env` is already included. If needed, copy from:
```bash
cp .env.example .env
```

Default values:
```env
PORT=3000
TEST_USER_ID=user-123
TEST_TOKEN=bW9jay10b2tlbjp1c2VyLTEyMw
```

### 3) Start server
```bash
npm run start
```

Server runs at: `http://localhost:3000`

### Optional scripts
```bash
npm run dev    # hot-reload development
npm run build  # compile TypeScript
npm test       # run route tests
```

## Example Requests (6)

### 1) Extra: Health check
```bash
curl -X GET http://localhost:3000/health
```

### 2) Login (mock token)
```bash
curl -X POST http://localhost:3000/auth/mock-login \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-123"}'
```

Expected response contains:
```json
{ "token": "..." }
```

### 3) Create note
```bash
TOKEN="bW9jay10b2tlbjp1c2VyLTEyMw"

curl -X POST http://localhost:3000/notes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My first note","body":"Created via curl"}'
```

### 4) List my notes
```bash
curl -X GET http://localhost:3000/notes \
  -H "Authorization: Bearer $TOKEN"
```

### 5) Update note (partial)
Replace `<NOTE_ID>` with an ID returned by create/list.

```bash
curl -X PATCH http://localhost:3000/notes/<NOTE_ID> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated title"}'
```

### 6) Delete note
```bash
curl -X DELETE http://localhost:3000/notes/<NOTE_ID> \
  -H "Authorization: Bearer $TOKEN"
```

## API Notes
- All note routes require `Authorization: Bearer <token>`.
- Notes are scoped to the authenticated user.
- Error format is always:
```json
{ "error": "message" }
```
