import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@core": path.resolve(import.meta.dirname, "../web/src/lib/sila"), "@ledger": path.resolve(import.meta.dirname, "../web/src/lib/ledger") } },
  test: {
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://sila:sila@127.0.0.1:5432/sila_test",
      DB_DRIVER: "pg",
      APP_SECRET: "test-secret-test-secret-test-secret-0123456789",
      PUBLIC_URL: "http://localhost:8080",
      TEST_ROUTES: "true",
      TEST_ROUTES_SECRET: "sila-test-routes-secret-0001",
      LOG_LEVEL: "silent",
      // a Keycloak for the tests, as CI starts one (infra/keycloak, the test secrets): people sign in on its forms
      KEYCLOAK_URL: process.env.TEST_KEYCLOAK_URL ?? "http://localhost:8180",
      // the tests' own realm (SILA_KC_REALM=sila_test where Keycloak imports it): they delete its sign-ins (wipeKcUsers)
      KEYCLOAK_REALM: "sila_test",
      KEYCLOAK_CLIENT_SECRET: "sila-test-client-secret-0001",
      KEYCLOAK_ADMIN_CLIENT_SECRET: "sila-test-admin-secret-0001",
    },
    fileParallelism: false,
    // (SILA_RECORD: every command's first use recorded, for walk-commands.test.ts to run on the server)
    setupFiles: ["test/bi-setup.ts", ...(process.env.SILA_RECORD ? ["test/record-setup.ts"] : [])],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
