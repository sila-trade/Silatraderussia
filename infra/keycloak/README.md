# Keycloak for Sila

Sign-in for Sila (docs/adr/0015): the realm `sila`, its sign-in pages in Sila's look, and its password rules.

| Path | What it is |
|---|---|
| `realm-sila.json` | The realm: the `sila-app` client (the app server, authorization code with PKCE, back-channel logout), the `sila-server` client (the app server creating and updating people's sign-in through the admin API), the `sila browser` sign-in flow (password or passkey, then the authenticator code or a recovery code for those who have one), the password policy, brute-force protection, the `mfa` role and the required actions. Secrets and addresses come from the environment (`${SILA_…}`). |
| `themes/sila/login` | Keycloak's own pages (`keycloak.v2`) in Sila's look, Russian and English, with Sila's links under the sign-in (a forgotten password, verifying a document, registering a company). |
| `password-blacklists/sila.txt` | Common passwords of 12 characters and more the policy refuses (29,984, lower case): the entries of 12+ characters of SecLists' `Passwords/Common-Credentials/Pwdb_top-1000000.txt` (github.com/danielmiessler/SecLists, MIT licence, read 8 December 2026), plus the 9 Sila had. Keycloak reads the file when the realm is imported; on a running Keycloak, upload it again in the admin console (Authentication > Policies > Password policy > Not in blacklist). |
| `Dockerfile` | The image for staging and production: built for PostgreSQL, the realm imported on the first start. |

**Locally and in CI** Keycloak runs in development mode beside the app server on port 8180 with the files above
mounted, and the test secrets the server's tests use (`server/vitest.config.ts`, `.github/workflows/ci.yml`).

**The realm is imported once**, on the first start against an empty database; Keycloak leaves an existing realm as it
is. A later change to `realm-sila.json` is applied to a running realm through Keycloak's admin API (partial import,
`overwrite` for the changed clients, flows and settings), never by deleting the realm: that would delete everyone's
sign-in.

**Accounts made before Keycloak** move once per environment with `npm run kc:import` in `server/` (passwords and
authenticator apps carried over).
