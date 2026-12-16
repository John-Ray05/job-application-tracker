# Security policy

## Reporting a vulnerability

Please report security issues privately using GitHub's **Report a vulnerability** button on this repository's Security tab. Don't open a public issue.

Include the affected page or endpoint, steps to reproduce, and the impact you observed. You'll get an acknowledgement within 3 business days.

## What's in place

- Passwords hashed with bcrypt (cost 12), 72-byte limit enforced, breached passwords rejected via the Have I Been Pwned k-anonymity API.
- Rate limits on sign-in, sign-up, resume import, AI drafting, password change, and account deletion.
- 7-day sessions; "sign out everywhere", and all sessions revoked after a password change.
- Every data query scoped to the signed-in user; inputs validated with Zod on the server.
- Content-Security-Policy, HSTS (production), `X-Frame-Options: DENY`, `nosniff`, strict referrer policy.
- Resume uploads checked by file signature, limited in size, pages, and parse time; only extracted text is stored.
- AI features are opt-in, and user content is never rendered as HTML.
- Users can export and delete their data.

## Known limitations

- Email verification and password reset aren't implemented yet (waiting on an email provider). Registration currently reveals whether an email is already registered.
- The CSP allows inline scripts because nonce-based CSP is incompatible with `cacheComponents`.
