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

1. Remove the hard-coded credentials from the current legacy page and rotate the exposed password. It must be considered compromised.
2. Provision Neon Postgres and apply `db/schema.sql`.
3. Provision Upstash Redis.
4. Configure all values from `.env.example` in Vercel.
5. Deploy a Preview build and verify login throttling, cookie flags, CSRF rejection, CRUD authorization, and public filtering.
6. Only then switch the public UI to the new admin API.

## Current migration boundary

The existing `index.html` is intentionally preserved during the first backend foundation commit. It still contains the legacy client-side admin prototype and must not be considered secure or production-ready until the frontend migration is complete.
