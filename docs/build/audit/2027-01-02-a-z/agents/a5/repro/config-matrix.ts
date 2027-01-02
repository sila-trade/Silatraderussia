// Production settings: loadConfig on a complete production environment (placeholders, no secrets), then each variant
// the rules should refuse or allow, and what it says.
import { loadConfig } from "../../../app/server/src/config";
const base: Record<string, string> = {
  NODE_ENV: "production", DATABASE_URL: "postgres://u:p@db.example.ru:5432/sila", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example.ru",
  KEYCLOAK_URL: "https://id.example.ru", KEYCLOAK_CLIENT_SECRET: "placeholder-placeholder", KEYCLOAK_ADMIN_CLIENT_SECRET: "placeholder-placeholder",
  CLAMAV: "clamd:3310", TRUST_PROXY: "1", HOST_COUNTRY: "RU", STORAGE_LIMIT_MB: "8000", MAIL_TRANSPORT: "smtp", SMTP_URL: "smtp://mail.example.ru:587",
};
const cases: [string, Record<string, string | undefined>][] = [
  ["base production", {}],
  ["SANDBOX=off", { SANDBOX: "off" }],
  ["TEST_ROUTES=true", { TEST_ROUTES: "true", TEST_ROUTES_SECRET: "y".repeat(20) }],
  ["PUBLIC_URL http", { PUBLIC_URL: "http://sila.example.ru" }],
  ["no CLAMAV", { CLAMAV: undefined }],
  ["CLAMAV=off", { CLAMAV: "off" }],
  ["no TRUST_PROXY", { TRUST_PROXY: undefined }],
  ["no HOST_COUNTRY, no RU_PROXY", { HOST_COUNTRY: undefined }],
  ["HOST_COUNTRY=DE", { HOST_COUNTRY: "DE" }],
  ["HOST_COUNTRY=DE with RU_PROXY", { HOST_COUNTRY: "DE", RU_PROXY: "http://gw.example.ru:3128" }],
  ["no STORAGE_LIMIT_MB", { STORAGE_LIMIT_MB: undefined }],
  ["MAIL_TRANSPORT=brevo", { MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "placeholder" }],
  ["MAIL_TRANSPORT=log", { MAIL_TRANSPORT: "log" }],
  ["no Keycloak", { KEYCLOAK_URL: undefined, KEYCLOAK_CLIENT_SECRET: undefined, KEYCLOAK_ADMIN_CLIENT_SECRET: undefined }],
  ["PASSWORD_SIGNIN=on without Keycloak", { KEYCLOAK_URL: undefined, KEYCLOAK_CLIENT_SECRET: undefined, KEYCLOAK_ADMIN_CLIENT_SECRET: undefined, PASSWORD_SIGNIN: "on" }],
  ["IDLE_AFTER_MINUTES", { IDLE_AFTER_MINUTES: "15" }],
  ["READER_PROVIDER=claude abroad", { READER_PROVIDER: "claude", ANTHROPIC_API_KEY: "placeholder" }],
  ["APP_SECRET short", { APP_SECRET: "short" }],
  ["SANDBOX=on, no HOST_COUNTRY/STORAGE", { SANDBOX: "on", HOST_COUNTRY: undefined, STORAGE_LIMIT_MB: undefined }],
];
const rows = cases.map(([name, v]) => {
  const env = { ...base } as Record<string, string | undefined>;
  for (const [k, x] of Object.entries(v)) { if (x === undefined) delete env[k]; else env[k] = x; }
  try { const c = loadConfig(env as NodeJS.ProcessEnv); return { name, result: "accepted", mail: c.MAIL_TRANSPORT, sandbox: (c as { SANDBOX?: string }).SANDBOX ?? "", signin: (c as { PASSWORD_SIGNIN?: string }).PASSWORD_SIGNIN ?? "" }; }
  catch (e) { return { name, result: "refused", why: String((e as Error).message).replace(/\s+/g, " ").slice(0, 200) }; }
});
for (const r of rows) console.log(JSON.stringify(r));
