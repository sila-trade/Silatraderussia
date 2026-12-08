import { spellOut } from "../spell";
import type { Bi } from "../../i18n";
import { type Cite, cite, citeText, INSTRUMENT } from "../law";

// What the bodies that control the goods at the border test them for, by kind of goods (conformity.ts reads it for each
// file): the tests a sample is checked for, what the inspector checks on every consignment, and where each is written.
// Россельхознадзор's groups rest on the EAEU's veterinary and quarantine acts (Решения КТС № 317, 318, Решение Совета
// ЕЭК № 157) and, for food of animal origin, on the technical regulations that set the limits (ТР ТС 021/2011, 033/2013,
// 034/2013). The other bodies' tests and inspections are requirements of kind "sampling" or "inspection" in
// requirements.ts, read for each file by regulation/index.ts.

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ru?: string): Bi => ({ en: spellOut(en), ru });
/** a text in English and Russian: the platform speaks Russian, and English stays the source of the wording */
const r = (en: string, ru: string): Bi => b(en, ru);

/** the acts the groups rest on, by their provisions */
const vet = (...a: string[]) => cite("cu-317-2010-current", ...a);
const plant = (...a: string[]) => cite("cu-318-2010-current", ...a);
const phyto = (...a: string[]) => cite("eec-157-2016", ...a);
const food = (...a: string[]) => cite("tr-ts-021", ...a);
const milk = (...a: string[]) => cite("tr-ts-033", ...a);
const meat = (...a: string[]) => cite("tr-ts-034", ...a);
const label = (...a: string[]) => cite("tr-ts-022", ...a);
/** a test resting on the corpus: its basis in words is the provisions it cites */
const test = (what: Bi, ...cs: Cite[][]): TestItem => { const all = cs.flat(); return { what, cite: all, basis: citeText(all).en }; };

/** A test: what it looks for, and where that is written (the provision that sets the limit or makes a failure unlawful). */
export type TestItem = { what: Bi; cite?: Cite[]; basis: string };
export type Source = { name: string; url: string };
/**
 * How a body asks the goods to show they are safe: "food", food of animal origin under veterinary control (the exporting
 * country's veterinary certificate is the proof, laboratory control by risk); "law", the requirements a body's own law
 * sets (requirements.ts), for goods or a body without groups of their own here.
 */
export type Scheme = "food" | "law";
/** `accepts`: for a "law" group, the documents its law asks (what the body takes as proof). */
export type Group = { id: string; agency: string; scheme: Scheme; hs: string[]; goods: Bi; tests: TestItem[]; inspect: Bi[]; note?: Bi; sources: Source[]; accepts?: Bi[] };

/** Россельхознадзор: the authority its groups are filed under (law-ru.ts). */
const RSN = "ru-rsn";

const MICRO = (what: Bi, ...cs: Cite[][]) => test(what, ...cs);
const CONTAMINANTS = (...cs: Cite[][]) => test(r("Toxic elements (lead, arsenic, cadmium, mercury) and the other contaminants with limits for this food", "Токсичные элементы (свинец, мышьяк, кадмий, ртуть) и иные контаминанты, нормируемые для этой продукции"), ...cs);
const RESIDUES = (...cs: Cite[][]) => test(r("Veterinary drug residues: antibiotics, hormones", "Остатки ветеринарных препаратов: антибиотики, гормоны"), ...cs);
/** what the inspector checks on every consignment of food under veterinary control */
const FOOD_INSPECT = [
  r("The goods match the veterinary certificate: items, places, weight, batches", "Товары соответствуют ветеринарному сертификату: наименования, места, вес, партии"),
  r("Labelling in Russian, with the date of manufacture and the shelf life", "Маркировка на русском языке, дата изготовления и срок годности"),
  r("Packages sound; the temperature kept in transport", "Упаковка не нарушена; температурный режим при перевозке соблюден"),
];

export const GROUPS: Group[] = [
  // ------------------------------------------------------------------ food of animal origin (Россельхознадзор)
  { id: "meat", agency: RSN, scheme: "food", hs: ["0201", "0202", "0203", "0204", "0205", "0206", "0208", "0209", "0210", "1601", "1602"], goods: r("Meat and meat products", "Мясо и мясная продукция"),
    tests: [MICRO(r("Microbiological limits: aerobic count, coliforms, salmonella, listeria", "Микробиологические показатели: КМАФАнМ, БГКП, сальмонеллы, листерии"), meat("A1_1-1", "A1_1-2")),
      CONTAMINANTS(meat("A1_3-1", "A1_3-2")), RESIDUES(meat("A1_5-1"))], inspect: [], sources: [] },
  { id: "poultry", agency: RSN, scheme: "food", hs: ["0207"], goods: r("Poultry meat", "Мясо птицы"),
    tests: [MICRO(r("Pathogens and the other microbiological limits set for this food", "Патогенные микроорганизмы и иные микробиологические показатели, нормируемые для этой продукции"), food("7")),
      CONTAMINANTS(food("7")), RESIDUES(food("7"))], inspect: [], sources: [] },
  { id: "fish", agency: RSN, scheme: "food", hs: ["0302", "0303", "0304", "0305", "0306", "0307", "0308", "0309", "1604", "1605"], goods: r("Fish and seafood", "Рыба и морепродукты"),
    tests: [MICRO(r("Pathogens and the other microbiological limits set for this food", "Патогенные микроорганизмы и иные микробиологические показатели, нормируемые для этой продукции"), food("7")),
      CONTAMINANTS(food("7")), test(r("Parasites", "Паразитологические показатели"), food("7"))], inspect: [], sources: [] },
  { id: "dairy", agency: RSN, scheme: "food", hs: ["0401", "0402", "0403", "0404", "0405", "0406"], goods: r("Milk and dairy products", "Молоко и молочная продукция"),
    tests: [MICRO(r("Microbiological limits: aerobic count, coliforms, pathogens, yeasts and moulds", "Микробиологические показатели: КМАФАнМ, БГКП, патогенные микроорганизмы, дрожжи и плесени"), milk("A1_8-1")),
      CONTAMINANTS(milk("A1_4")), RESIDUES(milk("A1_4"))], inspect: [], sources: [] },
  { id: "eggs-honey", agency: RSN, scheme: "food", hs: ["0407", "0408", "0409"], goods: r("Eggs and honey", "Яйца и мед"),
    tests: [MICRO(r("Pathogens and the other microbiological limits set for this food", "Патогенные микроорганизмы и иные микробиологические показатели, нормируемые для этой продукции"), food("7")),
      CONTAMINANTS(food("7")), RESIDUES(food("7"))], inspect: [], sources: [] },
  { id: "food", agency: RSN, scheme: "food", hs: [], goods: r("Food under veterinary control", "Пищевая продукция, подлежащая ветеринарному контролю"),
    tests: [MICRO(r("Pathogens and the other microbiological limits set for this food", "Патогенные микроорганизмы и иные микробиологические показатели, нормируемые для этой продукции"), food("7")),
      CONTAMINANTS(food("7"))], inspect: [], sources: [] },

  // ------------------------------------------------------------------ animals, feed and plants (Россельхознадзор)
  { id: "live-animals", agency: RSN, scheme: "law", hs: ["01", "0301"], goods: r("Live animals", "Живые животные"),
    tests: [test(r("Clinical examination at the point of entry and in quarantine", "Клинический осмотр в пункте пропуска и на карантине"), vet()),
      test(r("The tests the import permit and the veterinary requirements name for the animals' diseases", "Исследования на болезни животных, указанные в разрешении на ввоз и ветеринарных требованиях"), vet("A4-g1", "A4-g5", "A4-g7", "A4-g10", "A4-g14"))],
    inspect: [r("The animals' marks and numbers against the veterinary certificate", "Идентификация и число животных сверяются с ветеринарным сертификатом")], sources: [] },
  { id: "germplasm", agency: RSN, scheme: "law", hs: ["040711", "040719", "051110", "051199"], goods: r("Semen, embryos and hatching eggs", "Сперма, эмбрионы и инкубационные яйца"),
    tests: [test(r("Tests for infectious disease, on samples from every consignment", "Исследования на инфекционные болезни, на пробах от каждой партии"), vet("A4-g2", "A4-g3", "A4-g6", "A4-g8", "A4-g12", "A4-g14"))],
    inspect: [r("The veterinary certificate that they come from animals free of disease", "Ветеринарный сертификат о происхождении от здоровых животных")], sources: [] },
  { id: "feed", agency: RSN, scheme: "law", hs: ["2309"], goods: r("Animal feed", "Корма для животных"),
    tests: [test(r("Toxic elements and mycotoxins", "Токсичные элементы и микотоксины"), vet("A4-g35", "A4-g36", "A4-g37"))],
    inspect: [r("The veterinary certificate that the feed is free of infection", "Ветеринарный сертификат о благополучии корма")], sources: [] },
  { id: "plants", agency: RSN, scheme: "law", hs: ["06", "07", "08", "09", "10", "12", "14"], goods: r("Plants and plant products", "Растения и растительная продукция"),
    tests: [test(r("Quarantine pests, on samples where the inspection finds cause", "Карантинные объекты, на пробах, если досмотр выявляет основания"), phyto("A1-21"), plant("A2-1-1"))],
    inspect: [r("Checked against the phytosanitary certificate and the import permit where one is needed", "Сверка с фитосанитарным сертификатом и разрешением на ввоз, где оно требуется"), r("No soil and no quarantine pests", "Отсутствие почвы и карантинных объектов")], sources: [] },
  { id: "rsn", agency: RSN, scheme: "law", hs: [], goods: r("Goods under veterinary or plant quarantine control", "Подконтрольные и подкарантинные товары"),
    tests: [test(r("Examination at the point of entry for pests and signs of disease", "Досмотр в пункте пропуска на карантинные объекты и признаки болезней"), vet(), plant("A2-1-1"))],
    inspect: [r("Checked against the import permit and the exporting country's certificate", "Сверка с разрешением на ввоз и сертификатом страны-экспортера")], sources: [] },
];

// food: what the inspector checks on every consignment, with the labelling regulation behind the label; and the
// sources: the instruments the tests cite
/** A tariff line is food of animal origin under veterinary control (meat, poultry, fish, dairy, eggs and honey): food in
 * circulation only within its shelf life (ТР ТС 021/2011), shipped by batch with its expiry date. */
export const animalFood = (hs: string | undefined) => !!hs && GROUPS.some((g) => g.scheme === "food" && g.hs.some((p) => hs.startsWith(p)));

for (const g of GROUPS.filter((x) => x.scheme === "food")) {
  g.inspect = FOOD_INSPECT;
  const laws = [...new Set(["cu-317-2010", ...g.tests.flatMap((t) => (t.cite ?? []).map((c) => c.law)), ...label("4").map((c) => c.law)])];
  g.sources = laws.filter((id) => INSTRUMENT[id]).map((id) => ({ name: INSTRUMENT[id].title.en, url: INSTRUMENT[id].source }));
}
// the other groups: the sources are the instruments their tests cite
for (const g of GROUPS.filter((x) => x.scheme === "law")) {
  g.sources = [...new Set(g.tests.flatMap((t) => (t.cite ?? []).map((c) => c.law)))].filter((id) => INSTRUMENT[id]).map((id) => ({ name: INSTRUMENT[id].title.en, url: INSTRUMENT[id].source }));
}
