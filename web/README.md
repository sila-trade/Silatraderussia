# Sila — web

Next.js 16 (App Router), React 19, Tailwind CSS 4, built as a static site (`output: "export"`). Russian first, English
beside it; one light theme.

## Structure

- `src/app/` — the pages: the public site, the workspaces (`/trade`, `/broker`, `/customs`, `/agency`, `/admin`), the
  links sent to parties without an account (`/request`), sign-in and registration, `/verify`.
- `src/components/` — the screens' parts; `components/sila/` the file's cards and steps.
- `src/lib/sila/` — the rules core: facts, rules, plans, words, page models (see the root `CLAUDE.md`). Every sentence
  is an entry in `msg-catalogue.ts`; every action's rule is in `policy.ts`.
- `src/lib/i18n.ts` — the languages (`Bi = { en, ru }`: a text reads in English where it has no Russian yet), lists,
  units, initials.
- `src/lib/format.ts` — dates (Moscow's days), numbers and money.

## Commands

`npm install && npm run dev` for local development; `npm run build` writes the site to `out/`. Types and lint run in
`scripts/check.sh` at the repository's root.
