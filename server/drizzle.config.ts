import { defineConfig } from "drizzle-kit";

// `npm run db:generate` writes SQL migrations to drizzle/ from src/db/schema.ts; they are applied by src/db/migrate.ts.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  strict: true,
});
