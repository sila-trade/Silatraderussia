// The server's lint: the plain recommended rules, no more. It runs the web's ESLint (the server has none of its own, so
// nothing is added to its dependencies): scripts/check.sh calls ../web/node_modules/.bin/eslint from here.
import { createRequire } from "node:module";
const require = createRequire(new URL("../web/package.json", import.meta.url));
const js = require("@eslint/js"), tseslint = require("typescript-eslint");

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "drizzle/**", "test/**", "scripts/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ["src/**/*.ts"],
    rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }] } },
);
