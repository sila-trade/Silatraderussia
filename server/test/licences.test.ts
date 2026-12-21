import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { establishmentOnPermit, factsOf, lawConditions, recheck, retariff } from "@core/engine";
import { docFields } from "@core/doc-fields";
import { requirementsAt } from "@core/regulation";
import { tariffLines } from "@core/tariff";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A body whose registration, licence or document of conformity the goods need has no desk on Sila: the importer
// obtains it in the body's own system and puts it on the file, and Sila checks it against the consignment (in force on
// arrival). Where the EAEU's single list names the goods only in part (a licence of the Ministry of Industry and Trade,
// the FSB's notification on encryption), Sila can't tell from the code whether the goods are the ones it names: the
// requirement stands on the file as a condition, never asked of everyone.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[]) => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes, payment: "open", billKind: "paper", etd: day(10), eta: day(30), share: false })) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a body's registration or document of conformity is a document the importer puts on the file", () => {
  it("medicines: the registration certificate, the importer's, before the goods ship", () => {
    const it = file(open(["3004900008"])).checklist.find((i) => i.type === "REGCERT")!;
    expect(it).toMatchObject({ owner: "gorizont", due: "before_shipping", rule: "G-REGCERT" });
  });

  it("medicines: who may import them (61-ФЗ ст. 48) and the labelling under Decree No. 1556 stand as conditions; a vaccine too", () => {
    for (const code of ["3004900008", "3002410000", "3002150000"]) {
      const c = lawConditions(file(open([code])));
      expect(c.find((r) => r.id === "medicine-importer")?.cite.some((x) => x.law === "ru-fz-61-2010" && x.art === "48"), code).toBe(true);
      expect(c.find((r) => r.id === "marking-medicines")?.cite.some((x) => x.law === "ru-pp-1556-2018"), code).toBe(true);
    }
    expect(lawConditions(file(open(["1001990000"]))).map((r) => r.id)).not.toContain("medicine-importer");
  });

  it("CITES: a sturgeon's code asks the exporter's permit, not Russia's import permit; a species the invoice names asks by its appendix; goods of none ask nothing", () => {
    const rules = (s: ReturnType<typeof file>) => s.checklist.map((i) => i.rule ?? "");
    const caviar = file(open(["1604310000"]));
    expect(rules(caviar)).toContain("G-CITES");
    expect(rules(caviar)).not.toContain("G-CITES-IMP");
    expect(caviar.checklist.find((i) => i.rule === "G-CITES")).toMatchObject({ type: "CITES", owner: "ningbo", due: "before_shipping" });
    // (a parrot of Appendix II: the exporter's permit; one of Appendix I: Russia's import permit as well, the importer's)
    const parrot = file(open(["0106320090"]));
    expect(rules(parrot)).not.toContain("G-CITES");
    parrot.lines[0].desc = { en: "Blue-and-yellow macaw, Ara ararauna, live", ru: "Попугай ара" };
    retariff(st, parrot);
    expect(rules(parrot)).toContain("G-CITES");
    expect(rules(parrot)).not.toContain("G-CITES-IMP");
    parrot.lines[0].desc = { en: "Scarlet macaw, Ara macao, live", ru: "Ара красный" };
    retariff(st, parrot);
    expect(rules(parrot)).toEqual(expect.arrayContaining(["G-CITES", "G-CITES-IMP"]));
    expect(parrot.checklist.find((i) => i.rule === "G-CITES-IMP")).toMatchObject({ type: "CITES", owner: "gorizont", due: "before_shipping" });
    // (the budgerigar is the one Psittaciformes leaves out; wheat is no species of the table)
    parrot.lines[0].desc = { en: "Budgerigar, Melopsittacus undulatus, live" };
    retariff(st, parrot);
    expect(rules(parrot)).not.toContain("G-CITES");
    expect(rules(file(open(["1001990000"])))).not.toContain("G-CITES");
  });

  it("radio-electronic means built into other goods (section 2.16, note 2): an unmanned aircraft whose invoice names its transmitter asks the permit document; one that names none, or other goods, nothing", () => {
    const drone = file(open(["8806210009"]));
    expect(drone.checklist.map((i) => i.rule)).not.toContain("G-AGENCY");
    drone.lines[0].desc = { en: "Quadcopter with a built-in 2.4 GHz radio transmitter", ru: "Квадрокоптер со встроенным радиопередатчиком 2,4 ГГц" };
    retariff(st, drone);
    const it = drone.checklist.find((i) => i.rule === "G-AGENCY");
    expect(it).toMatchObject({ type: "AGENCY", owner: "gorizont", due: "before_shipping", agencies: [11] });
    drone.lines[0].desc = { en: "Quadcopter airframe, spare" };
    retariff(st, drone);
    expect(drone.checklist.map((i) => i.rule)).not.toContain("G-AGENCY");
    // (a radio transmitter named of goods that aren't aircraft is the code's own question: the tariff names them)
    const shoes = file(open(["6403999300"]));
    shoes.lines[0].desc = { en: "Shoes with a radio transmitter" };
    retariff(st, shoes);
    expect(shoes.checklist.map((i) => i.rule)).not.toContain("G-AGENCY");
  });

  it("LED lamps: the certificate of conformity, before the declaration; one that runs out before the goods arrive is no certificate for them", () => {
    const id = open(["9405420039"]);
    const it = file(id).checklist.find((i) => i.type === "COC")!;
    expect(it).toMatchObject({ owner: "gorizont", due: "before_declaration", rule: "G-COC" });
    FORM.submitDocument(st, imp, id, it.key, { name: "coc.pdf", size: 1000 }, "member", undefined, { number: "ЕАЭС RU С-CN.АБ12.В.01234/26", validUntil: day(20).slice(0, 10), issuingBody: "An accredited certification body" });
    const s = file(id);
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "fail" });
    // one for serial production runs five years at most, unless its technical regulation says otherwise (Решение Коллегии
    // ЕЭК № 44, пп. 79, 112): one dated to run twenty is flagged, never held (QA DOP-03)
    const coc = st.docs[file(id).checklist.find((i) => i.type === "COC")!.doc!];
    coc.date = AT; coc.validUntil = "2046-10-01";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "warn", docs: [coc.id] });
    expect(s.checks.find((c) => c.key === "validity")!.detail.en).toMatch(/runs to .*2046.*more than five years after its issue/);
    coc.validUntil = "2031-10-01";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "pass" });
    // its applicant, as the document names it: the importer, or the goods' maker or its authorised representative; any
    // other is flagged, never held (Решение Совета ЕЭК № 130, п. 10; QA DOP-02)
    expect(docFields("COC").map((r) => r.key)).toContain("applicant");
    coc.applicant = "Kolos Foods Co.";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "applicant")).toMatchObject({ state: "warn", docs: [coc.id] });
    expect(s.checks.find((c) => c.key === "applicant")!.detail.en).toMatch(/applicant Kolos Foods Co\. is neither the importer .+ nor the goods' maker/);
    coc.applicant = `${st.orgs.gorizont.name.en.toUpperCase()} LLC`;
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "applicant")).toMatchObject({ state: "pass" });
    // (as a Russian certificate prints it: the short name, then its numbers)
    coc.applicant = `${st.orgs.gorizont.short.ru ?? st.orgs.gorizont.short.en}, ИНН 7701234567`;
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "applicant")).toMatchObject({ state: "pass" });
    expect(s.checklist.find((i) => i.type === "COC")!.state).not.toBe("needs_correction");
  });

  it("goods no body's document is asked of need none on the file", () => {
    const s = file(open(["6907211000"]));
    expect(s.checklist.some((i) => ["REGCERT", "COC", "DOCONF", "SGR", "TYPE", "AGENCY"].includes(i.type))).toBe(false);
  });
});

describe("a licence the single list sets on goods it names only in part", () => {
  it("smartphones: the FSB's notification on encryption and Roskomnadzor's conclusion apply as the bodies' lists say, never asked", () => {
    const s = file(open(["8517130000"]));
    expect(s.checklist.some((i) => i.type === "AGENCY")).toBe(false);
    const lines = tariffLines(s.lines)!;
    const fsb = requirementsAt("ru-fsb", lines, factsOf(s)).map((x) => x.r), rkn = requirementsAt("ru-rkn", lines, factsOf(s)).map((x) => x.r);
    expect(fsb.map((r) => r.id)).toEqual(["encryption"]);
    expect(rkn.map((r) => r.id)).toEqual(["radio"]);
    for (const r of [...fsb, ...rkn]) expect([r.id, !!r.onList, !!r.ask]).toEqual([r.id, true, false]);
  });
});

// Решение Коллегии ЕЭК № 30's own regulations say which document releases each section's goods for domestic consumption:
// a licence of the Ministry of Industry and Trade for some; for precious stones and metals the act of state control (their
// licence is for export), by Gokhran and the Federal Assay Chamber (Указ Президента РФ № 1137, Положение, п. 19); for
// radio-electronic means their record in the EEC's register or a licence; for weapons the conclusion on Decision No. 45's
// form (QA RG-03, RG-04, RG-05). Each stands as a condition on the goods, never held.
describe("each section's goods released on the document its own regulation names", () => {
  const at = (body: string, codes: string[]) => { const s = file(open(codes)); return requirementsAt(body, tariffLines(s.lines)!, factsOf(s)).map((x) => x.r); };
  it("gold in bars: the Assay Chamber's act of state control at a specialised post, no licence; rough diamonds: Gokhran's act and the Kimberley certificate", () => {
    const gold = at("ru-assay", ["7108120001"]);
    expect(gold.map((r) => r.id)).toEqual(["precious-metals"]);
    expect(gold[0].what.ru).toMatch(/акта государственного контроля/);
    expect(gold[0].onList!.ru).toMatch(/подается на специализированный таможенный пост лицом, состоящим на специальном учете/);
    expect(at("ru-minpromtorg", ["7108120001"])).toEqual([]);
    expect(lawConditions(file(open(["7108120001"]))).map((r) => r.id)).toContain("precious-metals");
    const stones = at("ru-gokhran", ["7102100000"]);
    expect(stones.map((r) => r.id)).toEqual(["precious-stones"]);
    expect(stones[0].what.ru).toMatch(/Кимберлийского процесса/);
    // (an ore of non-ferrous metals holding precious metals, section 2.10's table 2: a licence for export only, nothing on import)
    expect(at("ru-assay", ["2603000000"])).toEqual([]);
  });

  it("radio: the register's record or a licence for release, the conclusion for other procedures; weapons: the conclusion, not a licence", () => {
    const radio = at("ru-rkn", ["8517130000"])[0];
    expect(radio.what.ru).toMatch(/единый реестр ЕЭК или лицензии.*заключение радиочастотной службы — для переработки, временного ввоза/);
    const arms = at("ru-rosgvardia", ["9302000000"])[0];
    expect([arms.id, arms.kind]).toEqual(["weapons", "approval"]);
    expect(arms.what.ru).toMatch(/заключения \(разрешительного документа\) по форме, утвержденной Решением Коллегии ЕЭК от 16\.05\.2012 № 45/);
    expect(arms.onList!.ru).toMatch(/ножи товарной позиции 8211 и антиквариат — только если они являются оружием/);
  });
});

// Goods bearing a trademark come in with its rightholder's consent, or, without it, as parallel import of the groups the
// Ministry of Industry and Trade lists (ГК РФ ст. 1487; ПП РФ № 506; ТК ЕАЭС ст. 124). Whose mark it is and whether it
// consented the importer knows, so it stands as a condition on a line whose invoice names a trademark (QA RC-11).
describe("goods bearing a trademark", () => {
  it("a line whose invoice names a trademark carries the rightholder's consent or the parallel-import list as a condition; one naming none or saying it bears none, nothing", () => {
    const s = file(open(["8516500000"]));
    expect(lawConditions(s).map((r) => r.id)).not.toContain("trademark");
    // (a field saying the goods bear none, as box 31 writes it, names none: raw sugar in bulk, audit R2-109)
    for (const none of ["отсутствует", "Товарный знак отсутствует", "N/A", "no brand", "—"]) {
      s.lines[0].brand = none;
      expect(lawConditions(s).map((r) => r.id)).not.toContain("trademark");
    }
    s.lines[0].brand = "Midea";
    const tm = lawConditions(s).find((r) => r.id === "trademark")!;
    expect([tm.kind, tm.condition]).toEqual(["approval", true]);
    expect(tm.what.ru).toMatch(/^Товары с товарным знаком ввозятся с согласия правообладателя; без него — только товары \(группы товаров\) из перечня Минпромторга России/);
  });
});

// A vehicle or self-propelled machine the recycling fee is due on (ПП № 1291, № 81) is registered on its electronic
// passport, current once customs reports its release and the fee paid (Решение Коллегии ЕЭК № 122, п. 6 «б»; QA RG-11).
describe("a vehicle or machine the recycling fee is due on", () => {
  it("an excavator's file says its electronic passport becomes current on customs' report of release and of the fee paid; a fan's, nothing", () => {
    const ep = lawConditions(file(open(["8429521001"]))).find((r) => r.id === "recycling-passport");
    expect([ep?.stage, ep?.what.ru]).toEqual(["after-release", expect.stringMatching(/^Электронный паспорт \(ЭПТС — транспортного средства, ЭПСМ — самоходной машины\) получает статус «действующий»/)]);
    expect(lawConditions(file(open(["8414510000"]))).map((r) => r.id)).not.toContain("recycling-passport");
  });
});

describe("goods under veterinary control: the establishment and the consignment's veterinary document", () => {
  // (frozen beef: Rosselkhoznadzor's goods; QA RG-09)
  it("the certificate's establishment is checked against the permit's; once delivered, the consignee closes the eVSD in Mercury within 24 hours", () => {
    const id = open(["0202309008"]);
    const s = file(id);
    expect(lawConditions(s).find((r) => r.id === "vet-mercury")?.what.ru).toMatch(/^Получатель гасит транспортный ветеринарный сопроводительный документ во ФГИС «Меркурий» в течение 24 часов/);
    const send = (t: string, e: Record<string, unknown>) => FORM.submitDocument(st, imp, id, file(id).checklist.find((i) => i.type === t)!.key, { name: `${t}.pdf`, size: 1000 }, "member", undefined, { number: `${t}-1`, ...e });
    send("IMPPERMIT", { validUntil: day(300).slice(0, 10), establishments: "BR-SIF 1234; BR-SIF 4400" });
    expect(establishmentOnPermit(st, file(id))).toBeUndefined();
    send("VET", { establishment: "br sif-4400" });
    expect(establishmentOnPermit(st, file(id))).toMatchObject({ est: "br sif-4400", ok: true });
    send("VET", { establishment: "BR-SIF 9001" });
    recheck(st, file(id));
    expect(file(id).checks.find((c) => c.key === "establishment")).toMatchObject({ state: "warn" });
    expect(file(id).checks.find((c) => c.key === "establishment")!.detail.ru).toBe("В документе «ветеринарный сертификат» указано предприятие BR-SIF 9001, а в документе «разрешение на ввоз (Россельхознадзор)» — BR-SIF 1234 или BR-SIF 4400. Ввоз допускается с предприятий, включенных в Реестр и указанных в разрешении: Россельхознадзор проверяет это в пункте пропуска (Положение о едином порядке ветеринарного контроля, п. 3.16, 6.1)");
  });
});
