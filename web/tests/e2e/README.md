# End-to-end tests

Browser tests of every workflow, signed in as each kind of user, against the static build (`web/out`). They are the
behaviour the back end has to keep: the same seed (`src/lib/sila/seed.ts`) and the same outcomes.

- `bash tests/e2e/run.sh` runs the suite (after `npm run build`); `bash tests/e2e/run.sh origin agency` runs some.
- `e2e2.cjs` walks the demo shipment end to end, `aud.cjs` and `ovf.cjs` look for page errors and overflow on phones,
  `crawl.cjs` opens every page as every user and lists errors, dead links and text such as "undefined".
- `walkscreens.cjs` opens every party's screen at every step of walked files, on a phone, in English and Arabic: nothing
  wider than the screen, no broken text or page error, and every party's step and its action leading its screen (the
  importer's and broker's file, the page each other party works from), as Sila works it out for today's date, the app's
  clock. The walks write the steps first (in `server/`:
  `JOURNEY_STATES=<dir> npx vitest run test/journeys.test.ts -t "lc, paper$"`), then
  `STATES=<dir> node tests/e2e/walkscreens.cjs [walk filter]`.
- Needs Playwright with Chromium (`NODE_PATH` pointing at it if it isn't installed here). The sign-in tests read the
  demo password from `SILA_DEMO_PW`; it is never stored in the repo.
