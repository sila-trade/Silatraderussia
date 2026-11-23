# Sanad — platform front end (prototype)

Next.js 16 (App Router) + React 19 + Tailwind CSS 4. Arabic/English with full RTL. Sample data only — no backend yet.

## Workspaces

| Path | Who | What |
|---|---|---|
| `/login` | everyone | one sign-in for companies, government and operator staff (password today; Gosuslugi (ESIA) and passkeys planned) |
| `/workspaces` | demo account | picks a workspace; in production the account type decides |
| `/company/*` | exporters, importers, forwarders, carriers, banks | dashboard, envelopes (inbox/drafts/sent/archive), envelope detail + signing, new envelope wizard, eBLs (transfer/endorse/surrender), customs filings, contacts, users & security, billing, API |
| `/gov/*` | customs and other agencies | overview, risk-sorted review queue, filing review with signed decisions (accept / request information / reject), registered companies, trade statistics |
| `/admin/*` | platform operator | system health & integrations, company verification reviews, tenants |
| `/verify` | public | check a document by file fingerprint or reference |

## Configuration

Built as a **static site** (`output: "export"`): plain files served from a CDN, always on, no server.

| Variable (build time) | Purpose |
|---|---|
| `NEXT_PUBLIC_DEMO_HASH` | SHA-256 hex of `username:password` for the demo account; the login screen compares against it in the browser |

Local development: put the variable in `web/.env.local` (git-ignored), then `npm install && npm run dev`. `npm run build` writes the site to `web/out/`.

## Structure

- `src/lib/auth.ts` — demo login, session and workspace choice (browser storage)
- `src/components/guard.tsx` — sends visitors to login or the workspace chooser
- `src/lib/i18n.ts` — English/Arabic dictionary; `src/lib/mock.ts` — sample data
- `src/components/shell.tsx` — per-workspace navigation and chrome
- `src/components/sign-drawer.tsx` — the human-readable signing step used by every signed action
