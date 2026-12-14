// RL seat probe (not in any suite): the core's answer for each customs-representative, customs and body-of-control seat
// (SEATS.csv S-20..S-36) on one road file to an inland post that reached customs. The screen and the API are not walked
// here (RL has no stand server); this is the policy column of "Every seat" check 2.
// Run: cd server && npx vitest run --dir <this folder> RL-seats --reporter=verbose --silent=false
import { beforeAll, beforeEach, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv, agenciesOn, agenciesAct } from "@core/env";
import { seed } from "@core/seed";
import { isLicensedOn, customsSees, canMarkReviewed, headsPost, canRecordRelease, canSetCustomsCode, agencySees, agencyActs, canPlanAgency } from "@core/policy";
import { approveBlockers } from "@core/procedure";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

it("seats: the core's answers", () => {
  const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD", eta: "2026-10-20",
    incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" } as NewShipment) as string;
  const s = st.shipments.find((x) => x.id === id)!;
  if (s.awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  console.log("env: agenciesOn", agenciesOn(), "agenciesAct", agenciesAct(), "post", s.post, "atCustoms-ish", JSON.stringify(s.customs ?? {}).slice(0, 120));
  // broker seats: admin+licence, member, licence being checked, left
  st.people["p-x-checking"] = { ...st.people["p-orlov"], id: "p-x-checking", admin: false, checking: true } as never;
  st.people["p-x-left"] = { ...st.people["p-orlov"], id: "p-x-left", admin: false, left: true } as never;
  for (const p of ["p-orlov", "p-kozlova", "p-x-checking", "p-x-left"]) {
    const a = { org: "tpartner", person: p };
    console.log("BROKER", p, "admin", !!st.people[p].admin, "isLicensedOn", isLicensedOn(st, a, s), "approveBlockers", approveBlockers(st, s, a).map((b) => b.code).join(","));
  }
  // customs seats
  for (const p of ["p-ivanova", "p-vasiliev", "p-petrov", "p-pogranichny"]) {
    const a = { org: "fts", person: p };
    console.log("CUSTOMS", p, "post", st.people[p].post ?? "-", "admin", !!st.people[p].admin, "sees", customsSees(st, a, s), "markReviewed", canMarkReviewed(st, a, s),
      "headsPost(lvovsky)", headsPost(st, a, "lvovsky"), "headsPost(own)", headsPost(st, a, st.people[p].post ?? ""), "recordRelease", canRecordRelease(st, a, s), "setCustomsCode", canSetCustomsCode(st, a));
  }
  // body-of-control seats
  for (const [org, p] of [["rsn", "p-belova"], ["rsn", "p-pkuznetsov"], ["rpn", "p-smirnova"], ["rpn", "p-ilebedev"]]) {
    const a = { org, person: p };
    console.log("AGENCY", org, p, "admin", !!st.people[p].admin, "sees", agencySees(st, a, s), "acts", agencyActs(st, a, s), "plan", canPlanAgency(st, a, s));
  }
});
