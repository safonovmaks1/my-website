# Maks Safonov — Portfolio

Framework-free portfolio website using HTML, SCSS and native JavaScript, with a server-side admin API.

## Stack

- Static multi-page frontend: HTML + SCSS + JavaScript modules
- Backend: Vercel Node.js Functions
- Database: Neon Postgres
- Distributed login rate limiting: Upstash Redis

## Status

The secure admin API foundation and browser integration are implemented on the feature branch. The old single-page navigation is still being split into independent HTML pages. The original password remains exposed in the public Git history and must be rotated; never reuse it.

See [architecture](docs/ARCHITECTURE.md) and [security model](docs/SECURITY.md).

## Local setup

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and configure local service credentials.
4. Apply `db/schema.sql` to the configured Postgres database.
5. Run `npm run dev`.

The static-page and SCSS migration is in progress. Do not deploy until the frontend integration and security checks are complete.
