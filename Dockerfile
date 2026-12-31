# Sila app server: the API and the live web build from one origin (docs/adr/0005).
# docker build -t sila . && docker run -p 8080:8080 --env-file server/.env sila

FROM node:22-bookworm-slim AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
# a sandbox deployment builds the sandbox's own screens too (Render passes the service's SANDBOX as this build argument);
# the release build has none of them (web/src/lib/mode.ts SANDBOX_BUILD)
ARG SANDBOX=off
ENV NEXT_PUBLIC_SILA_MODE=live NEXT_PUBLIC_SILA_SANDBOX=$SANDBOX NEXT_TELEMETRY_DISABLED=1
RUN npm run build && { [ "$SANDBOX" = on ] || node scripts/check-release-build.mjs out; } && mv out /app/web-live

FROM node:22-bookworm-slim AS server
WORKDIR /app/server
COPY server/package.json server/package-lock.json server/.npmrc ./
RUN npm ci --no-audit --no-fund
COPY server/ ./
COPY web/src/lib /app/web/src/lib
COPY web/public/data/ru-tariff.json /app/web/public/data/ru-tariff.json
COPY web/public/data/locode /app/web/public/data/locode
RUN node scripts/check-core-boundary.mjs && npx tsc --noEmit -p . && npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app/server
# Sila's own OCR (server/src/reader/engine.ts): Tesseract with its Russian and English models, and poppler to draw a PDF's
# pages for it
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-rus tesseract-ocr-eng tesseract-ocr-chi-sim poppler-utils \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production PORT=8080 WEB_ROOT=/app/web-live TARIFF_FILE=/app/server/dist/data/ru-tariff.json
# the commit the image is built from, for /api/health (a build without it: Render's RENDER_GIT_COMMIT at run time)
ARG SOURCE_COMMIT=""
ENV SOURCE_COMMIT=$SOURCE_COMMIT
COPY --from=server --chown=node:node /app/server/node_modules ./node_modules
COPY --from=server --chown=node:node /app/server/dist ./dist
COPY --from=server --chown=node:node /app/server/drizzle ./drizzle
COPY --from=server --chown=node:node /app/server/package.json ./
COPY --from=web --chown=node:node /app/web-live /app/web-live
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
