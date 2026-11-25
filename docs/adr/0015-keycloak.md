# 0015 · Sign-in through Keycloak; Sila keeps the companies, the people and the seats (replaces 0004)

**Context.** ADR 0004 put accounts in the app server: passwords, the second factor and sessions in Sila's own code.
Plan 23 chose Keycloak, and the owner decided to move to it: identity is security-critical code better left to a
mature, audited server that runs in Russia beside Sila and can later broker Gosuslugi (ESIA).

**Decision.**
- **Keycloak authenticates people; Sila decides what they may do.** A realm `sila` holds each person's sign-in: the
  e-mail address (or a staff username), the password, the authenticator code and passkeys, brute-force protection.
  Sila's database keeps the companies, the people at them, their seats and switches (admin, authorised signatory), and maps
  each Keycloak user (`sub`) to its Sila user. Nothing about a company or a seat is kept in Keycloak.
- **OpenID Connect, with the app server as the client.** Signing in is the authorization code flow with PKCE: the app
  server sends the browser to Keycloak's sign-in page (in Sila's look, Russian or English as the person chose), takes
  the code back, checks the ID token (issuer, audience, nonce, expiry, Keycloak's keys), and opens a Sila session in an
  `HttpOnly` cookie as before, holding Keycloak's refresh token sealed. The session is checked against Keycloak every
  few minutes, and Keycloak tells Sila when a session ends there (back-channel logout); signing out of Sila ends the
  Keycloak session too. Sessions keep Sila's limits (12 hours; 30 minutes idle at customs and Sila).
- **What stays Sila's screens.** Registering a company, accepting an invitation, finishing sign-up from a request link,
  confirming an e-mail address and resetting a password stay on Sila's pages and e-mails: Sila creates the Keycloak
  user through Keycloak's admin API (the password goes to Keycloak and nowhere else, under Keycloak's password policy),
  marks the address confirmed there, and sets a new password there. Changing the password, turning on the
  authenticator code and adding a passkey are Keycloak's own steps, opened from the account page.
- **The second factor.** The realm's sign-in asks for the authenticator code (or a recovery code) from everyone who has
  set one up, and a passkey sign-in counts as two (its own flow, `sila browser`). It is optional for everyone, customs
  officers and Sila's staff included: each person turns it on, or off, from the account page.
- **Signatures (ADR 0011).** A person in a seat signs by signing in again: the signing step opens Keycloak in a window
  of its own with `prompt=login`, `max_age=0` and a nonce made from the statement's digest; Keycloak authenticates them
  afresh and returns an ID token carrying that nonce and the time. Sila checks it is this person, for this statement, just now, and keeps the
  ID token and the key it was signed with as the signature's evidence: Keycloak's own attestation, which anyone can
  check against the realm's published keys. That sign-in covers the person's next statements in the same session for
  15 minutes (as GitHub's sudo mode does): each is still shown and confirmed, and its evidence names the sign-in it rests
  on and its time; acts on an eBL's title always take their own. A request link's party still signs with its typed name.
- **Configuration as code.** The realm (clients, the sign-in flow, password policy, roles, required actions) is
  `infra/keycloak/realm-sila.json`, imported on start with its secrets and addresses from the environment; the sign-in
  theme is `infra/keycloak/themes/sila` and the common-password list `infra/keycloak/password-blacklists`. Accounts
  already in Sila's database are moved with `npm run kc:import`, their argon2 password hashes and authenticator secrets
  carried over, so nobody has to reset anything. Passkeys made for Sila's own address don't move (a passkey belongs to
  the address it was made for): people add them again at Keycloak.
- **Where it runs.** Locally and in CI, Keycloak 26 beside the app server on its own port with its own database in
  the same PostgreSQL; in production, a second service in Russia (gate G1), behind the same TLS.

**Costs.** A second service to run, patch and back up. Signing a statement is now a sign-in at Keycloak, in a window
of its own. The server's tests and every live run sign in through a running Keycloak.
