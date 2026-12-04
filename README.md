# Job Aggregator

A work-in-progress learning project for practising full-stack development with React, Express and PostgreSQL. The application lets users search Swedish job listings and save jobs to a personal account.

Listings come from [Arbetsförmedlingen’s JobSearch API](https://jobsearch.api.jobtechdev.se/). Location and occupation options come from the [JobTech Taxonomy API](https://taxonomy.api.jobtechdev.se/).

## Features

- Search for jobs by keyword.
- Filter by region, municipality and occupation, with additional options such as remote work and experience requirements.
- Sort results by relevance, publication date, application deadline or latest update.
- Load results in batches of up to 20 and remember search preferences in local storage.
- Expand job descriptions and follow links to the original listings.
- Register, sign in and sign out using session-based authentication.
- Save and remove jobs associated with the signed-in user.
- Fetch job data on the server when saving: the client sends the job ID rather than the full listing.
- Reject saves when an account already has 200 saved jobs, and limit save attempts to 20 per IP address per minute.
- Show saved-job loading errors wherever the shared job list is used.

## Built with

- **Frontend:** JavaScript, React, React Router, Vite and Tailwind CSS.
- **Backend:** Node.js, Express 5 and PostgreSQL through `pg`.
- **Authentication:** bcrypt password hashing and `express-session`, with sessions stored in PostgreSQL through `connect-pg-simple`.
- **Validation and request protection:** Zod, origin checking through `validateOriginMiddleware`, CORS, Helmet and rate limiting on registration, sign-in and saved-job POST requests.
- **Job descriptions:** DOMPurify sanitizes HTML before rendering.
- **Testing and migrations:** Vitest, Supertest and `node-pg-migrate`.

## Run locally

Use Node.js 22.12 or later within the 22.x release line, or Node.js 24.x, plus npm and a running PostgreSQL instance.

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure the environment

Copy the example file:

```bash
cp .env.example .env
```

Fill in your local settings. The current example contains the database connection fields and session secret; add the remaining variables below as needed.

| Variable | Purpose |
| --- | --- |
| `DB_HOST` | PostgreSQL host, usually `localhost`. |
| `DB_PORT` | PostgreSQL port, usually `5432`. |
| `DB_NAME` | Application database name. |
| `DB_USER` | PostgreSQL user. |
| `DB_PASSWORD` | Database password, if required by your local PostgreSQL configuration. |
| `SESSION_SECRET` | A long, random secret for signing session cookies. |
| `ALLOWED_ORIGIN` | Exact frontend origin accepted for state-changing requests, such as `http://localhost:5173` during Vite development. |
| `NODE_ENV` | Use `production` for the production cookie, proxy and temporary Basic Auth settings. |
| `BASIC_AUTH_USERNAME` | Username for the additional HTTP Basic authentication middleware. |
| `BASIC_AUTH_PASSWORD` | Password for the HTTP Basic authentication middleware. |

HTTP Basic authentication is a separate access check from the application's registered user accounts. The temporary gate is enabled only when `NODE_ENV=production` and applies before the frontend and API routes.

Keep real environment files and credentials local. Only example files containing placeholders belong in Git.

### 3. Set up the database

Create an empty PostgreSQL database for the application, then apply the migrations from the project root. Replace the connection details below with your own:

```bash
DATABASE_URL="postgres://your_database_user:your_database_password@localhost:5432/your_database_name" \
  npx node-pg-migrate up --migrations-dir server/migrations
```

The migration command uses `DATABASE_URL`; the application uses the separate `DB_*` settings in `.env`. Both must point to the same database. URL-encode special characters in connection URL credentials.

The initial migration creates the `users` and `jobs` tables, their relationship, and an index preventing the same user from saving a job twice. The session store creates its own table when needed.

The saved-jobs-limit migration file is currently an empty placeholder. The 200-job quota is checked in the Express route, not enforced by a database constraint. Because the count and insert are separate operations, concurrent saves can exceed the quota.

### 4. Start the backend and frontend

Start Express in one terminal:

```bash
node --env-file=.env --watch server/express-server.js
```

Start Vite in another terminal:

```bash
npm run dev
```

Open `http://localhost:5173/`. The backend runs at `http://localhost:3000`. Frontend requests use relative `/api/...` paths; Vite proxies these requests to Express during development. Set `ALLOWED_ORIGIN` to `http://localhost:5173` for this setup.

## Saved-job limits and error handling

- Saving requires a signed-in session and a job ID containing only letters, numbers or underscores.
- Authenticated save requests are limited to 20 attempts per IP address per minute. Further attempts return `429`.
- If the user already has 200 saved jobs, a save request returns `403` with `Maximum jobs saved.` before fetching another listing.
- Duplicate saved jobs return `409` through the database uniqueness constraint.
- JobTech requests have an eight-second timeout. Timeout errors return `504`.
- Unknown `/api` endpoints return a JSON `404` instead of the frontend HTML.
- Server error logging records the error name, code and constraint rather than the complete database error object.

Rate-limit counters are held in memory and reset when the process restarts. They are not shared across multiple server instances.

## Integration tests

The tests cover registration validation, duplicate registration, sign-in, sign-out, origin rejection, saving and retrieving jobs, and preventing one user from retrieving or deleting another user's saved jobs. They also check that the first 20 save attempts succeed, the 21st returns `429`, and a user with 200 saved jobs receives `403` when saving another. JobTech responses are mocked for saved-job tests; PostgreSQL is used directly.

Create a separate database named `job_aggregator_test` and apply the same migrations to it:

```bash
DATABASE_URL="postgres://your_database_user:your_database_password@localhost:5432/job_aggregator_test" \
  npx node-pg-migrate up --migrations-dir server/migrations
```

Copy the placeholder test configuration and fill in your local database credentials and session secret:

```bash
cp .env.test.example .env.test
```

Keep `DB_NAME=job_aggregator_test`. The tests read their Origin header from `ALLOWED_ORIGIN` in this file. Then run:

```bash
npm test
```

Before each test, the suite deletes rows from `jobs` and `users`. It checks that `DB_NAME` is `job_aggregator_test` before doing so. Use a dedicated test database.

Registration and saved-job rate-limit counters are reset before each test. Keep `NODE_ENV` outside production when running the suite so the temporary Basic Auth gate is not enabled.

## Other commands

```bash
npm run build     # Create a production build in dist
npm run preview   # Preview the frontend build locally
npm run lint      # Run ESLint
```

## Project structure

```text
src/                      React pages, components and API requests
server/app.js             Express app and middleware setup
server/express-server.js  Backend startup
server/db.js              PostgreSQL connection pool
server/routes/            Authentication and saved-job endpoints
server/middleware/        Authentication and request checks
server/migrations/        Database schema migrations
server/tests/             Integration tests
```

## Current status

This remains a learning project with basic styling, and a non-empty keyword is currently required to fetch jobs.

Express serves the built frontend from `dist` and the API under `/api` for same-origin hosting on Render. Build with `npm run build`, then start Express with `node server/express-server.js` using the host's environment settings. Production enables secure session cookies and trusts one proxy hop. Helmet runs before static file serving, with JobTech connections and Arbetsförmedlingen images allowed by the Content Security Policy.

The temporary Basic Auth gate is still enabled in production. The existing GitHub Pages workflow publishes only the frontend; it does not deploy Express or PostgreSQL. `npm run preview` also previews only the frontend build.
