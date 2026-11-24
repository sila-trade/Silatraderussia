# 0011 · Consequential acts are signed by the person who takes them, and the signature goes with the act

**Context.** Every consequential act in Sila (submitting a document, issuing or surrendering an eBL, approving a
declaration, a bank's decision, a reviewer's sign-off) is taken by a named person for their organisation, and has to
be provable afterwards: who, what they saw, how they proved it was them. The signing step in the screens was a
simulation; the live product needs real evidence, from the methods people actually have, without Gosuslugi (ESIA) or a qualified electronic signature
(УКЭП) until Sila is connected to them.

**Decision.**
- The screen's statement (its title and fields: what the signer sees) is fixed and hashed on the server when signing
  starts: SHA-256 over a tag and the RFC 8785 canonical JSON of the statement, the signer and the time. What you see is
  what you sign.
- The signer proves it is them with what they have: a passkey (WebAuthn, user verification required; the challenge is
  the statement's digest bound to a one-time nonce, so the device signs exactly this statement), their authenticator
  code (each code signs once), or their password; a party on a request link, who has no account, types its name. The
  method's evidence is kept (for a passkey: the authenticator data, client data and signature, verifiable with the
  stored public key).
- A signature is used once, by the next signed act from the same signer within ten minutes, inside that act's
  transaction; the ledger event of the act names it (`by.sig`: id, digest, method). The command endpoint refuses a
  signed act without one (428). The list of signed acts lives with the rules (`SIGNED`), so the browser and the server
  agree.
- Signatures are append-only in the database: never deleted; what was signed never changes; nothing changes once used.
- People add and remove passkeys on their account page.

**Costs.** Passwords and typed names are simple electronic signatures; passkeys are stronger (possession and a
biometric or PIN on the device). A qualified signature (a qualified certificate under 63-ФЗ, or Gosuslugi's) is a later step
behind the same interface, as is Sila's own seal (PAdES) on the documents it produces.
