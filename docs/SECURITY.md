# Security model

## Threats addressed

- Credential disclosure through public JavaScript: credentials are moved to server-only environment variables.
- Session theft through script-readable storage: session tokens are HttpOnly cookies.
- Cross-site request forgery: SameSite=Strict cookies plus exact Origin validation for state-changing endpoints.
- Online password guessing: distributed Upstash sliding-window rate limiting.
- SQL injection: Neon tagged-template parameter binding.
- Stored HTML injection: frontend must render project text through textContent or a reviewed escaping helper; API validates input but does not sanitize HTML because descriptions are plain text.
- Unsafe external links: API accepts only absolute HTTP(S) URLs.

## Secrets

Never commit `.env`, database URLs, bcrypt hashes, session secrets, or Upstash tokens. Configure secrets in the deployment platform. Use distinct secrets for Preview and Production.

## Known migration risk

The legacy `index.html` currently exposes a hard-coded admin credential. Treat it as compromised and rotate it before enabling the new backend. This branch does not yet remove the old login UI; that is a separate frontend migration step. Do not deploy the legacy admin panel as a secure control panel.
