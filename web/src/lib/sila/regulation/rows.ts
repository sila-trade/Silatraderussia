// The rows of the technical regulations' lists (the EEC Board's decisions listing, per regulation, the products whose
// customs declaration is filed with a certificate or a declaration of conformity), as the rules read them. Every list is
// applied by the code and the product's name both: a code under a row is not yet the row's products. Where the code
// settles it, the row asks its document of the goods unless the declarant says they aren't its products; where it
// doesn't, the declarant says whether they are (ТК ЕАЭС ст. 84: what the goods are is the declarant's to state, QA RG-07).

/** A list row as the rules read it (tariff.ts ListedRow has these): its regulation, the document it asks, whether the
 * list names the code only in part («из»), and, where the declarant said so, that the goods are its products. */
export type RowAsk = { reg: string; doc: "certificate" | "declaration" | "sgr"; part: boolean; yes?: true };

/**
 * The regulations whose products are what they are for or whom they are for, not what their code says: products for
 * children and adolescents (ТР ТС 007/2011), personal protective equipment (ТР ТС 019/2011), fire safety and
 * fire-fighting equipment (ТР ЕАЭС 043/2017), products for civil defence and emergencies (ТР ЕАЭС 050/2021), and
 * specialised (dietetic) food (ТР ТС 027/2012, Решение Коллегии ЕЭК № 166, whose «Сыры и творог | 0406» names the
 * specialised cheeses, not every cheese: QA L4-08). Their lists name the codes ordinary goods are declared under too:
 * men's trousers under a children's row, shoes under a firefighter's (QA RG-07), as a medical device is what the goods
 * are for (QA RG-08).
 */
export const BY_PURPOSE = ["007/2011", "019/2011", "027/2012", "043/2017", "050/2021"];

/**
 * The rows whose products are vehicles' components: every row of ТР ТС 018/2011's list but the vehicles' own (a wheeled
 * vehicle's conformity is its type approval, lists.ts ROAD_VEHICLES), and the tractors' and trailers' components of ТР
 * ТС 031/2012. A component is the regulation's only where it is for such a vehicle (ТР ТС 018/2011 п. 2, ТР ТС 031/2012
 * ст. 1), while their lists name the codes of ordinary goods: household sockets under a vehicle's switchgear row, a
 * bakery's water doser under the brakes' and the tractors' gauges (the real shipments' run). The code settles it only
 * where the tariff's own name of the line says its goods are for vehicles (`FOR_VEHICLES`): parts of motor vehicles,
 * their lighting, their tyres.
 */
export const componentRow = (r: { reg: string; name: string }) => r.reg === "018/2011" || (r.reg === "031/2012" && /^компоненты/i.test(r.name.trim()));
/** A tariff line's name (its heading, subheading and own text) that says its goods are for vehicles. */
export const FOR_VEHICLES = /транспортн|автомобил|мотоцикл|мопед|трактор|прицеп|велосипед|шасси|кузов/i;
/** Whether a list row names the line's goods only in part: the list says «из», or the row's products are vehicles'
 * components and the line's name doesn't say its goods are for vehicles (`named`: the line's tariff name). */
export const rowInPart = (r: { reg: string; name: string }, listedInPart: boolean, named: string) => listedInPart || (componentRow(r) && !FOR_VEHICLES.test(named));

/** A row the code alone doesn't settle: named «из», or of a regulation whose products are what they are for. The
 * declarant says whether the goods are its products; until then it asks nothing. */
export const rowQuestion = (r: Pick<RowAsk, "reg" | "part">) => r.part || BY_PURPOSE.includes(r.reg);

/** The rows that ask their document of a line: those the code settles, and those the declarant said name its goods (a
 * row it said doesn't is off the line already, tariff.ts tariffLines). */
export const rowsStanding = <T extends RowAsk>(rows: T[] = []): T[] => rows.filter((x) => !rowQuestion(x) || !!x.yes);

/**
 * The regulations whose document of a kind a line's rows ask, each in the form that regulation's list asks it: a
 * certificate where a row of the regulation that stands asks one; a declaration where its rows that stand ask only
 * declarations; a state registration certificate («sgr») where a row of the specialised food list that stands asks one. A
 * certificate to one regulation stands for that regulation's declaration, never for another's: a washing machine's
 * certificate to ТР ТС 004/2011 and 020/2011 leaves its declaration to ТР ЕАЭС 037/2016 and 048/2019 asked (QA RG-07). A certificate on the file issued to a regulation whose rows ask a declaration (`certified`) stands for
 * that declaration too: two regulations of different forms may be met by one certificate to both where the regulation
 * of declaration lets certification replace it (Решение Совета ЕЭК № 44, п. 76 «б», 110; ТР ЕАЭС 037/2016, п. 25), which
 * the certification body settles in issuing it.
 */
export function regsAsking(rows: RowAsk[] = [], doc: RowAsk["doc"], certified: string[] = []): string[] {
  const standing = rowsStanding(rows), cert = new Set([...standing.filter((x) => x.doc === "certificate").map((x) => x.reg), ...certified]);
  return [...new Set(standing.filter((x) => x.doc === doc && (doc !== "declaration" || !cert.has(x.reg))).map((x) => x.reg))];
}

/** The technical regulations a document names by their numbers, as «ТР ТС 004/2011, ТР ЕАЭС 037/2016» names them. */
export const regsNamed = (text?: string): string[] => [...new Set(text?.match(/\b\d{3}\/20\d{2}\b/g) ?? [])];
