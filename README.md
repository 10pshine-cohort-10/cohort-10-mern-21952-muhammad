# Notes App

Full-stack notes application: users sign up, log in, and create, edit and delete their own rich-text notes.

| Layer    | Tech                                                       |
| -------- | ---------------------------------------------------------- |
| Backend  | Node.js, Express 5, MySQL (`mysql2`), JWT auth, Pino       |
| Frontend | React 19, Vite, React Router, Quill rich-text editor       |
| Tests    | Mocha + Chai + Sinon + Supertest (backend), Jest + React Testing Library (frontend) |
| Quality  | ESLint with `eslint-plugin-sonarjs`, SonarQube             |

## Features

- **Authentication**: sign up, log in, log out. Passwords hashed with bcrypt, session JWT in an `httpOnly` cookie.
- **Notes**: create, edit and delete notes with a rich-text editor. Each user sees only their own notes.
- **Dashboard**: lists the user's notes with a plain-text preview and last-updated time.
- **Profile**: name, email, member-since date, note count and a logout button.
- **Logging**: every HTTP request/response, user activity (signup, login, note changes) and errors are logged with Pino.
- **Global error handling**: one Express error middleware turns every error into a JSON response with a safe message.

## Project structure

```
server/
  db/schema.sql            MySQL schema (users, notes)
  scripts/db-init.js       applies the schema
  src/
    app.js                 Express app: logging, JSON, cookies, routes, error handler
    config.js, logger.js, db.js, errors.js
    middleware/            requireAuth (JWT cookie), notFound + global error handler
    routes/                URL -> controller
    controllers/           input validation, HTTP responses
    services/              business logic (hashing, tokens, HTML sanitizing, activity logs)
    repositories/          SQL data access, every note query scoped by user_id
  test/                    Mocha tests per layer + API tests with Supertest
client/
  src/
    api.js                 fetch wrapper (cookies included, server error messages surfaced)
    AuthContext.jsx        current user, login/signup/logout
    App.jsx                routes, protected layout
    pages/                 AuthForm (login/signup), Dashboard, NoteEditor, Profile
    components/NoteCard.jsx
    __tests__/             Jest tests
```

## Prerequisites

- Node.js 20.6+ (uses `node --env-file`)
- MySQL 8 running locally

## Setup

1. Start MySQL. On Windows with the MySQL80 service (run PowerShell as Administrator):

   ```powershell
   Start-Service MySQL80
   ```

2. Configure the backend:

   ```bash
   cd server
   cp .env.example .env    # then set DB_USER, DB_PASSWORD and a long random JWT_SECRET
   npm install
   npm run db:init         # creates the database and tables
   ```

3. Install the frontend and root tooling:

   ```bash
   cd client && npm install
   cd .. && npm install
   ```

## Run

In two terminals:

```bash
cd server && npm run dev     # API on http://localhost:4000
cd client && npm run dev     # UI on  http://localhost:5173 (proxies /api to the API)
```

Open http://localhost:5173.

## API

All responses are JSON. Errors use `{ "error": { "message": "..." } }`.

| Method | Path               | Auth | Description                      |
| ------ | ------------------ | ---- | -------------------------------- |
| POST   | `/api/auth/signup` | -    | `{ name, email, password }`      |
| POST   | `/api/auth/login`  | -    | `{ email, password }`            |
| POST   | `/api/auth/logout` | -    | Clears the session cookie        |
| GET    | `/api/auth/me`     | yes  | Current user with note count     |
| GET    | `/api/notes`       | yes  | List the user's notes            |
| GET    | `/api/notes/:id`   | yes  | Get one note                     |
| POST   | `/api/notes`       | yes  | `{ title, content }`             |
| PUT    | `/api/notes/:id`   | yes  | `{ title, content }`             |
| DELETE | `/api/notes/:id`   | yes  | Delete a note                    |

A note that does not exist or belongs to another user returns `404`.

## Tests

```bash
npm test                 # both suites from the root
cd server && npm test    # Mocha + c8 coverage  -> server/coverage/lcov.info
cd client && npm test    # Jest coverage        -> client/coverage/lcov.info
```

Backend tests stub the database, so MySQL is not needed to run them.

## Code quality

```bash
npm run lint             # ESLint with the SonarJS rule set (eslint.config.js)
```

### SonarQube

1. Start a local SonarQube server:

   ```bash
   docker run -d --name sonarqube -p 9000:9000 sonarqube:community
   ```

2. Open http://localhost:9000 (admin/admin on first login), create a project with key `notes-app` and generate a token.
3. Optional: under **Quality Profiles**, copy "Sonar way" for JavaScript, adjust rules, and set it as the default.
4. Run tests first so coverage reports exist, then scan:

   ```bash
   npm test
   SONAR_HOST_URL=http://localhost:9000 SONAR_TOKEN=<token> npm run sonar
   ```

   PowerShell: `$env:SONAR_HOST_URL="http://localhost:9000"; $env:SONAR_TOKEN="<token>"; npm run sonar`

`sonar-project.properties` defines sources, tests, coverage paths and imports the ESLint report.

## Security notes

- Passwords are hashed with bcrypt and never returned by the API.
- The session cookie is `httpOnly` and `sameSite=lax`, and `secure` in production.
- Note HTML is sanitized on the server against an allowlist that matches the editor's output. The client never renders note HTML with `innerHTML`.
- All SQL uses parameterized queries.
- Logs redact cookies, authorization headers and passwords.
