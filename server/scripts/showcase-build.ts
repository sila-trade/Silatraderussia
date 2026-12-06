// Build the showcase's files (server/data/showcase.json.gz) from the walks' saved states. Run in the Linux runner:
//   JOURNEY_STATES=/tmp/js-<part> SILA_WALKS=quick npx vitest run test/journeys-<part>.test.ts   (each part a case takes)
//   npx tsx scripts/showcase-build.ts <picked.json>
// picked.json: [{ c, ru, dir, f }], the case, what it shows (Russian) and the walk's state it is taken from
// (/tmp/<dir>/<f>). Each file is taken with everything that is its own (documents, requests, bank sets, messages,
// notices, e-mails) and given ids of its own, so the files of every walk sit in one world (core/showcase.ts loads them).
import fs from "node:fs";
import zlib from "node:zlib";
import type { State } from "@core/types";

type Pick = { c: string; ru: string; dir: string; f: string };
const picked: Pick[] = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const out: { n: string; ru: string; now: number; part: Partial<State> }[] = [];
let base: State | undefined;

picked.forEach((p, i) => {
  const d = JSON.parse(fs.readFileSync(`/tmp/${p.dir}/${p.f}`, "utf8")) as { now: number; id: string; st: State };
  const st = d.st, id = d.id;
  base ??= st;
  const s = st.shipments.find((x) => x.id === id)!;
  const mine = (x: unknown) => JSON.stringify(x).includes(id);
  const part: Partial<State> = {
    shipments: [s],
    docs: Object.fromEntries(Object.entries(st.docs).filter(([k, x]) => x.shipment === id || s.docs.includes(k))),
    requests: st.requests.filter((r) => r.shipment === id),
    bankSets: (st.bankSets ?? []).filter((x) => x.shipment === id),
    messages: st.messages.filter((m) => m.shipment === id),
    notices: st.notices.filter(mine),
    mails: st.mails.filter((m) => m.shipment === id || mine(m)),
    reviews: st.reviews.filter((r) => r.shipment === id),
    // (what the walk added to the world beyond its file: companies it registered, their people, papers, appointments)
    orgs: Object.fromEntries(Object.entries(st.orgs).filter(([k]) => !base!.orgs[k])),
    people: Object.fromEntries(Object.entries(st.people).filter(([k]) => !base!.people[k])),
    mandates: st.mandates.filter((m) => !base!.mandates.some((b) => b.id === m.id)),
    verifications: st.verifications.filter((v) => !base!.verifications.some((b) => b.id === v.id)),
    papers: st.papers.filter((x) => !base!.papers.some((b) => b.doc === x.doc)),
  };
  for (const x of part.papers!) if (st.docs[x.doc]) part.docs![x.doc] = st.docs[x.doc];
  // the ids of what is the file's own, each with this case's mark, wherever they are written (hrefs, links too)
  const n = `SF-26-${String(501 + i).padStart(4, "0")}`, mark = `X${String(i + 1).padStart(2, "0")}`;
  const ids = new Map<string, string>([[id, n]]);
  for (const k of Object.keys(part.docs!)) if (!base!.docs[k]) ids.set(k, `${k}-${mark}`);
  for (const xs of [part.requests, part.bankSets, part.messages, part.notices, part.mails, part.reviews, part.mandates, part.verifications] as { id: string }[][]) for (const x of xs) ids.set(x.id, `${x.id}-${mark}`);
  for (const r of part.requests!) if (r.token) ids.set(r.token, `${r.token}${mark.toLowerCase()}`);
  // (and its documents' own numbers, each walk numbering from 1: the same invoice number on two files is a finding,
  // engine.ts reusedOn; a whole value only, where a number is a field or a file's reference)
  const numbers = new Map(Object.entries(part.docs!).filter(([k, x]) => !base!.docs[k] && (x.number?.length ?? 0) >= 3 && !part.papers!.some((y) => y.doc === k)).map(([, x]) => [x.number!, `${x.number}-D${String(i + 1).padStart(2, "0")}`]));
  const keys = [...ids.keys()].sort((a, b) => b.length - a.length);
  const swap = (x: unknown): unknown => typeof x === "string" ? numbers.get(x) ?? keys.reduce((t, k) => (t.includes(k) ? t.split(k).join(ids.get(k)!) : t), x)
    : Array.isArray(x) ? x.map(swap) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [swap(k) as string, swap(v)])) : x;
  out.push({ n, ru: p.ru, now: d.now, part: swap(part) as Partial<State> });
  console.log(n, p.c, JSON.stringify(part).length);
});
const json = JSON.stringify(out);
fs.writeFileSync("data/showcase.json.gz", zlib.gzipSync(json, { level: 9 }));
// the list of cases, for whoever shows the product
fs.writeFileSync("data/showcase-cases.md", ["# Демо: что где смотреть", "", "Аккаунт `demo`. Номер досье → что показывает.", "",
  "| Досье | Случай |", "|---|---|", ...out.map((x) => `| ${x.n} | ${x.ru} |`), ""].join("\n"));
console.log(`${out.length} files, ${json.length} bytes, ${fs.statSync("data/showcase.json.gz").size} gzipped`);
