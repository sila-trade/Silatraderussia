import { ANTI_DUMPING, inForce } from "@core/regulation/antidumping";
for (const m of ANTI_DUMPING) console.log([m.law, m.from, m.until ?? "(review)", inForce(m, "2027-01-15") ? "in force" : "NOT", Object.keys(m.origins).join(","), (m.goods.ru ?? "").slice(0, 60), m.paused ? "paused " + JSON.stringify(m.paused) : ""].join(" | "));
console.log(ANTI_DUMPING.length);
