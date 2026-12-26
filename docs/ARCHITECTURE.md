# Website architecture

## Direction

The site remains a multi-page, framework-free frontend: semantic HTML, SCSS compiled to CSS, and native JavaScript modules. Vercel Functions provide the server-side API. PostgreSQL is the source of truth for portfolio content.

## Runtime boundaries

- Public pages are static HTML and assets.
- `GET /api/projects` returns published projects only.
- `/api/admin/*` is server-authorized. The browser never receives credentials, password hashes, signing keys, database credentials, or rate-limit credentials.
- Neon Postgres stores projects and the admin audit trail.
- Upstash Redis provides distributed login rate limiting; an in-memory limiter is not acceptable in a serverless deployment.

## Admin authentication

- Username is compared in constant time.
- Password is verified against a bcrypt hash (cost factor 12 or higher).
- Session is a cryptographically random opaque token in a Secure, HttpOnly, SameSite=Strict, host-only cookie. Only its SHA-256 hash is stored in Postgres.
- Session lifetime is eight hours; logout revokes the database session immediately.
- Mutating requests require an exact `Origin` match with `SITE_ORIGIN`.
- Login is limited to five attempts per 15-minute sliding window per client address hash.
- Admin endpoints fail closed when required secrets or services are unavailable.
- No credential or session token is stored in localStorage/sessionStorage.

## Project data

Postgres is authoritative. Public reads filter `published = true`; administrative reads require a valid server session. All writes are schema-validated and parameterized. Project URLs are restricted to HTTP and HTTPS.

## Deployment

The intended deployment target is Vercel because it supports the static frontend and colocated Node.js Functions. This repository has not yet been linked to a Vercel project. A Neon database and Upstash Redis instance must be provisioned, and environment variables configured separately for Preview and Production.

## Security prerequisites before enabling Admin

1. Rotate the previously exposed password immediately. The old value remains in the public main branch history and must never be reused.
2. Provision Neon Postgres and apply `db/schema.sql`.
3. Provision Upstash Redis.
4. Configure all values from `.env.example` in Vercel.
5. Deploy a Preview build and verify login throttling, cookie flags, CSRF rejection, CRUD authorization, and public filtering.
6. Keep the new admin API unavailable until all services and environment variables are configured and Preview security checks pass.

## Current migration boundary

The existing design and content are preserved. CSS and JavaScript have been extracted from `index.html` into `styles/_legacy.scss` and `scripts/main.js`; the browser now uses the server API for authentication and project CRUD. The old single-document SPA navigation remains and will be split into independent HTML pages in the next stage. The API is not deployable until Neon, Upstash, and Vercel environment variables are configured.
