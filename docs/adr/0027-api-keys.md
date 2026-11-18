# 0027 · A person's own systems use Sila through API keys that act as that person in one seat, and never sign

**Context.** Importers, brokers and forwarders run their own systems (an ERP, a forwarding system, a broker's office
software) and want Sila's files in them, and to act on Sila from them, without a person at the screen. Sila's API took
only a browser's session, with its cookie and CSRF header, and a request link.

**Decision.**
- **A key is its person's, in one seat.** Made from the account page for the seat in use; it reads and acts exactly as
  that person could in that seat, through the same rules (`policy.ts`, the command registry, the projection). It stops
  when its person leaves the company, when the account is switched off, when it is revoked, and when it runs out
  (90 days or a year; at most ten at once per person).
- **Read only, or read and act.** A read-only key is refused every write (`read_only_key`).
- **Never a signature.** An act that needs its person's signature (`SIGNED`) is signed by that person in Sila: a key
  can't begin or finish a signature, nor send a signed command (`sign_in_sila`). A machine holding a key is not its
  person signing (Law 20/2014, Art. 9).
- **Made after signing in again.** Asking for a key sends its person to Keycloak to sign in again, as a new address does
  (routes/oidc.ts, purpose "reauth"); back on the account page, within ten minutes and in the same session, the key is
  made and shown once. Sila keeps its SHA-256 and its first characters, never the key.
- **On the record.** Making and revoking a key go on the company's history; every act through a key is the person's,
  with the key named in the file's history and its ledger event (`by.key`), and the person's own data lists their keys.
- **Self-describing.** `GET /api/commands` lists what the seat may send, each command's arguments as JSON Schema and
  whether it takes a signature in Sila; `docs/API.md` is the guide.
- **Sent as `Authorization: Bearer`.** No browser sends it by itself, and Sila answers no other origin, so a key needs
  no CSRF header. Keys that aren't good are limited per address, like request links.
- **Held together by tests.** `api-keys.test.ts`: made only after signing in again and shown once; reads; read-only
  refused writes; acts with the key on the history; never signs; stops when revoked, run out or its person gone; guessing
  held off; in the person's data.
