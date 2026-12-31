# Security Policy

## Reporting a Vulnerability

If you discover a security issue (such as a Firestore rules bypass, XSS vector, or proxy abuse issue), please open a private security advisory on GitHub instead of filing a public issue with exploit details.

## Key Safeguards

- All backend secrets belong in server-side `.env` variables (never committed to Git).
- `firestore.rules` enforces strict owner isolation on `/users/{uid}/**`, strict schema validation on all writes, server timestamp integrity (`request.time`), and zero PII exposure in `/leaderboard/{uid}`.
- Please review and test `firestore.rules` with `npx eslint firestore.rules` before deploying to your own Firebase project.
