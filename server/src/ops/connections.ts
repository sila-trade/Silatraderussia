import type { Pool } from "pg";
import type { Config } from "../config";
import { CONNECTIONS, connectionState, switchable, type Connection, type ConnectionJob, type ConnectionState } from "../../../web/src/lib/sila/connections";
import { HOME } from "@core/home";
import type { Q } from "../db/q";
import type { Check, Jobs } from "./status";

// Sila's admin's switches on the jobs that read outside sources (QA RF-06): each job runs as the deployment's settings
// say until the admin switches it, and from then on as the admin said, whoever restarts the server. The jobs ask before
// each run, so a switch takes effect within a minute, with no deploy.

type Switch = { on: boolean; by: string; at: string };
let kept: { at: number; map: Map<string, Switch> } | null = null;

/** The admin's switches, looked up at most every 30 seconds. */
export async function switchesOf(q: Pool | Q, fresh = false): Promise<Map<string, Switch>> {
  if (!fresh && kept && Date.now() - kept.at < 30_000) return kept.map;
  const rows = (await (q as Pool).query<{ id: string; on: boolean; by: string; at: string }>("select id, \"on\", by, at from connection_switches")).rows;
  kept = { at: Date.now(), map: new Map(rows.map((r) => [r.id, { on: r.on, by: r.by, at: new Date(r.at).toISOString() }])) };
  return kept.map;
}

/** Whether a site that answers only from Russia can be read: the server runs there, or reads through the gateway there. */
export const readsRussia = (config: Pick<Config, "HOST_COUNTRY" | "RU_PROXY">) => config.HOST_COUNTRY === HOME.country || !!config.RU_PROXY;

/** Whether a job runs where nobody has switched it: as the deployment's settings say. */
export function jobByDefault(config: Config, job: ConnectionJob): boolean {
  switch (job) {
    case "regulation": return config.REGULATION_WATCH === "on";
    case "screening": return config.SCREENING === "on";
    case "diligence": return config.DILIGENCE === "on";
    case "registries": return config.REGISTRIES ? config.REGISTRIES === "on" : readsRussia(config);
    case "fx": return config.FX_RATES === "on";
    case "country-risk": return config.COUNTRY_RISK === "on";
    case "benchmarks": return config.BENCHMARKS === "on";
    case "anchoring": return !!(config.ANCHOR_RPC_URL && config.ANCHOR_CONTRACT && config.ANCHOR_KEY);
  }
}

/** Whether a job runs now: the admin's switch, or where there is none, `byDefault` (the deployment's settings, or what
 * the caller was built with). */
export async function jobOn(q: Pool | Q, job: ConnectionJob, byDefault: boolean): Promise<boolean> {
  return (await switchesOf(q)).get(job)?.on ?? byDefault;
}

/** The jobs as they run now, for the monitoring page and the alerts: what the server was built with, as switched. */
export async function jobsNow(q: Pool | Q, config: Config, built: Jobs): Promise<Jobs> {
  const sw = await switchesOf(q);
  const on = (job: ConnectionJob, was: boolean) => sw.get(job)?.on ?? was;
  return {
    ...built,
    screening: built.screening && on("screening", true),
    benchmarks: on("benchmarks", built.benchmarks),
    fx: on("fx", !!built.fx),
    countryRisk: on("country-risk", built.countryRisk ?? config.COUNTRY_RISK === "on"),
    regulationHours: on("regulation", !!built.regulationHours) ? (built.regulationHours ?? config.REGULATION_WATCH_EVERY_HOURS) : undefined,
    diligenceDays: on("diligence", !!built.diligenceDays) ? (built.diligenceDays ?? config.DILIGENCE_EVERY_DAYS) : undefined,
    registriesDays: on("registries", jobByDefault(config, "registries")) && readsRussia(config) ? config.REGISTRIES_EVERY_DAYS : undefined,
  };
}

/** Whether a connection's key or account is set on the server. */
function keyed(c: Connection, config: Config): boolean {
  if (c.id === "anchoring") return jobByDefault(config, "anchoring");
  return false;
}

export type ConnectionView = { id: string; state: ConnectionState; switchable: boolean; on: boolean; switched?: Switch; checks: Check[] };

/** Every connection where it stands, for Sila's admin: its state, whether the admin may switch it and how it is switched,
 * and the monitoring page's checks on it. */
export async function connectionsView(q: Pool | Q, config: Config, checks: Check[], jobs: Jobs): Promise<ConnectionView[]> {
  const sw = await switchesOf(q, true);
  const running = (job: ConnectionJob): boolean => {
    switch (job) {
      case "regulation": return !!jobs.regulationHours;
      case "screening": return jobs.screening;
      case "diligence": return !!jobs.diligenceDays;
      case "registries": return on(job);
      case "fx": return !!jobs.fx;
      case "country-risk": return !!jobs.countryRisk;
      case "benchmarks": return jobs.benchmarks;
      case "anchoring": return jobs.anchoring;
    }
  };
  const on = (job: ConnectionJob) => sw.get(job)?.on ?? jobByDefault(config, job);
  return CONNECTIONS.map((c) => {
    const mine = c.checks ? checks.filter((x) => x.name === c.checks || (c.checks!.endsWith(":") && x.name.startsWith(c.checks!) && x.name !== "regulation:review")) : [];
    const isOn = !!c.job && running(c.job);
    return { id: c.id, state: connectionState(c, { on: isOn, inRussia: readsRussia(config), keyed: keyed(c, config), checks: mine }), switchable: switchable(c), on: isOn,
      ...(c.job && sw.get(c.job) ? { switched: sw.get(c.job) } : {}), checks: mine };
  });
}

/** Switch a job on or off, as Sila's admin `by` says. */
export async function setSwitch(q: Pool | Q, job: ConnectionJob, on: boolean, by: string) {
  await (q as Pool).query(`insert into connection_switches (id, "on", by, at) values ($1, $2, $3, now()) on conflict (id) do update set "on" = excluded."on", by = excluded.by, at = now()`, [job, on, by]);
  kept = null;
}
