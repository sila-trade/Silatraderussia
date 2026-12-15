import { msg, renderBi, fragment } from "./msg";
import { type Bi, lowerFirst, upperFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { fmtDate, fmtHome, fmtMoney, fmtNum } from "../format";
import type { Specific, SpecificOpen, SpecificUnit } from "./tariff";
import type { BlKind, Financing, Mode, Payment, Shipment, State } from "./types";
import { financeable, throughBanks } from "./types";
import { buyerCarries } from "./incoterms";
import { dueOf } from "./engine";
import { codesConfirmed, keptByImporter, sentBack } from "./rows";

// What the goods and duty card says (goods.tsx): the invoice it waits for, each line's code and duty, the duty-free claim,
// the customs system's figure against the estimate, and the codes confirmed, as functions of the file (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi): Bi => (id && st.orgs[id]?.short) || or;

/** Before the invoice's lines are on the file: with the importer until it sends it on, or still to come from its sender. */
export function goodsWaitingWords(st: Pick<State, "orgs">, s: Shipment) {
  const it = s.checklist.find((i) => i.type === "INV");
  // in, but with the importer until it releases it (docs/adr/0014)
  if (keptByImporter(it) && !sentBack(it)) {
    const imp = short(st, s.importer, b("the importer", "импортер"));
    return { title: renderBi(msg("goods.goodsWaitingWords.1", { imp: { text: imp } })), sub: renderBi(msg("goods.goodsWaitingWords.2", { imp: { text: imp } })) };
  }
  const by = it?.owner ?? s.exporter, who = short(st, by, b("the supplier", "поставщик"));
  return { title: b("Waiting for the supplier's invoice", "Ожидается инвойс поставщика"),
    // (its due day once the dates set it: before then, none is said)
    sub: b(`Each line's code, duty and approvals show here once ${who.en} sends it${dueOf(it) ? `, due ${fmtDate(dueOf(it), "en")}` : ""}.`, `Код ТН ВЭД, пошлина и разрешительные документы по каждой позиции появятся здесь, когда ${ruOf(who)} направит инвойс${dueOf(it) ? `, срок — ${fmtDate(dueOf(it), "ru")}` : ""}.`) };
}

/** A part of the customs value the delivery terms already include. */
export const inPriceWords = (rule: string): Bi => fragment(msg("goods.goodsWaitingWords.3", { rule: { code: `${rule}` } }));
/** The invoice form's field for what a price carrying the goods past their arrival in the Union (the D rules, CPT, CIP)
 * includes after it, shown apart on the invoice (value.ts afterImport). */
export const afterImportField: Bi = b("Duty and carriage after arrival in the Union included in the price, if the invoice shows them apart", "Пошлины и перевозка после прибытия на таможенную территорию ЕАЭС, включенные в цену, если в инвойсе они выделены отдельно");
/** The freight invoice form's field for the carriage within the Union from the place of arrival, shown apart (value.ts
 * freight: ТК ЕАЭС ст. 40 п. 2 пп. 2). */
export const freightAfterArrivalField: Bi = b("Of it, carriage within the Union from the place of arrival, if the invoice shows it apart", "В том числе перевозка по таможенной территории ЕАЭС от места прибытия, если в счете она выделена отдельно");
/** The freight invoice form's field for an invoice that covers a whole truck with other buyers' goods: the truck's gross
 * weight, over which the file's goods share it (value.ts: ТК ЕАЭС ст. 40 п. 3, ст. 38 п. 10). */
export const freightTruckField: Bi = b("Gross weight of the whole truck, kg, if the invoice covers other buyers' goods too", "Вес брутто всей машины, кг, если счет включает и грузы других покупателей");
/** A D-term price's costs after import, shown apart on the invoice and taken off the customs value (value.ts afterImport). */
export const afterImportWords = (a: { amount: number; currency: string }): { line: Bi; note: Bi } => ({
  line: renderBi(msg("goods.afterImportOff", { amount: { text: { en: fmtMoney(a.amount, a.currency, "en"), ru: fmtMoney(a.amount, a.currency, "ru") } } })),
  note: b("The duty and the delivery after import that the invoice shows apart are taken off the value. ", "Пошлины и расходы на перевозку после ввоза, выделенные в инвойсе отдельно, вычитаются из стоимости. ") });
/** A freight invoice's carriage on from the place of arrival in the Union, shown apart and left out of the value
 * (value.ts freight). */
export const freightBeyondWords = (a: { amount: number; currency: string }): Bi =>
  renderBi(msg("goods.freightBeyondOff", { amount: { text: { en: fmtMoney(a.amount, a.currency, "en"), ru: fmtMoney(a.amount, a.currency, "ru") } } }));
/** A line's code that isn't the ТН ВЭД's ten digits. */
export const shortCodeWords = (hs: string): Bi => renderBi(msg("goods.goodsWaitingWords.4", { length: { code: `${hs.length}` } }));
// (a specific duty's unit as a quantity says it)
const SPECIFIC_UNIT: Record<SpecificUnit, Bi> = { kg: b("kg", "кг"), pairs: b("pairs", "пар"), litre: b("l", "л"), "m²": b("m²", "м²"), metre: b("m", "м"), unit: b("pcs", "шт"), cm3: b("cm³", "см³") };
/**
 * A line's specific duty (tariff.ts specificOf) as the goods card says it: the quantity it was estimated on; or why it
 * wasn't (no engine volume on the file, no quantity in its unit, no rate for its currency), and for a minimum, that the
 * rate alone is estimated.
 */
// (the ЕТТ's own names: a specific rate alone, or a combined one, an ad valorem rate with a specific one beside it: "10 %,
// but not less than 0,03 euro a kilogram" on milled rice is combined, never "specific duty: but not less than"; manual run 04)
export const specificDutyWords = (note: string, x: { specific?: Specific; qty?: number; open?: SpecificOpen; minimumOpen?: SpecificOpen; rate?: number | null }): Bi => {
  const unit = x.specific ? SPECIFIC_UNIT[x.specific.unit] : b("");
  if (x.open) return renderBi(msg("goods.specificOpen", { note: { code: note }, why: { key: x.open } }));
  if (x.minimumOpen) return renderBi(msg("goods.minimumOpen", { note: { code: note }, why: { key: x.minimumOpen } }));
  return renderBi(msg("goods.specificOn", { kind: { key: x.specific && x.specific.how !== "only" && x.rate ? "combined" : "only" }, rate: { n: x.rate ?? 0 }, note: { code: note }, qty: { text: { en: fmtNum(x.qty ?? 0, "en"), ru: fmtNum(x.qty ?? 0, "ru") } }, unit: { text: unit } }));
};

/** The duty a duty-free claim leaves at stake: not met (with why), or none once the certificate of origin backs it. */
export const claimWords = (unbacked: number, problems?: Bi[]): Bi => problems
  ? renderBi(msg("goods.claimNotMet", { problems: { list: problems.map((x) => ({ text: x })), join: "semi" }, amount: { text: { en: fmtHome(unbacked, "en"), ru: fmtHome(unbacked, "ru") } } }))
  : b(`None once the certificate of origin backs the duty-free claim. About ${fmtHome(unbacked, "en")} otherwise.`, `Не взимается, если сертификат о происхождении подтвердит право на беспошлинный ввоз. В противном случае — около ${fmtHome(unbacked, "ru")}.`);

/** The customs system's figure against Sila's estimate. `gap`: the share it differs by. */
export const dutyGapWords = (gap: number): Bi => { const pct = Math.round(Math.abs(gap) * 100); return fragment(msg("goods.dutyGapWords.1", { gap: { key: (gap > 0) ? "yes" : "no" }, pct: { code: `${pct}` } })); };

/** The codes the broker confirmed, by whom and when. */
export function codesConfirmedWords(st: Pick<State, "people">, s: Shipment): Bi | undefined {
  const c = codesConfirmed(s);
  if (!c) return undefined;
  const by = st.people[c.by]?.name ?? b("the broker", "таможенный представитель");
  return renderBi(msg("goods.codesConfirmedWords.1", { by: { text: by }, at: { date: c.at } }));
}
/** The exchange rates the estimate uses: the Bank of Russia's of a day. */
export const ratesWords = (date: string): Bi => renderBi(msg("goods.codesConfirmedWords.2", { date: { date: date } }));

/** The file's checks, counted (checks.tsx): what failed, what to note, what passed, what waits for documents. */
export function checksCountWords({ fails, warns, passed, waiting }: { fails: number; warns: number; passed: number; waiting: number }): Bi {
  const head = fails ? fragment(msg("goods.checksCountWords.1", { fails: { code: `${fails}` } })) : warns ? fragment(msg("goods.checksCountWords.2", { warns: { code: `${warns}` } })) : waiting ? fragment(msg("goods.checksCountWords.3", { passed: { code: `${passed}` } })) : b("All passed", "Все проверки пройдены");
  const parts = [head, fails > 0 && warns > 0 ? fragment(msg("goods.checksCountWords.2", { warns: { code: `${warns}` } })) : undefined, waiting > 0 ? fragment(msg("goods.checksCountWords.5", { waiting: { code: `${waiting}` } })) : undefined].filter((x): x is Bi => !!x);
  return b(parts.map((x) => x.en).join(" · "), parts.map((x) => ruOf(x)).join(" · "));
}
/** The checks folded away: the others, with how many. */
export const moreChecksWords = (rest: number, issues: boolean): Bi => (issues ? renderBi(msg("goods.checksCountWords.6", { rest: { code: `${rest}` } })) : renderBi(msg("goods.checksCountWords.7", { rest: { code: `${rest}` } })));
/** Customs asks for a corrected copy of a document. */
export const askCorrectedWords = (doc: Bi): Bi => renderBi(msg("goods.checksCountWords.8", { doc: { text: doc, noun: true } }));

/** How many of an importer's suppliers show before it searches: the most recent (engine.ts supplierChoices). */
export const SUPPLIERS_SHOWN = 6;
/**
 * Picking the supplier (new-shipment.tsx, name-supplier.tsx): "A new supplier" first, then the most recent ones, and a
 * search once there are more than SUPPLIERS_SHOWN (the owner, 6 November).
 */
export function supplierPickWords(total: number) {
  return {
    search: b("Search your suppliers", "Поиск по вашим поставщикам"),
    placeholder: b("Name, e-mail or country", "Наименование, адрес электронной почты или страна"),
    recent: total > SUPPLIERS_SHOWN ? renderBi(msg("goods.supplierPickWords.1", { sUPPLIERSSHOWN: { code: `${SUPPLIERS_SHOWN}` }, total: { code: `${total}` } })) : undefined,
    none: b("None of your suppliers matches. Check the spelling, or add it as a new supplier.", "Среди ваших поставщиков совпадений нет. Проверьте написание или добавьте нового поставщика.") };
}

/**
 * The opening form's further suppliers (new-shipment.tsx): goods bought from more than one supplier and loaded together,
 * each supplier with its goods picked in the ТН ВЭД, as the first's (the owner, 6 November). Under a credit or a
 * collection the shipment has one supplier: one beneficiary, one drawer.
 */
export function otherSuppliersWords(first: string) {
  return {
    title: b("Goods from another supplier", "Товары другого поставщика"),
    hint: b("Goods bought from more than one supplier and loaded together: each supplier sends its own invoice for its goods. Paid on open account, in advance or of no commercial value; under a letter of credit or a documentary collection, one supplier.", "Товары, купленные у нескольких поставщиков и погруженные вместе: каждый поставщик направляет собственный инвойс на свои товары. Возможно при оплате по открытому счету, авансом или для товаров без коммерческой ценности; при аккредитиве или документарном инкассо — только один поставщик."),
    add: b("Add another supplier", "Добавить еще одного поставщика"),
    which: b("Which supplier", "Поставщик"),
    newOne: b("A new supplier", "Новый поставщик"),
    remove: b("Remove this supplier", "Удалить этого поставщика"),
    // (the first supplier's goods, once another's are on the form too)
    firstGoods: renderBi(msg("goods.otherSuppliersWords.1", { first: { code: `${first}` } })),
    goods: b("Find its goods", "Найти его товары"),
    // (its own country unless that uses the EAEU's tariff preferences: that origin is a claim, stated, never assumed)
    madeIn: b("Where its goods are made", "Страна производства товаров"),
    madeInOwn: b("Its own country", "Страна поставщика"),
    moreGoods: b("Add more of its goods", "Добавить еще товары этого поставщика"),
    // (the form's preview: each further supplier owes its own invoice, asked as the file opens, on its own link; D248)
    owner: (name: string) => b(name || "Your other supplier", name || "Другой поставщик"),
    asked: (name: string) => (name ? b(`${name} is asked for its commercial invoice now, on its own link.`, `Поставщику ${name} направлен запрос коммерческого инвойса по отдельной ссылке.`)
      : b("Your other supplier is asked for its commercial invoice now, on its own link.", "Другому поставщику направлен запрос коммерческого инвойса по отдельной ссылке.")) };
}

/**
 * The opening form's "Send them on automatically" (new-shipment.tsx): to whom each document goes is listed after it, and
 * before a broker or forwarder is named there is nobody to list, so the sentence ends there.
 */
export const autoSendWords = (listed: number) => (listed
  ? b("Each goes to the parties that use it as soon as it comes in:", "Каждый документ сразу по поступлении направляется сторонам, которые его используют:")
  : b("Each goes to the parties that use it as soon as it comes in.", "Каждый документ сразу по поступлении направляется сторонам, которые его используют."));

/**
 * The opening form's first line of "What happens when you open the file" (new-shipment.tsx): the order goes to the
 * supplier now, and what it is asked for once it accepts, naming the supplier with its e-mail.
 */
export function orderGoesWords(o: { name: string; email?: string; payment: string; credit?: string; docs: number; client?: boolean }): Bi {
  const who = b(o.name ? `, ${o.name}${o.email ? ` (${o.email})` : ""},` : "", o.name ? `, ${o.name}${o.email ? ` (${o.email})` : ""},` : "");
  const how = o.payment === "lc" && o.credit ? "credit" : o.payment === "lc" || o.payment === "advance" || o.payment === "cad" ? o.payment : "other";
  return renderBi(msg("order.goes", { client: { key: o.client ? "yes" : "no" }, who: { text: who }, how: { key: how }, docs: { n: o.docs }, others: { n: o.docs - 1 }, credit: { text: b(o.credit ?? "") }, proforma: { docType: "PROFORMA" }, lc: { docType: "LC" } }));
}

/**
 * What the deal chosen in the new-file wizard means for the file (new-shipment.tsx), a line each: who books the main
 * transport (Incoterms 2020: the buyer under E and F rules), the payment's course and any bank's part, a bank's
 * financing, how the bill reaches the importer, and bulk or multimodal carriage. `supplier`: its name once chosen.
 */
export function dealMeansWords(d: { incoterm: string; payment?: Payment | ""; collection?: "dp" | "da"; drawing?: { ref: string }; financing?: Financing;
  mode?: Mode | ""; bill?: BlKind | ""; telex?: boolean; multimodal?: boolean; bulk?: boolean }, supplier?: Bi, forClient?: boolean): Bi[] {
  const sup = supplier?.en.trim() ? supplier : b("the supplier", "поставщик");
  // (said to the importer, or to its customs representative opening the file for it: then the client is the buyer, and
  // the broker files in its name; wizard-page.ts byBroker)
  const to = (own: Bi, client: Bi) => (forClient ? client : own);
  const out: Bi[] = [];
  if (d.incoterm) out.push(buyerCarries(d.incoterm)
    ? to(b("You book and pay the main transport. Name your forwarder on the next step if you have one.", "Вы бронируете и оплачиваете основную перевозку. Если у вас есть экспедитор, укажите его на следующем шаге."),
      b("Your client books and pays the main transport. Name its forwarder on the next step if it has one.", "Клиент бронирует и оплачивает основную перевозку. Если у него есть экспедитор, укажите его на следующем шаге."))
    : d.incoterm === "DDP" ? renderBi(msg("goods.ddpCleared", { sup: { text: { en: upperFirst(sup.en), ru: upperFirst(ruOf(sup)) } }, client: { key: forClient ? "yes" : "no" } }))
    : b(`${upperFirst(sup.en)} books and pays the transport to Russia${d.incoterm === "CIF" || d.incoterm === "CIP" ? " and insures the goods" : ""}.`, `${upperFirst(ruOf(sup))} бронирует и оплачивает перевозку до места назначения в России${d.incoterm === "CIF" || d.incoterm === "CIP" ? " и страхует товары" : ""}.`));
  if (d.payment === "lc" && d.drawing) out.push(renderBi(msg("goods.lcDrawing", { lc: { docType: "LC" }, ref: { code: d.drawing.ref }, proforma: { docType: "PROFORMA" }, sup: { text: { en: upperFirst(sup.en), ru: upperFirst(ruOf(sup)) } }, client: { key: forClient ? "yes" : "no" } })));
  else if (d.payment === "lc") out.push(to(b("The supplier accepts the order and sends its proforma invoice. Your bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.", "Поставщик принимает заказ и направляет проформу-инвойс. На ее основании ваш банк открывает аккредитив. Перед платежом банки проверяют документы поставщика на соответствие условиям аккредитива."),
    b("The supplier accepts the order and sends its proforma invoice. The client's bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.", "Поставщик принимает заказ и направляет проформу-инвойс. На ее основании банк клиента открывает аккредитив. Перед платежом банки проверяют документы поставщика на соответствие условиям аккредитива.")));
  // the deal first under every payment: the supplier's proforma states it, and its shipping documents follow
  else if (d.payment === "cad" && d.collection === "da") out.push(to(b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: your bank presents them to you, and hands them over when you accept the draft.", "Поставщик принимает заказ и направляет проформу-инвойс. Затем его документы поступают через банки вместе с инкассовым поручением: ваш банк представляет их вам и выдает против акцепта тратты."),
    b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: the client's bank presents them to the client, and hands them over when it accepts the draft.", "Поставщик принимает заказ и направляет проформу-инвойс. Затем его документы поступают через банки вместе с инкассовым поручением: банк клиента представляет их клиенту и выдает против акцепта тратты.")));
  else if (d.payment === "cad") out.push(to(b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: your bank presents them to you, and hands them over when you pay.", "Поставщик принимает заказ и направляет проформу-инвойс. Затем его документы поступают через банки вместе с инкассовым поручением: ваш банк представляет их вам и выдает против платежа."),
    b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: the client's bank presents them to the client, and hands them over when it pays.", "Поставщик принимает заказ и направляет проформу-инвойс. Затем его документы поступают через банки вместе с инкассовым поручением: банк клиента представляет их клиенту и выдает против платежа.")));
  else if (d.payment === "advance") out.push(to(b("The supplier accepts the order and sends its proforma invoice: you pay against it, and the supplier ships once the money is in. No bank handles the documents: the supplier sends them to you.", "Поставщик принимает заказ и направляет проформу-инвойс: вы оплачиваете ее, и поставщик отгружает товары после поступления денег. Банки в обработке документов не участвуют: поставщик направляет их вам напрямую."),
    b("The supplier accepts the order and sends its proforma invoice: the client pays against it, and the supplier ships once the money is in. No bank handles the documents: the supplier sends them to you.", "Поставщик принимает заказ и направляет проформу-инвойс: клиент оплачивает ее, и поставщик отгружает товары после поступления денег. Банки в обработке документов не участвуют: поставщик направляет их вам напрямую.")));
  // (nothing sold: no deal comes first; the supplier sends its proforma invoice for customs with its shipping documents)
  else if (d.payment === "ncv") out.push(to(b("Nothing is paid: the supplier sends its proforma invoice, stating the goods' value, with its shipping documents. That is the starting value: the customs value is set by the method your customs representative chooses, and may differ.", "Оплата не производится: вместе с отгрузочными документами поставщик направляет проформу-инвойс с исходной стоимостью товаров. Таможенная стоимость определяется по методу, который выбирает таможенный представитель, и может отличаться от нее."),
    b("Nothing is paid: the supplier sends its proforma invoice, stating the goods' value, with its shipping documents. That is the starting value: the customs value is set by the method you choose, and may differ.", "Оплата не производится: вместе с отгрузочными документами поставщик направляет проформу-инвойс с исходной стоимостью товаров. Таможенная стоимость определяется по методу, который выбираете вы, и может отличаться от нее.")));
  else if (d.payment) out.push(b("The supplier accepts the order and sends its proforma invoice, then its shipping documents. No bank handles the documents: the supplier sends them to you.", "Поставщик принимает заказ и направляет проформу-инвойс, затем отгрузочные документы. Банки в обработке документов не участвуют: поставщик направляет их вам напрямую."));
  // financed by the bank, as chosen with the file: what it means in practice, the bank deciding it
  const financed = d.financing && financeable(d) ? d.financing : undefined;
  if (financed === "trust_receipt") out.push(to(b("With the import loan, your bank decides it, then pays for the documents from the loan and releases them to you once you sign its drawdown request. You repay the loan later.", "При импортном кредите ваш банк принимает решение, затем оплачивает документы за счет кредита и выдает их вам после того, как вы подпишете заявление на выдачу транша. Вы погашаете кредит позже."),
    b("With the import loan, the client's bank decides it, then pays for the documents from the loan and releases them to the client once it signs the bank's drawdown request. The client repays the loan later.", "При импортном кредите банк клиента принимает решение, затем оплачивает документы за счет кредита и выдает их клиенту после того, как он подпишет заявление на выдачу транша. Клиент погашает кредит позже.")));
  // by sea, how the bill reaches the importer follows the form agreed
  const banks = throughBanks(d);
  if (d.payment && d.mode === "sea" && d.bill) out.push(d.bill === "ebl"
    ? banks ? b("The eBL passes through the banks in Sila, with nothing to courier.", "Электронный коносамент передается через банки в Sila, курьерская доставка не нужна.")
      : to(b("The eBL passes to you in Sila, with nothing to courier.", "Электронный коносамент передается вам в Sila, курьерская доставка не нужна."), b("The eBL passes to your client in Sila, with nothing to courier.", "Электронный коносамент передается клиенту в Sila, курьерская доставка не нужна."))
    : d.bill === "paper"
      ? banks ? b("The paper originals travel through the banks.", "Оригиналы на бумаге направляются через банки.")
        : d.telex ? to(b("The supplier surrenders the originals at origin (telex release): the shipping agent releases the goods to you without one.", "Поставщик сдает оригиналы в месте отправления (телекс-релиз): морской агент выдает вам товары без оригинала."),
          b("The supplier surrenders the originals at origin (telex release): the shipping agent releases the goods to your client without one.", "Поставщик сдает оригиналы в месте отправления (телекс-релиз): морской агент выдает товары клиенту без оригинала."))
        : to(b("The paper originals come to you by courier.", "Оригиналы на бумаге доставляются вам курьером."), b("The paper originals come to your client by courier.", "Оригиналы на бумаге доставляются клиенту курьером."))
      : to(b("No originals: the goods are released to you as named consignee.", "Оригиналы не нужны: товары выдаются вам как грузополучателю, указанному в документе."), b("No originals: the goods are released to your client as named consignee.", "Оригиналы не нужны: товары выдаются клиенту как грузополучателю, указанному в документе.")));
  if (d.mode === "rail" && d.multimodal) out.push(b("One multimodal bill of lading from origin covers the sea leg to an EAEU port and the rail leg on to the station of destination, where the goods come in customs transit. Its originals come by courier or through the banks.", "Один мультимодальный коносамент от места отправления покрывает морской участок до порта ЕАЭС и железнодорожный до станции назначения, куда товары следуют в режиме таможенного транзита. Оригиналы доставляются курьером или через банки."));
  if (d.mode === "land" && d.multimodal) out.push(b("One multimodal bill of lading from origin covers the sea leg and the road leg on to the Russian border. Its originals come by courier or through the banks, not with the truck.", "Один мультимодальный коносамент от места отправления покрывает морской и автомобильный участки до границы России. Оригиналы доставляются курьером или через банки, а не вместе с грузом."));
  if (d.bulk) out.push(b(`In bulk on a chartered vessel: the transport document is a charter party bill of lading, and ${sup.en} sends a weight certificate in place of a packing list.`, `Навалом на зафрахтованном судне: транспортный документ — коносамент на условиях чартер-партии, и ${ruOf(sup)} направляет сертификат веса вместо упаковочного листа.`));
  return out;
}

/** The new-file wizard's "what happens when you open it" and its transport step (new-shipment.tsx), as the core says it. */
export const openingWords = {
  /**
   * What the importer's forwarder is asked for when it books, as the file asks it (engine.ts forwarderAsks), by the
   * documents' names; and, where it owes one, its freight invoice once the goods are loaded (actions.ts askFreight).
   * Nothing to say where it owes nothing.
   */
  forwarderAsk: (docs: Bi[], freight: boolean): { first?: Bi; freight: boolean } | undefined =>
    docs.length || freight ? { first: docs.length ? b(listIn(docs.map((d) => `the ${lowerFirst(d.en)}`), "en"), `${docs.length > 1 ? "документы" : "документ"} ${listIn(docs.map((d) => `«${lowerFirstRu(ruOf(d))}»`), "ru")}`) : undefined, freight } : undefined,
  ownRequest: (ask: { first?: Bi; freight: boolean }): Bi => (!ask.first
    ? b("It gets its own request for its freight invoice once the goods are loaded.", "После погрузки товаров ему поступит отдельный запрос на счет за фрахт.")
    : ask.freight ? renderBi(msg("goods.dealMeansWords.2", { doc: { docType: "FREIGHT" }, first: { text: ask.first } }))
    : renderBi(msg("goods.dealMeansWords.3", { first: { text: ask.first } }))),
  /** the importer's forwarder books once the deal stands: after the credit, the payment in advance, or the proforma */
  forwarderAsked: (name: string, ask: { first?: Bi; freight: boolean }, payment?: string): Bi => {
    const freight = b(ask.first ? ", and for its freight invoice once the goods are loaded" : "", ask.first ? ", а после погрузки товаров — счет за фрахт" : "");
    if (!ask.first) return renderBi(msg("goods.dealMeansWords.4", { doc: { docType: "FREIGHT" }, same: { code: `${name}` } }));
    const what = ask.first, more = ask.freight ? freight : b("");
    return payment === "lc"
      ? renderBi(msg("goods.dealMeansWords.5", { doc: { docType: "LC" }, same: { code: `${name}` }, what: { text: what }, more: { text: more } }))
      : payment === "advance" ? renderBi(msg("goods.dealMeansWords.6", { same: { code: `${name}` }, what: { text: what }, more: { text: more } }))
      : b(`The forwarder, ${name}, is asked for ${what.en} once the supplier's proforma invoice is in${more.en}.`, `После поступления проформы-инвойса поставщика у экспедитора ${name} ${/^документы/.test(ruOf(what)) ? "будут запрошены" : "будет запрошен"} ${ruOf(what)}${ruOf(more)}.`);
  },
  /** the sailing dates come with the booking, from whoever books: the importer's forwarder, the importer itself with
   * none (manual run 7, M101: "your forwarder adds them" with "None, or not yet" chosen), or the supplier's side */
  bookingDates: (doc: Bi, youBook: boolean, supplier?: Bi, forwarder = true): Bi => {
    const sup = supplier?.en.trim() ? supplier : b("the supplier", "поставщик");
    return renderBi(msg("wizard.bookingDates", { who: { key: !youBook ? "supplier" : forwarder ? "forwarder" : "you" }, sup: { text: sup }, doc: { text: doc } }));
  },
  /** what the importer needn't send: its company papers, from its account, and the broker's appointment, signed before
   * or signed now as the file opens (never "already signed" before it is: run K, 10 November) */
  papers: (appointment?: "signed" | "signing"): Bi => b(`Your company papers come from your account${appointment === "signed" ? ", and the broker's appointment is the one you have already signed" : appointment === "signing" ? ", and the broker's appointment is the one you sign as you open it" : ""}. Nothing to send for them.`, `Документы вашей компании берутся из вашей учетной записи${appointment === "signed" ? ", а назначение таможенного представителя — то, которое вы уже подписали" : appointment === "signing" ? ", а назначение таможенного представителя — то, которое вы подписываете при открытии досье" : ""}. Направлять их не нужно.`),
  /** the customs representative opening the file for its client: the client's details from its record, and their
   * contract the authority it declares under (ТК ЕАЭС ст. 401, 405), the file its own to clear at once */
  forClient: (contract?: string): Bi => renderBi(msg("goods.forClient", { contract: { code: contract ?? "none" } })),
  signing: (broker: string): Bi => renderBi(msg("goods.signing", { broker: { text: { en: broker }, owns: true } })),
  byEmail: (email: string): Bi => renderBi(msg("goods.dealMeansWords.8", { email: { code: `${email}` } })),
  /** the clearance left to another party: it names the broker (`who`: its name; the party's role where it has none yet) */
  /** the button that asks whoever arranges the clearance: named, never "them" (run H, D384) */
  askArrange: (as: "supplier" | "line" | "forwarder"): Bi => (as === "forwarder" ? b("Ask your forwarder to arrange it", "Поручить таможенное оформление экспедитору")
    : as === "line" ? b("Ask the shipping line to arrange it", "Поручить таможенное оформление судоходной линии") : b("Ask the supplier to arrange it", "Поручить таможенное оформление поставщику")),
  arranging: (as: "supplier" | "line" | "forwarder", who?: string): Bi => {
    // (to whom the request goes, as the Russian says it: "Поставщику предлагается…", "Компании … предлагается…")
    const w = who?.trim() ? b(who, `компании ${who}`) : as === "supplier" ? b("the supplier", "поставщику") : as === "line" ? b("the shipping line or its agent", "судоходной линии или ее агенту") : b("your forwarder", "вашему экспедитору");
    return renderBi(msg("goods.dealMeansWords.9", { w: { text: w } }));
  },
  awaited: (broker: string): Bi => renderBi(msg("goods.dealMeansWords.10", { broker: { code: `${broker}` } })),
  /** a further shipment under a credit already issued: the importer's copy of it goes on the file, with its bank */
  creditCopy: (ref: string, file: string): Bi => renderBi(msg("goods.dealMeansWords.11", { doc: { docType: "LC", short: true }, ref: { code: `${ref}` }, file: { code: `${file}` } })),
  /** the credit asked for with the proforma; the permits the goods need before they ship applied for first */
  creditAsked: (): Bi =>
    b("With the supplier's proforma invoice, ask your bank for the letter of credit from the file: it uploads it through its own link.", "Получив проформу-инвойс поставщика, поручите банку открыть аккредитив по данным досье: банк загрузит его по своей ссылке."),
  appointed: (broker: string): Bi => renderBi(msg("goods.dealMeansWords.12", { broker: { code: `${broker}` } })) };

/** The new-file wizard's questions and choices that name the deal (new-shipment.tsx). */
export const wizardWords = {
  collection: (da: boolean): Bi => renderBi(msg("goods.wizardWords.1", { da: { key: da ? "yes" : "no" } })),
  valueAboveZero: (): Bi => renderBi(msg("wizard.valueAboveZero")),
  valueNeeded: (): Bi => renderBi(msg("wizard.valueNeeded")),
  stepOf: (n: number, total: number, name: Bi): Bi => renderBi(msg("wizard.stepOf", { n: { code: `${n}` }, total: { code: `${total}` }, name: { text: name } })),
  madeIn: (country: Bi): Bi => renderBi(msg("goods.dealMeansWords.13", { country: { text: country } })),
  terms: (rule: string): Bi => fragment(msg("goods.dealMeansWords.14", { rule: { code: `${rule}` } })),
  fromZone: (zone: Bi): Bi => renderBi(msg("goods.dealMeansWords.15", { zone: { text: zone } })),
  /** what the draft picked up already has, so the one meant is recognised: a list of names that hold commas of their
   * own ("Co., Ltd."; "Table, kitchen or other household articles"), so semicolons between them, the goods and the
   * payment in the sentence's own case (the run of 10 November) */
  carryingOn: (x: { supplier?: Bi; goods?: Bi; way?: Bi; terms?: string; payment?: Bi }): Bi => {
    const chosen = [x.supplier, x.goods && b(lowerFirst(x.goods.en), lowerFirstRu(ruOf(x.goods))), x.way, x.terms ? b(x.terms) : undefined, x.payment && b(lowerFirst(x.payment.en), lowerFirstRu(ruOf(x.payment)))].filter((y): y is Bi => !!y?.en.trim());
    return chosen.length ? renderBi(msg("goods.carryingOn", { chosen: { list: chosen.map((y) => ({ text: y })), join: "semi" } })) : b("Carrying on with the shipment you started.", "Продолжение оформления начатой вами поставки.");
  },
  howPay: (supplier?: Bi, client?: boolean): Bi => { const sup = supplier?.en.trim() ? supplier : b("the supplier", "поставщик"); return renderBi(msg("goods.dealMeansWords.19", { client: { key: client ? "yes" : "no" }, sup: { text: sup } })); },
  underCredit: (ref: string): Bi => renderBi(msg("goods.dealMeansWords.20", { doc: { docType: "LC", short: true }, ref: { code: `${ref}` } })),
  creditDrawn: (file: string): Bi => renderBi(msg("goods.dealMeansWords.21", { file: { code: `${file}` } })),
  asAgreed: (supplier?: Bi): Bi => { const sup = supplier?.en.trim() ? supplier : b("the supplier", "поставщик"); return renderBi(msg("goods.dealMeansWords.22", { sup: { text: sup } })); } };
