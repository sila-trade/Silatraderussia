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
/**
 * The rows of the railway regulations: ТР ТС 001/2011 (rolling stock), 002/2011 (high-speed rail), 003/2011 (railway
 * infrastructure), ТР ЕАЭС 052/2021 (the metro's rolling stock). Their products are rolling stock, its components and the infrastructure's, each the regulation's only
 * where it is for the railway (ТР ТС 001/2011 ст. 1, 003/2011 ст. 1), while their lists name the codes of ordinary goods:
 * sawn wood under the sleepers' row, bolts under the rail fastenings', electric motors, switchgear and control panels
 * under the traction equipment's (the real shipments' run: 336 lines asked a railway certificate on code alone). The code
 * settles it only where the line's tariff name says its goods are for the railway (`FOR_RAIL`).
 */
export const railRow = (r: { reg: string }) => ["001/2011", "002/2011", "003/2011", "052/2021"].includes(r.reg);
/** A line's name (its heading, subheading and own text) that says its goods are for the railway. */
export const FOR_RAIL = /железнодорож|метрополит|трамва|локомотив|вагон|рельс|шпал|путев/i;
/**
 * The rows whose products are household appliances: ТР ТС 004/2011's, 020/2011's, ТР ЕАЭС 037/2016's and 048/2019's
 * «Электрические аппараты и приборы бытового назначения» (not the rows «бытового и офисного назначения», which name office
 * equipment too). The same codes hold the equipment made for industry, trade and building services, which these
 * regulations ask in another form or not at all (ТР ТС 004/2011 ст. 7, its certification list naming household
 * appliances; ТР ЕАЭС 048/2019 ст. 1, household appliances only): a control panel under the household switchgear row
 * (the real shipments' run).
 */
export const householdRow = (r: { reg: string; name: string }) => ["004/2011", "020/2011", "037/2016", "048/2019"].includes(r.reg) && /бытового назначения/i.test(r.name);
/** The headings whose goods are made for industry and building services as much as for the home, so their code doesn't
 * say a household row names them: pumps, hoists and winches, knitting machines, transformers and converters, welding
 * machines, switchgear and control panels (of the 469 lines a household row reads on code alone, those the home isn't
 * their usual buyer; lamps, light fittings, sound and picture, fridges keep the row). */
export const MIXED_USE = ["8413", "8425", "8447", "8504", "8515", "8535", "8536", "8537"];
/** A line's name (its heading, subheading and own text) that says its goods are for the home. */
export const FOR_HOME = /бытов|домашн/i;
/** Whether a list row names the line's goods only in part: the list says «из»; the row's products are vehicles'
 * components and the line's name doesn't say its goods are for vehicles, or the railway's and it doesn't say they are
 * for the railway; or the row's are household appliances, on a
 * line of a mixed-use heading whose name doesn't say its goods are for the home (`named`: the line's tariff name, `code`
 * its code). */
export const rowInPart = (r: { reg: string; name: string }, listedInPart: boolean, named: string, code = "") => listedInPart
  || (componentRow(r) && !FOR_VEHICLES.test(named)) || (railRow(r) && !FOR_RAIL.test(named)) || (householdRow(r) && MIXED_USE.includes(code.slice(0, 4)) && !FOR_HOME.test(named));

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
