# JobTrack

A full-stack job application tracker built with the MERN stack (MongoDB, Express.js, React, Node.js).

Job hunting means juggling dozens of applications across different companies, stages and deadlines, and spreadsheets get messy fast. JobTrack keeps every application, its current stage, and your notes in one searchable place, with a live count of where you stand.

> **Screenshots / demo:** _add screenshots to `docs/` and link them here (see [Screenshots](#screenshots))._

## Features

- Add, view, edit and delete job applications (company, role, location, job URL, applied date, notes)
- Track each application through a pipeline: **Wishlist → Applied → Interview → Offer / Rejected**
- Change an application's status inline, straight from the list
- Dashboard counters per status that double as one-click filters
- Debounced search across company and role
- Server-side validation with clear, field-level error messages shown in the UI
- Consistent JSON error responses and a friendly message when the API is unreachable
- Responsive layout for desktop and mobile

## Technologies used

| Layer    | Tech                                             |
| -------- | ------------------------------------------------ |
| Database | MongoDB, Mongoose ODM                            |
| Backend  | Node.js, Express.js, CORS, dotenv                |
| Frontend | React 18, Vite, plain CSS                        |
| Testing  | Jest, Supertest, mongodb-memory-server           |

## Architecture

```
jobtrack/
├── server/
│   ├── src/
│   │   ├── config/db.js                   # Mongo connection
│   │   ├── models/Application.js          # Schema + validation rules
│   │   ├── controllers/applicationController.js  # Request handling / business logic
│   │   ├── routes/applicationRoutes.js    # Route definitions
│   │   ├── middleware/errorHandler.js     # 404 + centralised error mapping
│   │   ├── app.js                         # Express app (importable for tests)
│   │   └── server.js                      # Entry point: connect DB, then listen
│   └── tests/applications.test.js         # API integration tests
└── client/
    └── src/
        ├── api/applications.js            # fetch wrapper, one function per endpoint
        ├── components/                    # ApplicationForm, ApplicationList, StatsBar
        └── App.jsx                        # State, data loading, wiring
```

Design decisions worth knowing:

- **`app.js` is separate from `server.js`**, so tests import the app without opening a port or a DB connection.
- **One error handler** maps Mongoose validation errors, bad ObjectIds and malformed JSON to `400`, unknown ids to `404`, and anything else to a generic `500` that never leaks internals.
- **Whitelisted writes**: controllers only accept known fields, so a client cannot overwrite `_id` or timestamps.
- **Search input is regex-escaped**, so characters like `.*` are matched literally rather than as a pattern.
- **Vite dev proxy** forwards `/api` to Express, so the browser never needs CORS in development.

## API

Base path: `/api`

| Method | Endpoint                  | Description                                          |
| ------ | ------------------------- | ---------------------------------------------------- |
| GET    | `/health`                 | Health check                                         |
| GET    | `/applications`           | List (newest first). Query: `status`, `search`       |
| GET    | `/applications/stats`     | `{ total, byStatus: { Wishlist, Applied, ... } }`    |
| GET    | `/applications/:id`       | Fetch one                                            |
| POST   | `/applications`           | Create. `company` and `role` required                |
| PUT    | `/applications/:id`       | Partial update (validators run)                      |
| DELETE | `/applications/:id`       | Delete (`204`)                                       |

Errors always look like `{ "error": "message", "details": ["optional", "field messages"] }`.

## Setup and installation

**Prerequisites:** Node.js 18+ and a MongoDB instance (local install, Docker, or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
cd jobtrack
npm run install:all

cp server/.env.example server/.env
# edit server/.env if your MongoDB is not at mongodb://127.0.0.1:27017/jobtrack
```

Quick local MongoDB via Docker, if you don't have one:

```bash
docker run -d --name jobtrack-mongo -p 27017:27017 mongo:7
```

## Running the application

Use two terminals from the project root:

```bash
npm run server   # API on http://localhost:5000
npm run client   # UI on  http://localhost:5173
```

Open http://localhost:5173.

## Testing

```bash
npm test
```

The suite (Jest + Supertest) covers create/read/update/delete, validation failures, status filtering, safe search, malformed ids and JSON, the stats endpoint, and 404 handling, and checks the database state after writes.

By default it starts an in-memory MongoDB (downloads a `mongod` binary on first run). To run against your own throwaway database instead:

```bash
MONGO_URI_TEST=mongodb://127.0.0.1:27017/jobtrack_test npm test
```

> The tests clear the `applications` collection after each test, so never point `MONGO_URI_TEST` at real data.

## Known limitations

- No authentication: it is a single-user app and all data is shared
- No pagination; the list endpoint returns everything (fine for hundreds of records, not thousands)
- Search is a case-insensitive regex scan rather than a text index
- No frontend automated tests; the UI was checked manually
- Dates are stored in UTC, so the displayed "applied on" date can shift by a day in some timezones

## Screenshots

![Dashboard](docs/dashboard.png)
![Validation error](docs/validation-error.png)
![Code0 chat](docs/code0-chat.png)

## AI development experience: Code0

I used the Code0 (CodeZero) VS Code extension with its Code-Zero agent and a free OpenRouter model. I asked it to read and explain code, write tests, review the server for security problems, and do a refactor. I reviewed every change with `git diff` and ran the tests and the app myself before committing. Its answers were mostly useful, but it overrated some risks and made some edits I had to check carefully (details below).

### Task 1: Understanding the existing code
- **What I asked:** To read `ApplicationForm.jsx` and the API test file and explain them.
- **How it helped:** It summarised the form (required fields, URL check, Cancel only in edit mode, form clears after add) and the test suite (CRUD, validation, search, stats, 404s).
- **What I verified:** I compared both summaries with the code. They were accurate.
- **Outcome:** Confirmed my understanding of how the form and tests fit together. No code changed.

### Task 2: Edge-case API tests
- **What I asked:** To add tests for a whitespace-only company, notes over 1000 characters, an empty search string and an empty update body.
- **How it helped:** It planned the change, wrote four tests in the existing style and ran the suite (22 tests became 26).
- **What I verified:** I worked out the expected status codes first, read the diff, and ran `npm test` myself. My first run failed with 26 timeouts because the in-memory MongoDB started slowly, so I added `testTimeout` to the Jest config. All 26 pass.
- **Outcome:** Committed in `test: add edge-case tests...`.

### Task 3: Security review
- **What I asked:** A review of `server/src` for security issues, ranked by severity.
- **How it helped:** It quickly listed candidates, including two real gaps: no `helmet` security headers and no rate limiting.
- **What I verified:** I checked each finding against the code. It rated CORS and regex search as high severity, but the CORS fallback is only the local dev origin and search input is regex-escaped (a test covers `.*`). It also missed that the 100kb JSON body limit already exists.
- **Outcome:** [Write what you kept. For example: "I kept the helmet and search-length-limit changes after reviewing the diff; rate limiting is listed as a known limitation."]

### Task 4: Refactor data loading into a custom hook
- **What I asked:** To move the data-loading state and effects from `App.jsx` into `useApplications`.
- **How it helped:** It created `client/src/hooks/useApplications.js` and simplified `App.jsx` without changing behaviour.
- **What I verified:** I read the diff, confirmed the production build still succeeds, and manually tested add, edit, status change, delete, search and filtering in the browser.
- **Outcome:** Committed in `refactor: extract data loading into useApplications hook`.

### Lessons
- Code0 sometimes edited files I had not asked it to change (the security review also modified server files), so I reviewed every diff before committing and used `Normal` or `Planned` mode for code changes afterwards.
- AI severity ratings need checking against the real code.
