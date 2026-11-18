import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { connect } from "../src/db/client";
import { Bus, type Change } from "../src/http/bus";

// More than one instance of Sila: a change made on one reaches the people watching on another, through Postgres, and
// only those allowed to hear it; a wake for the mailer reaches the worker on its own instance.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { ({ pool, close } = await connect(process.env.DATABASE_URL!, "pg", 8)); });
afterAll(async () => { await close(); });

const heard = (bus: Bus, viewer: Parameters<Bus["subscribe"]>[0]) => {
  const got: Change[] = [];
  bus.subscribe(viewer, (e) => got.push(e));
  return got;
};
const settle = () => new Promise((r) => setTimeout(r, 300));

describe("the change bus over Postgres", () => {
  it("carries a change from one instance to the viewers on another, and only to theirs", async () => {
    const web1 = new Bus(), web2 = new Bus();
    await web1.overPostgres(pool);
    await web2.overPostgres(pool);
    const importer = heard(web2, { kind: "member", org: "o-importer", person: "p1", ws: "trade" } as never);
    const other = heard(web2, { kind: "member", org: "o-other", person: "p2", ws: "trade" } as never);
    const supplier = heard(web2, { kind: "link", shipment: "s-1" } as never);
    web1.publish({ orgs: ["o-importer"], shipments: ["s-1"] });
    await settle();
    expect(importer).toEqual([{ orgs: ["o-importer"], shipments: ["s-1"] }]);
    expect(supplier).toHaveLength(1);
    expect(other).toHaveLength(0);
    web1.stop(); web2.stop();
  });

  it("wakes the mailer on the worker's instance", async () => {
    const web = new Bus(), worker = new Bus();
    await web.overPostgres(pool);
    await worker.overPostgres(pool);
    let woken = 0;
    worker.onMail(() => { woken++; });
    web.wakeMailer();
    await settle();
    expect(woken).toBe(1);
    web.stop(); worker.stop();
  });
});
