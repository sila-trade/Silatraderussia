# 0008 · `web/` and `server/` as separate npm packages; the core stays in `web/src/lib/sila`

**Context.** Render builds the demo from `web/` with npm. Moving the rules into a workspace package touches every import
in the app and the Turbopack root, for no change in behaviour.

**Decision.** `server/` is its own npm package. It imports the core from `../web/src/lib/sila` and bundles it with
esbuild for production. The boundary is enforced by a check in CI: files in the core import only each other,
`../i18n`, `../format` and `../labels`. Moving the core to `packages/core` stays a mechanical change for later.

**Costs.** Two lockfiles. The server's type check includes the core's files.
