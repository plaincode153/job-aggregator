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

## Built with

- **Frontend:** JavaScript, React, React Router, Vite and Tailwind CSS.
- **Backend:** Node.js, Express 5 and PostgreSQL through `pg`.
- **Authentication:** bcrypt password hashing and `express-session`, with sessions stored in PostgreSQL through `connect-pg-simple`.
- **Validation and request protection:** Zod, origin-based CSRF checks, CORS, Helmet and rate limiting on registration and sign-in.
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
| `BASIC_AUTH_USERNAME` | Username for the additional HTTP Basic authentication middleware. |
| `BASIC_AUTH_PASSWORD` | Password for the HTTP Basic authentication middleware. |

HTTP Basic authentication is a separate access check from the application's registered user accounts. It currently applies to every backend route.

Keep real environment files and credentials local. Only example files containing placeholders belong in Git.

### 3. Set up the database

Create an empty PostgreSQL database for the application, then apply the migrations from the project root. Replace the connection details below with your own:

```bash
DATABASE_URL="postgres://your_database_user:your_database_password@localhost:5432/your_database_name" \
  npx node-pg-migrate up --migrations-dir server/migrations
```

The migration command uses `DATABASE_URL`; the application uses the separate `DB_*` settings in `.env`. Both must point to the same database. URL-encode special characters in connection URL credentials.

The initial migration creates the `users` and `jobs` tables, their relationship, and an index preventing the same user from saving a job twice. The session store creates its own table when needed.

### 4. Start the backend and frontend

Start Express in one terminal:

```bash
node --env-file=.env --watch server/express-server.js
```

Start Vite in another terminal:

```bash
npm run dev
```

Open `http://localhost:5173/job-aggregator/`. The backend runs at `http://localhost:3000`. CORS and the origin checks currently expect the frontend at `http://localhost:5173`.

## Integration tests

The tests cover registration validation, duplicate registration, sign-in, sign-out, CSRF rejection, saving and retrieving jobs, and preventing one user from retrieving or deleting another user's saved jobs. JobTech responses are mocked for saved-job tests; PostgreSQL is used directly.

Create a separate database named `job_aggregator_test` and apply the same migrations to it:

```bash
DATABASE_URL="postgres://your_database_user:your_database_password@localhost:5432/job_aggregator_test" \
  npx node-pg-migrate up --migrations-dir server/migrations
```

Create a local `.env.test` containing the environment settings above, with `DB_NAME=job_aggregator_test`. Then run:

```bash
npm test
```

Before each test, the suite deletes rows from `jobs` and `users`. It checks that `DB_NAME` is `job_aggregator_test` before doing so. Use a dedicated test database.

The current integration requests do not send HTTP Basic credentials. With the global Basic Auth middleware enabled, they receive `401` before reaching the routes they are intended to test. The tests and middleware configuration still need to be aligned.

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

Styling is basic, and a non-empty keyword is currently required to fetch jobs. Production configuration is unfinished: the frontend calls a local backend, and the GitHub Pages workflow only publishes the frontend build. Running or previewing that build does not start Express or PostgreSQL.
