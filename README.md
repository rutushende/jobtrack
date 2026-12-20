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

_Add 2 to 3 screenshots (dashboard with data, add/edit form, validation error) in `docs/` and link them:_

```md
![Dashboard](docs/dashboard.png)
```

## AI development experience: Code0

> **Fill this section in from your own experience.** Evaluators check both what the tool did and what you verified yourself, so write only what really happened, in your own words. Delete the guidance in italics once done.

*Summary paragraph: how you used Code0 overall (understanding the codebase, generating boilerplate, debugging, refactoring, test writing) and where it helped or fell short.*

### Task 1: _title_
- **What I asked Code0:** _the prompt or goal_
- **How it helped:** _what it produced or explained_
- **What I verified independently:** _tests you ran, behaviour you checked by hand, code you read and changed_
- **Outcome:** _what shipped_

### Task 2: _title_
_(same four points)_

### Task 3: _title_
_(same four points)_

_(Add Tasks 4 and 5 if you used it that much. Three to five is the requirement.)_

Ideas of where Code0 fits naturally in this codebase, if you want to use it for real: reviewing the Mongoose schema and error handler, generating extra edge-case tests for the controller, debugging a failing test, refactoring the `App.jsx` data loading into a custom hook, or adding pagination.
