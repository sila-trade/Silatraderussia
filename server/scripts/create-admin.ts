import { connect } from "../src/db/client";
import { loadConfig } from "../src/config";
import { hashPassword, passwordProblem } from "../src/auth/passwords";
import { createStaff, type StaffRole } from "../src/auth/staff";

// A Sila staff account: `npm run admin:create -- name@example.com "Full Name" [username] [--finance|--staff]` with
// ADMIN_PASSWORD set: a main administrator, or with --finance its finance staff (Sila's details and books only, the
// owner, c8), or with --staff neither. It
// signs in to the Sila workspace through Keycloak (with the e-mail, or the username), adds the heads of customs posts and
// agencies, and verifies companies. Running it again for the same e-mail sets the name, username and password again.
// ALLOW_ANY_PASSWORD (staging only, never production) skips the password rules: Keycloak is given the password's hash.
const args = process.argv.slice(2);
const role: StaffRole = args.includes("--finance") ? "finance" : args.includes("--staff") ? "staff" : "admin";
const [email, name, username] = args.filter((x) => !x.startsWith("--"));
const password = process.env.ADMIN_PASSWORD ?? "";
if (!email || !name) throw new Error('usage: admin:create <email> "<name>" [username] (ADMIN_PASSWORD in the environment)');
const config = loadConfig();
const any = !!process.env.ALLOW_ANY_PASSWORD;
if (any && config.NODE_ENV === "production") throw new Error("ALLOW_ANY_PASSWORD is refused in production");
if (password.length < 8) throw new Error("ADMIN_PASSWORD: at least 8 characters");
if (!any) { const problem = passwordProblem(password, email); if (problem) throw new Error(`ADMIN_PASSWORD: ${problem}`); }
const { pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, 2);
const id = await createStaff(pool, config, { email, name, username, role, ...(any ? { passwordHash: await hashPassword(password) } : { password }) });
console.log(`Sila staff account ready: ${email} (seat ${id})`);
await close();
