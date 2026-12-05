import pg from "pg";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import WebSocket from "ws";
import * as schema from "./schema";
import { databaseUrl } from "../config";

// One adapter, two drivers (docs/adr/0006): `pg` over TCP wherever Postgres is reachable directly, and Neon's
// WebSocket driver where only HTTPS leaves the network. Both give the same Drizzle API and the same `pg`-style pool.

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type Pool = pg.Pool;

/** Numeric columns as numbers, timestamps as ISO strings: what the rules expect. */
pg.types.setTypeParser(20, (v) => Number(v)); // int8
pg.types.setTypeParser(1700, (v) => Number(v)); // numeric
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString()); // timestamptz

export async function connect(url: string, driver: "pg" | "neon", max = 10): Promise<{ db: Db; pool: Pool; close: () => Promise<void> }> {
  url = databaseUrl(url, process.env.DB_NAME);
  if (driver === "neon") {
    neonConfig.webSocketConstructor = await proxiedWebSocket();
    // a request waits for a connection a while (the database may be waking), never for ever
    const pool = new NeonPool({ connectionString: url, max, connectionTimeoutMillis: 30_000 }) as unknown as Pool;
    pool.on("error", dropped).on("connect", held);
    const db = drizzleNeon(pool as unknown as NeonPool, { schema }) as unknown as Db;
    return { db, pool, close: () => pool.end() };
  }
  const ssl = /sslmode=(require|verify-full|verify-ca)/.test(url) ? { rejectUnauthorized: true } : undefined;
  const pool = new pg.Pool({ connectionString: url.replace(/[?&]sslmode=[^&]+/, (m) => (m.startsWith("?") ? "?" : "")).replace(/\?$/, ""), max, ssl, application_name: "sila", connectionTimeoutMillis: 30_000 });
  pool.on("error", dropped).on("connect", held);
  const db = drizzlePg(pool, { schema });
  return { db, pool, close: () => pool.end() };
}

/**
 * An idle connection the database closed (Neon closes them when it sleeps, a restart, a network blip): the pool drops
 * it and opens a new one on the next query. Without this, the pool's error would stop the server.
 */
const dropped = (e: Error) => { console.warn(`database: an idle connection closed (${e.message}); the next query opens a new one`); };
/** A connection lost while in use (tx, snapshot, a lock): its query fails and the pool drops it on release. Without a
 * listener its error would stop the server (QA AR-01). */
const held = (c: pg.PoolClient) => c.on("error", (e) => console.warn(`database: a connection in use closed (${e.message})`));

/** Neon over WebSocket, through the HTTPS proxy when one is set (CI and sandboxes). */
async function proxiedWebSocket(): Promise<typeof WebSocket> {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!proxy) return WebSocket;
  const { HttpsProxyAgent } = await import("https-proxy-agent");
  const agent = new HttpsProxyAgent(proxy);
  return class extends WebSocket {
    constructor(address: string | URL, protocols?: string | string[]) { super(address, protocols, { agent }); }
  } as unknown as typeof WebSocket;
}
