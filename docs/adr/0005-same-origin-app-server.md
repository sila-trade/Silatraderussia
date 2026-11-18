# 0005 · One app server serves the API and the live web build from one origin

**Context.** The demo is a static export on Render. A separate API host on `onrender.com` would make the session cookie
third-party (onrender.com is on the public suffix list), which browsers block or partition.

**Decision.** The app server (Fastify) serves `/api/*` and the static live build of `web/` from the same origin.
Static assets are cached; HTML is not. The demo keeps its own static site.

**Costs.** The live build ships with the server's release. A CDN can still front the origin.
