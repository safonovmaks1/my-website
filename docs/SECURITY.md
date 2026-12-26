# Security model

## Threats addressed

- Credential disclosure through public JavaScript: credentials are moved to server-only environment variables.
- Session theft through script-readable storage: cryptographically random opaque session tokens are held in Secure, HttpOnly, SameSite=Strict cookies; only SHA-256 hashes are stored in Postgres, so logout revokes sessions server-side.
- Cross-site request forgery: SameSite=Strict cookies plus exact Origin validation for state-changing endpoints.
- Online password guessing: distributed Upstash sliding-window rate limiting.
- SQL injection: Neon tagged-template parameter binding.
- Stored HTML injection: frontend must render project text through textContent or a reviewed escaping helper; API validates input but does not sanitize HTML because descriptions are plain text.
- Unsafe external links: API accepts only absolute HTTP(S) URLs.

## Secrets

Never commit `.env`, database URLs, bcrypt hashes, session secrets, or Upstash tokens. Configure secrets in the deployment platform. Use distinct secrets for Preview and Production.

## Known migration risk

The original public `main` branch and its Git history contain a hard-coded admin credential. Treat it as compromised and rotate it immediately; removing it from the current feature branch does not erase it from Git history. The feature branch no longer embeds credentials in browser JavaScript.

The secure API is not active until the required database, Redis, and environment variables are provisioned. Until then, login and admin operations fail closed.
