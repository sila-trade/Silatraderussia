// t4's world: the demo seed plus the audit's own companies (ООО «Т4 …»), each cloned from a seeded one of its kind, with
// its papers; written as JSON for POST /api/test/reset { state } on the t4 stand only.
import fs from "node:fs";
import { scenarioState } from "../src/core/fixtures";
const st: any = scenarioState("demo");
const clone = (from: string, id: string, f: (o: any) => void) => { const o = structuredClone(st.orgs[from]); o.id = id; f(o); st.orgs[id] = o; return o; };
clone("gorizont", "t4imp", (o) => { o.name = { en: "T4 Baltika Foods Trading LLC", ru: "ООО «Т4 Балтика Фудс Трейдинг»" }; o.short = { en: "T4 Baltika Foods", ru: "Т4 Балтика Фудс" };
  o.city = { en: "Saint Petersburg", ru: "Санкт-Петербург" }; o.email = "t4-importer@t4.az.test"; o.ids = { cr: "1137816442301", customsCode: "7816442302", kpp: "781601001" }; o.partners = []; });
clone("gorizont", "t4imp2", (o) => { o.name = { en: "T4 Gorizont Trade LLC", ru: "ООО «Т4 Горизонт Трейд»" }; o.short = { en: "T4 Gorizont", ru: "Т4 Горизонт Трейд" };
  o.email = "t4-importer2@t4.az.test"; o.ids = { cr: "1197705482369", customsCode: "7705482363", kpp: "770501001" }; o.partners = []; });
clone("tpartner", "t4brk", (o) => { o.name = { en: "T4 Oazis Customs Broker LLC", ru: "ООО «Т4 Оазис Таможенный Брокер»" }; o.short = { en: "T4 Oazis", ru: "Т4 Оазис" };
  o.email = "t4-broker@t4.az.test"; o.ids = { cr: "1157847214535", customsCode: "7817452134", kpp: "781701001", brokerLicence: "1499/00" }; });
const people = Object.values(st.people) as any[];
const person = (from: string, id: string, org: string, name: [string, string], email: string, admin: boolean) => {
  const p = structuredClone(st.people[from]); Object.assign(p, { id, org, name: { en: name[0], ru: name[1] }, email, admin }); st.people[id] = p; };
person("p-sokolova", "p-t4-imp", "t4imp", ["Irina Smirnova", "Ирина Смирнова"], "t4-importer@t4.az.test", true);
person("p-volkov", "p-t4-imp-clerk", "t4imp", ["Pavel Orlov", "Павел Орлов"], "t4-clerk@t4.az.test", false);
person("p-sokolova", "p-t4-imp2", "t4imp2", ["Anna Kuznetsova", "Анна Кузнецова"], "t4-importer2@t4.az.test", true);
const brokerAdmin = people.find((p) => p.org === "tpartner" && p.admin)!;
person(brokerAdmin.id, "p-t4-brk", "t4brk", ["Oleg Brokerov", "Олег Брокеров"], "t4-broker@t4.az.test", true);
// the papers, cloned from the seeded company of the same kind (st.papers and their documents)
for (const [from, to] of [["gorizont", "t4imp"], ["gorizont", "t4imp2"], ["tpartner", "t4brk"]]) {
  for (const pp of (st.papers as any[]).filter((x) => x.org === from)) {
    const d = structuredClone(st.docs[pp.doc]); const id = `DOC-${to.toUpperCase()}-${pp.type}`;
    const number = pp.type === "CR" ? st.orgs[to].ids.cr : pp.type === "CBL" ? "1499/00" : pp.number;
    Object.assign(d, { id, number, issuer: to, submittedBy: to, holder: to, person: Object.values(st.people).find((x: any) => x.org === to && x.admin)?.id ?? "" });
    st.docs[id] = d; st.papers.push({ ...pp, org: to, number, doc: id });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(st));
console.log(Object.keys(st.orgs).length, "orgs", Object.keys(st.people).length, "people", (st.papers as any[]).filter((x) => x.org.startsWith("t4")).map((x) => `${x.org}:${x.type}`).join(","));
