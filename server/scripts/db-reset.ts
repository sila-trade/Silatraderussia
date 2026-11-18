import { sql } from "drizzle-orm";
import { connect } from "../src/db/client";
import { migrate } from "../src/db/migrate";

// Drop everything in Sila's database and apply the migrations again. Development, test and staging only.
if (process.env.NODE_ENV === "production") throw new Error("db-reset is refused in production");
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const driver = (process.env.DB_DRIVER ?? "pg") as "pg" | "neon";
const { db, close } = await connect(url, driver, 1);
const [{ name }] = (await db.execute(sql`select current_database() as name`)).rows as { name: string }[];
if (!/^sila/.test(name)) throw new Error(`refusing to reset database "${name}": Sila's databases are named sila*`);
await db.execute(sql`drop schema if exists drizzle cascade`);
await db.execute(sql`drop schema public cascade`);
await db.execute(sql`create schema public`);
await migrate(db, driver);
console.log(`reset ${name}`);
await close();
