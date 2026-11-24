# 0004 · Accounts, sessions and MFA in the app server (not Keycloak)

**Replaced by [0015](0015-keycloak.md):** sign-in moved to Keycloak.

**Context.** Plan 23 defaulted to Keycloak. Staging runs on Render with Neon; a Java identity server there is a second
service to run, patch and secure, and it does not remove Sila's own model of organisations, people and seats.
Gosuslugi (ESIA, the eventual sign-in for people in Russia) is an OIDC-style integration either way.

**Decision.** The app server owns accounts: e-mail and password (argon2id), e-mail confirmation, password reset, TOTP
second factor with recovery codes, server-side sessions in an `HttpOnly` cookie with a CSRF header, invitations, and
rate limits in Postgres. Passkeys and Gosuslugi (ESIA) come later as further sign-in methods on the same user and seat model.

**Costs.** Authentication code is ours to get right: it uses standard primitives only (argon2id, HMAC, CSPRNG,
RFC 6238), has its own test suite, and is in scope for the penetration test at gate G1.
