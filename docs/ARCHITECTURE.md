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

The existing visual design and content are preserved. The homepage remains at `index.html`; the portfolio catalog is `pages/portfolio.html`; project details use `pages/project.html?slug=<slug>`; and administration is `pages/admin.html`. Page-specific browser code lives in `scripts/pages/`. Shared browser behavior is centralized in `scripts/modules/theme.js` and `scripts/modules/navigation.js`, so theme persistence and navigation scroll state have one implementation. Shared legacy styles remain in `styles/_legacy.scss`. Portfolio and project pages read published content from `GET /api/projects` and `GET /api/projects/:slug`. Admin uses the protected `/api/admin/*` endpoints.

The project detail page currently renders content and updates metadata in the browser after fetching the API. This is not equivalent to server-rendered or pre-generated project HTML; per-project SEO for crawlers that do not execute JavaScript remains an outstanding task. The SCSS has started moving into page partials, but the legacy stylesheet has not yet been decomposed fully. Shared JavaScript extraction is currently limited to theme handling and navigation/year utilities; API access and reusable DOM helpers remain page-local. The homepage still contains legacy SPA code for its internal overlays and should be simplified in a later pass.

The API is not deployable until Neon, Upstash, and Vercel environment variables are configured. Existing browser-local project data migration has not yet been implemented; do not switch production traffic before resolving that migration.
