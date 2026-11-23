import { msg, renderBi, fragment } from "./msg";
import { type Bi, isolate, lowerFirst, upperFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { fmtDate, fmtFils, fmtMoney } from "../format";
import { partAr } from "./parties";
import type { BlKind, Financing, Mode, Payment, Shipment, State } from "./types";
import { buyerCarries } from "./incoterms";
import { dueOf } from "./engine";
import { codesConfirmed, keptByImporter, sentBack } from "./rows";

// What the goods and duty card says (goods.tsx): the invoice it waits for, each line's code and duty, the duty-free claim,
// the customs system's figure against the estimate, and the codes confirmed, as functions of the file (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi): Bi => (id && st.orgs[id]?.short) || or;

/** Before the invoice's lines are on the file: with the importer until it sends it on, or still to come from its sender. */
export function goodsWaitingWords(st: Pick<State, "orgs">, s: Shipment) {
  const it = s.checklist.find((i) => i.type === "INV");
  // in, but with the importer until it releases it (docs/adr/0014)
  if (keptByImporter(it) && !sentBack(it)) {
    const imp = short(st, s.importer, b("the importer", "المستورد", "импортер"));
    return { title: renderBi(msg("goods.goodsWaitingWords.1", { imp: { text: imp } })), sub: renderBi(msg("goods.goodsWaitingWords.2", { imp: { text: imp } })) };
  }
  const by = it?.owner ?? s.exporter, who = short(st, by, b("the supplier", "المورد", "поставщик"));
  return { title: b("Waiting for the supplier's invoice", "بانتظار فاتورة المورد", "Ожидается инвойс поставщика"),
    // (its due day once the dates set it: before then, none is said)
    sub: b(`Each line's code, duty and approvals show here once ${who.en} sends it${dueOf(it) ? `, due ${fmtDate(dueOf(it), "en")}` : ""}.`, `يظهر هنا رمز كل بند ورسومه وموافقاته بعد أن يرسلها ${partAr(s, by, st.orgs[by]?.kind)} ${who.ar}${dueOf(it) ? `، والموعد ${fmtDate(dueOf(it), "ar")}` : ""}.`, `Код, пошлина и разрешения по каждой строке появятся здесь, когда ${ruOf(who)} отправит его${dueOf(it) ? `, срок — ${fmtDate(dueOf(it), "ru")}` : ""}.`) };
}

/** A part of the customs value the delivery terms already include. */
export const inPriceWords = (rule: string): Bi => fragment(msg("goods.goodsWaitingWords.3", { rule: { code: `${rule}` } }));
/** The invoice form's field for a D-term price's costs after import, shown apart on the invoice (value.ts afterImport). */
export const afterImportField: Bi = b("Duty and delivery after import included in the price, if the invoice shows them apart", "الرسوم والتوصيل بعد الاستيراد المشمولة في السعر، إن فصلتها الفاتورة", "Пошлина и доставка после ввоза включены в цену, если инвойс указывает их отдельно");
/** A D-term price's costs after import, shown apart on the invoice and taken off the customs value (value.ts afterImport). */
export const afterImportWords = (a: { amount: number; currency: string }): { line: Bi; note: Bi } => ({
  line: renderBi(msg("goods.afterImportOff", { amount: { text: { en: fmtMoney(a.amount, a.currency, "en"), ar: fmtMoney(a.amount, a.currency, "ar") } } })),
  note: b("The duty and the delivery after import that the invoice shows apart are taken off the value. ", "وتُطرح من القيمة الرسوم والتوصيل بعد الاستيراد كما تبيّنها الفاتورة. ", "Пошлина и доставка после ввоза, указанные в инвойсе отдельно, вычитаются из стоимости. ") });
/** A line's code that isn't Kuwait's twelve digits, and a specific duty estimated at 5%. */
export const shortCodeWords = (hs: string): Bi => renderBi(msg("goods.goodsWaitingWords.4", { length: { code: `${hs.length}` } }));
export const specificDutyWords = (note: string): Bi => renderBi(msg("goods.goodsWaitingWords.5", { note: { code: `${note}` } }));

/** The duty a duty-free claim leaves at stake: not met (with why), or none once the certificate of origin backs it. */
export const claimWords = (unbacked: number, problems?: Bi[]): Bi => problems
  ? renderBi(msg("goods.claimNotMet", { problems: { list: problems.map((x) => ({ text: x })), join: "semi" }, amount: { text: { en: fmtFils(unbacked, "en"), ar: fmtFils(unbacked, "ar") } } }))
  : b(`None once the certificate of origin backs the duty-free claim. About ${fmtFils(unbacked, "en")} otherwise.`, `لا رسوم بعد أن تثبت شهادة المنشأ الإعفاء، ونحو ${fmtFils(unbacked, "ar")} دونها.`, `Нет, когда сертификат о происхождении подтвердит беспошлинный ввоз. Иначе около ${fmtFils(unbacked, "ru")}.`);

/** The customs system's figure against Sila's estimate. `gap`: the share it differs by. */
export const dutyGapWords = (gap: number): Bi => { const pct = Math.round(Math.abs(gap) * 100); return fragment(msg("goods.dutyGapWords.1", { gap: { key: (gap > 0) ? "yes" : "no" }, pct: { code: `${pct}` } })); };

/** The codes the broker confirmed, by whom and when. */
export function codesConfirmedWords(st: Pick<State, "people">, s: Shipment): Bi | undefined {
  const c = codesConfirmed(s);
  if (!c) return undefined;
  const by = st.people[c.by]?.name ?? b("the broker", "المخلّص", "таможенный представитель");
  return renderBi(msg("goods.codesConfirmedWords.1", { by: { text: by }, at: { date: c.at } }));
}
/** The exchange rates the estimate uses: the Central Bank of Kuwait's of a day. */
export const ratesWords = (date: string): Bi => renderBi(msg("goods.codesConfirmedWords.2", { date: { date: date } }));

/** The file's checks, counted (checks.tsx): what failed, what to note, what passed, what waits for documents. */
export function checksCountWords({ fails, warns, passed, waiting }: { fails: number; warns: number; passed: number; waiting: number }): Bi {
  const head = fails ? fragment(msg("goods.checksCountWords.1", { fails: { code: `${fails}` } })) : warns ? fragment(msg("goods.checksCountWords.2", { warns: { code: `${warns}` } })) : waiting ? fragment(msg("goods.checksCountWords.3", { passed: { code: `${passed}` } })) : b("All passed", "اجتازت كلها", "Все пройдены");
  const parts = [head, fails > 0 && warns > 0 ? fragment(msg("goods.checksCountWords.2", { warns: { code: `${warns}` } })) : undefined, waiting > 0 ? fragment(msg("goods.checksCountWords.5", { waiting: { code: `${waiting}` } })) : undefined].filter((x): x is Bi => !!x);
  return b(parts.map((x) => x.en).join(" · "), parts.map((x) => x.ar).join(" · "));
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
    search: b("Search your suppliers", "ابحثوا في مورّديكم", "Поиск по вашим поставщикам"),
    placeholder: b("Name, e-mail or country", "الاسم أو البريد أو الدولة", "Наименование, адрес электронной почты или страна"),
    recent: total > SUPPLIERS_SHOWN ? renderBi(msg("goods.supplierPickWords.1", { sUPPLIERSSHOWN: { code: `${SUPPLIERS_SHOWN}` }, total: { code: `${total}` } })) : undefined,
    none: b("None of your suppliers matches. Check the spelling, or add it as a new supplier.", "لا يطابق البحثَ أيٌّ من مورّديكم. تحقّقوا من الكتابة، أو أضيفوه مورداً جديداً.", "Ни один из ваших поставщиков не подходит. Проверьте написание или добавьте нового поставщика.") };
}

/**
 * The opening form's further suppliers (new-shipment.tsx): goods bought from more than one supplier and loaded together,
 * each supplier with its goods picked in Kuwait's tariff, as the first's (the owner, 6 November). Under a credit or a
 * collection the shipment has one supplier: one beneficiary, one drawer.
 */
export function otherSuppliersWords(first: string) {
  return {
    title: b("Goods from another supplier", "بضاعة من مورد آخر", "Товары другого поставщика"),
    hint: b("Goods bought from more than one supplier and loaded together: each supplier sends its own invoice for its goods. Paid on open account, in advance or of no commercial value; under a letter of credit or a documentary collection, one supplier.",
      "بضاعة اشتُريت من أكثر من مورد وشُحنت معاً: يرسل كل مورد فاتورته عن بضاعته. بالدفع بالحساب المفتوح أو مقدماً أو دون قيمة تجارية؛ وفي الاعتماد المستندي أو التحصيل المستندي مورد واحد.", "Товары, купленные у нескольких поставщиков и погруженные вместе: каждый поставщик отправляет собственный инвойс на свои товары. Оплата по открытому счету, авансом или без коммерческой стоимости; при аккредитиве или документарном инкассо — один поставщик."),
    add: b("Add another supplier", "أضيفوا مورداً آخر", "Добавить еще одного поставщика"),
    which: b("Which supplier", "أي مورد", "Какой поставщик"),
    newOne: b("A new supplier", "مورد جديد", "Новый поставщик"),
    remove: b("Remove this supplier", "احذفوا هذا المورد", "Удалить этого поставщика"),
    // (the first supplier's goods, once another's are on the form too)
    firstGoods: renderBi(msg("goods.otherSuppliersWords.1", { first: { code: `${first}` } })),
    goods: b("Find its goods", "ابحثوا عن بضاعته", "Найти его товары"),
    // (its own country unless that is a GCC or Arab one: that origin is a duty-free claim, stated, never assumed)
    madeIn: b("Where its goods are made", "أين تُصنع بضاعته", "Где производятся его товары"),
    madeInOwn: b("Its own country", "بلده", "Его собственная страна"),
    moreGoods: b("Add more of its goods", "أضيفوا بضاعة أخرى له", "Добавить другие его товары"),
    // (the form's preview: each further supplier owes its own invoice, asked as the file opens, on its own link; D248)
    owner: (name: string) => b(name || "Your other supplier", name || "المورد الآخر"),
    asked: (name: string) => (name ? b(`${name} is asked for its commercial invoice now, on its own link.`, `تُطلب من ${name} فاتورته التجارية الآن، عبر رابطه الخاص.`, `У поставщика ${name} сейчас запрашивается коммерческий инвойс по его собственной ссылке.`)
      : b("Your other supplier is asked for its commercial invoice now, on its own link.", "تُطلب من المورد الآخر فاتورته التجارية الآن، عبر رابطه الخاص.", "У вашего другого поставщика сейчас запрашивается коммерческий инвойс по его собственной ссылке.")) };
}

/**
 * The opening form's "Send them on automatically" (new-shipment.tsx): to whom each document goes is listed after it, and
 * before a broker or forwarder is named there is nobody to list, so the sentence ends there.
 */
export const autoSendWords = (listed: number) => (listed
  ? b("Each goes to the parties that use it as soon as it comes in:", "يذهب كل مستند فور وصوله إلى الأطراف التي تستخدمه:", "Каждый направляется сторонам, которые его используют, сразу по поступлении:")
  : b("Each goes to the parties that use it as soon as it comes in.", "يذهب كل مستند فور وصوله إلى الأطراف التي تستخدمه.", "Каждый направляется сторонам, которые его используют, сразу по поступлении."));

/**
 * The opening form's first line of "What happens when you open the file" (new-shipment.tsx): the order goes to the
 * supplier now, and what it is asked for once it accepts. In Arabic the supplier's name, its e-mail and the credit's
 * reference are set apart from the sentence's direction (a phone in Arabic showed "(team+sup-) … (w1@gmail.com"
 * scrambled around the name, 7 November).
 */
export function orderGoesWords(o: { name: string; email?: string; payment: string; credit?: string; docs: number }): Bi {
  const who = b(o.name ? `, ${o.name}${o.email ? ` (${o.email})` : ""},` : "", o.name ? ` ${isolate(o.name)}${o.email ? ` (${isolate(o.email)})` : ""}` : "");
  const how = o.payment === "lc" && o.credit ? "credit" : o.payment === "lc" || o.payment === "advance" || o.payment === "cad" ? o.payment : "other";
  return renderBi(msg("order.goes", { who: { text: who }, how: { key: how }, docs: { n: o.docs }, others: { n: o.docs - 1 }, credit: { text: b(o.credit ?? "", o.credit ? isolate(o.credit) : "") }, proforma: { docType: "PROFORMA" }, lc: { docType: "LC" } }));
}

/**
 * What the deal chosen in the new-file wizard means for the file (new-shipment.tsx), a line each: who books the main
 * transport (Incoterms 2020: the buyer under E and F rules), the payment's course and any bank's part, a bank's
 * financing, how the bill reaches the importer, and bulk or multimodal carriage. `supplier`: its name once chosen.
 */
export function dealMeansWords(d: { incoterm: string; payment?: Payment | ""; collection?: "dp" | "da"; drawing?: { ref: string }; financing?: Financing;
  mode?: Mode | ""; bill?: BlKind | ""; telex?: boolean; multimodal?: boolean; bulk?: boolean }, supplier?: Bi): Bi[] {
  const sup = supplier?.en.trim() ? supplier : b("the supplier", "المورد", "поставщик");
  const out: Bi[] = [];
  if (d.incoterm) out.push(buyerCarries(d.incoterm)
    ? b("You book and pay the main transport. Name your forwarder on the next step if you have one.", "تحجزون أنتم النقل الرئيسي وتدفعونه. اذكروا وكيل شحنكم في الخطوة التالية إن وُجد.", "Вы бронируете и оплачиваете основную перевозку. Если у вас есть экспедитор, укажите его на следующем шаге.")
    : d.incoterm === "DDP" ? b(`${upperFirst(sup.en)} books and pays the transport to Kuwait, the duty and the clearance. Your broker still files the declaration, in your name.`, "يحجز المورد النقل حتى الكويت ويدفعه، ويدفع الرسوم والتخليص، ويقدّم مخلّصكم البيان باسمكم.", `${upperFirst(ruOf(sup))} бронирует и оплачивает перевозку до места назначения в России, пошлину и таможенное оформление. Декларацию по-прежнему подает ваш таможенный представитель от вашего имени.`)
    : b(`${upperFirst(sup.en)} books and pays the transport to Kuwait${d.incoterm === "CIF" || d.incoterm === "CIP" ? " and insures the goods" : ""}.`, `يحجز المورد النقل حتى الكويت ويدفعه${d.incoterm === "CIF" || d.incoterm === "CIP" ? " ويؤمّن البضاعة" : ""}.`, `${upperFirst(ruOf(sup))} бронирует и оплачивает перевозку до места назначения в России${d.incoterm === "CIF" || d.incoterm === "CIP" ? " и страхует товары" : ""}.`));
  if (d.payment === "lc" && d.drawing) out.push(b(`A further shipment under letter of credit ${d.drawing.ref}: no proforma invoice. ${upperFirst(sup.en)} is asked at once for the documents it ships and presents under the credit, and what your other files drew on it comes off what it has left.`,
    `شحنة أخرى بموجب الاعتماد ${d.drawing.ref}: لا فاتورة مبدئية. ويُطلب من ${sup.ar} فوراً ما يشحن به ويقدّمه بموجب الاعتماد، ويُخصم مما تبقّى منه ما سُحب عليه في ملفاتكم الأخرى.`, `Очередная поставка по аккредитиву ${d.drawing.ref}: без проформы-инвойса. ${upperFirst(ruOf(sup))} сразу получает запрос на документы, которые он отгружает и представляет по аккредитиву, а суммы, использованные по другим вашим досье, вычитаются из остатка.`));
  else if (d.payment === "lc") out.push(b("The supplier accepts the order and sends its proforma invoice. Your bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.", "يقبل المورد الطلب ويرسل فاتورته المبدئية، ويصدر بنككم الاعتماد بموجبها. وتفحص البنوك مستندات المورد مقابل الاعتماد قبل الدفع.", "Поставщик принимает заказ и отправляет проформу-инвойс. Ваш банк открывает по ней аккредитив. Банки проверяют документы поставщика на соответствие аккредитиву перед оплатой."));
  // the deal first under every payment: the supplier's proforma states it, and its shipping documents follow
  else if (d.payment === "cad" && d.collection === "da") out.push(b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: your bank presents them to you, and hands them over when you accept the draft.", "يقبل المورد الطلب ويرسل فاتورته المبدئية، ثم تُرسل مستنداته عبر البنوك مع تعليمات التحصيل: يقدّمها بنككم إليكم ويسلّمها عند قبولكم الكمبيالة.", "Поставщик принимает заказ и отправляет проформу-инвойс. Затем его документы идут через банки с инкассовым поручением: ваш банк представляет их вам и выдает, когда вы акцептуете тратту."));
  else if (d.payment === "cad") out.push(b("The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: your bank presents them to you, and hands them over when you pay.", "يقبل المورد الطلب ويرسل فاتورته المبدئية، ثم تُرسل مستنداته عبر البنوك مع تعليمات التحصيل: يقدّمها بنككم إليكم ويسلّمها عند الدفع.", "Поставщик принимает заказ и отправляет проформу-инвойс. Затем его документы идут через банки с инкассовым поручением: ваш банк представляет их вам и выдает, когда вы платите."));
  else if (d.payment === "advance") out.push(b("The supplier accepts the order and sends its proforma invoice: you pay against it, and the supplier ships once the money is in. No bank handles the documents: the supplier sends them to you.", "يقبل المورد الطلب ويرسل فاتورته المبدئية: تدفعون بموجبها، ويشحن المورد بعد وصول المبلغ. ولا يتولى أي بنك المستندات: يرسلها المورد إليكم.", "Поставщик принимает заказ и отправляет проформу-инвойс: вы платите по ней, и поставщик отгружает после поступления денег. Банки документы не обрабатывают: поставщик отправляет их вам."));
  // (nothing sold: no deal comes first; the supplier sends its proforma invoice for customs with its shipping documents)
  else if (d.payment === "ncv") out.push(b("Nothing is paid: the supplier sends its proforma invoice, stating the goods' value for customs, with its shipping documents. Customs charges duty on that value.", "لا يُدفع شيء: يرسل المورد فاتورته المبدئية التي تذكر قيمة البضاعة للجمارك مع مستندات الشحن، وتُحتسب الرسوم الجمركية على تلك القيمة.", "Оплаты нет: поставщик отправляет проформу-инвойс с указанием стоимости товаров для таможни вместе с отгрузочными документами. Таможня начисляет пошлину на эту стоимость."));
  else if (d.payment) out.push(b("The supplier accepts the order and sends its proforma invoice, then its shipping documents. No bank handles the documents: the supplier sends them to you.", "يقبل المورد الطلب ويرسل فاتورته المبدئية، ثم مستندات الشحن. ولا يتولى أي بنك المستندات: يرسلها المورد إليكم.", "Поставщик принимает заказ и отправляет проформу-инвойс, затем отгрузочные документы. Банки документы не обрабатывают: поставщик отправляет их вам."));
  // financed by the bank, as chosen with the file: what it means in practice, the bank deciding it
  const financed = d.financing && (d.payment === "lc" || (d.payment === "cad" && d.collection !== "da")) ? d.financing : undefined;
  if (financed === "murabaha") out.push(b("With Murabaha, the supplier accepts the order subject to your bank's financing. Your bank decides it, then buys the goods and sells them to you, payable later.", "وفي المرابحة يقبل المورد الطلب رهناً بتمويل بنككم. يقرّر البنك التمويل، ثم يشتري البضاعة ويبيعها لكم بثمن مؤجل.", "При мурабахе поставщик принимает заказ при условии финансирования вашим банком. Ваш банк принимает решение, затем покупает товары и продает их вам с отсрочкой платежа."));
  else if (financed === "trust_receipt") out.push(b("With the import loan, your bank decides it, then pays for the documents and releases them to you against your trust receipt. You repay the loan later.", "وفي قرض الاستيراد يقرّر بنككم التمويل، ثم يدفع قيمة المستندات ويفرج عنها إليكم مقابل إيصال الأمانة. وتسدّدون القرض لاحقاً.", "При импортном кредите ваш банк принимает решение, затем оплачивает документы и выдает их вам под вашу трастовую расписку. Вы погашаете кредит позже."));
  // by sea, how the bill reaches the importer follows the form agreed
  const banks = d.payment === "lc" || d.payment === "cad";
  if (d.payment && d.mode === "sea" && d.bill) out.push(d.bill === "ebl"
    ? banks ? b("The eBL passes through the banks in Sila, with nothing to courier.", "يمر سند الشحن الإلكتروني عبر البنوك في صلة دون بريد.", "Электронный коносамент проходит через банки в Sila, без курьера.")
      : b("The eBL passes to you in Sila, with nothing to courier.", "ينتقل سند الشحن الإلكتروني إليكم في صلة دون بريد.", "Электронный коносамент передается вам в Sila, без курьера.")
    : d.bill === "paper"
      ? banks ? b("The paper originals travel through the banks.", "تمر الأصول الورقية عبر البنوك.", "Бумажные оригиналы идут через банки.")
        : d.telex ? b("The supplier surrenders the originals at origin (telex release): the shipping agent releases the goods to you without one.", "يسلّم المورد الأصول في بلد الشحن (إفراج برقي): يسلّم الوكيل الملاحي البضاعة إليكم دون أصل.", "Поставщик сдает оригиналы в месте отправления (телекс-релиз): морской агент выдает вам товары без оригинала.")
        : b("The paper originals come to you by courier.", "تصلكم الأصول الورقية بالبريد السريع.", "Бумажные оригиналы приходят вам курьером.")
      : b("No originals: the goods are released to you as named consignee.", "لا أصول: تُسلَّم إليكم البضاعة بصفتكم المرسل إليه المسمّى.", "Без оригиналов: товары выдаются вам как названному грузополучателю."));
  if (d.mode === "land" && d.multimodal) out.push(b("One multimodal bill of lading from origin covers the sea leg to the GCC port and the road leg to the border. Its originals come by courier or through the banks, not with the truck.",
    "يغطي سند شحن متعدد الوسائط واحد من بلد المنشأ الرحلة البحرية إلى الميناء الخليجي والرحلة البرية حتى المنفذ، وتصل أصوله بالبريد السريع أو عبر البنوك لا مع الشاحنة.", "Один мультимодальный коносамент от места отправления охватывает морской участок до порта ССАГПЗ и автомобильный — до границы. Его оригиналы приходят курьером или через банки, а не с грузовиком."));
  if (d.bulk) out.push(b(`In bulk on a chartered vessel: the transport document is a charter party bill of lading, and ${sup.en} sends a weight certificate in place of a packing list.`,
    `سائبة على سفينة مستأجرة: مستند النقل سند شحن بموجب مشارطة إيجار، ويرسل ${sup.ar} شهادة وزن بدل قائمة التعبئة.`, `Навалом на зафрахтованном судне: транспортный документ — коносамент на условиях чартер-партии, и ${ruOf(sup)} отправляет сертификат веса вместо упаковочного листа.`));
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
    docs.length || freight ? { first: docs.length ? b(listIn(docs.map((d) => `the ${lowerFirst(d.en)}`), "en"), listIn(docs.map((d) => d.ar), "ar")) : undefined, freight } : undefined,
  ownRequest: (ask: { first?: Bi; freight: boolean }): Bi => (!ask.first
    ? b("It gets its own request for its freight invoice once the goods are loaded.", "يصله طلب خاص بفاتورة الشحن بعد تحميل البضاعة.", "Он получает собственный запрос на инвойс за фрахт после погрузки товаров.")
    : ask.freight ? renderBi(msg("goods.dealMeansWords.2", { doc: { docType: "FREIGHT" }, first: { text: ask.first } }))
    : renderBi(msg("goods.dealMeansWords.3", { first: { text: ask.first } }))),
  /** the importer's forwarder books once the deal stands: after the credit, the payment in advance, or the proforma */
  forwarderAsked: (name: string, ask: { first?: Bi; freight: boolean }, payment?: string): Bi => {
    const freight = b(ask.first ? ", and for its freight invoice once the goods are loaded" : "", ask.first ? "، وفاتورة الشحن بعد تحميل البضاعة" : "");
    if (!ask.first) return renderBi(msg("goods.dealMeansWords.4", { doc: { docType: "FREIGHT" }, same: { code: `${name}` } }));
    const what = ask.first, more = ask.freight ? freight : b("", "");
    return payment === "lc"
      ? renderBi(msg("goods.dealMeansWords.5", { doc: { docType: "LC" }, same: { code: `${name}` }, what: { text: what }, more: { text: more } }))
      : payment === "advance" ? renderBi(msg("goods.dealMeansWords.6", { same: { code: `${name}` }, what: { text: what }, more: { text: more } }))
      : b(`The forwarder, ${name}, is asked for ${what.en} once the supplier's proforma invoice is in${more.en}.`, `يُطلب من وكيل الشحن ${name} ${what.ar} بعد ورود فاتورة المورد المبدئية${more.ar}.`, `У экспедитора ${name} запрашивается ${ruOf(what)} после поступления проформы-инвойса поставщика${ruOf(more)}.`);
  },
  /** the sailing dates come with the booking, from whoever books: the importer's forwarder, the importer itself with
   * none (manual run 7, M101: "your forwarder adds them" with "None, or not yet" chosen), or the supplier's side */
  bookingDates: (doc: Bi, youBook: boolean, supplier?: Bi, forwarder = true): Bi => {
    const sup = supplier?.en.trim() ? supplier : b("the supplier", "المورد", "поставщик");
    return renderBi(msg("wizard.bookingDates", { who: { key: !youBook ? "supplier" : forwarder ? "forwarder" : "you" }, sup: { text: sup }, doc: { text: doc } }));
  },
  /** what the importer needn't send: its company papers, from its account, and the broker's appointment, signed before
   * or signed now as the file opens (never "already signed" before it is: run K, 10 November) */
  papers: (appointment?: "signed" | "signing"): Bi => b(`Your company papers come from your account${appointment === "signed" ? ", and the broker's appointment is the one you have already signed" : appointment === "signing" ? ", and the broker's appointment is the one you sign as you open it" : ""}. Nothing to send for them.`,
    `أوراق شركتكم من حسابكم${appointment === "signed" ? "، وتفويض المخلّص هو الذي وقّعتموه من قبل" : appointment === "signing" ? "، وتفويض المخلّص هو الذي توقّعونه عند فتح الملف" : ""}، ولا حاجة لإرسالها.`, `Документы вашей компании берутся из вашей учетной записи${appointment === "signed" ? ", а назначение таможенного представителя — уже подписанное вами" : appointment === "signing" ? ", а назначение таможенного представителя — то, которое вы подписываете при открытии" : ""}. Отправлять для них ничего не нужно.`),
  signing: (broker: string): Bi => renderBi(msg("goods.signing", { broker: { text: { en: broker, ar: broker }, owns: true } })),
  byEmail: (email: string): Bi => renderBi(msg("goods.dealMeansWords.8", { email: { code: `${email}` } })),
  /** the clearance left to another party: it names the broker (`who`: its name; the party's role where it has none yet) */
  /** the button that asks whoever arranges the clearance: named, never "them" (run H, D384) */
  askArrange: (as: "supplier" | "line" | "forwarder"): Bi => (as === "forwarder" ? b("Ask your forwarder to arrange it", "اطلبوا من وكيل شحنكم ترتيبه", "Попросить экспедитора организовать это")
    : as === "line" ? b("Ask the shipping line to arrange it", "اطلبوا من الخط الملاحي ترتيبه", "Попросить судоходную линию организовать это") : b("Ask the supplier to arrange it", "اطلبوا من المورد ترتيبه", "Попросить поставщика организовать это")),
  arranging: (as: "supplier" | "line" | "forwarder", who?: string): Bi => {
    const w = who?.trim() ? b(who, who) : as === "supplier" ? b("the supplier", "المورد", "поставщик") : as === "line" ? b("the shipping line or its agent", "الخط الملاحي أو وكيله", "судоходная линия или ее агент") : b("your forwarder", "وكيل شحنكم", "ваш экспедитор");
    return renderBi(msg("goods.dealMeansWords.9", { w: { text: w } }));
  },
  awaited: (broker: string): Bi => renderBi(msg("goods.dealMeansWords.10", { broker: { code: `${broker}` } })),
  /** a further shipment under a credit already issued: the importer's copy of it goes on the file, with its bank */
  creditCopy: (ref: string, file: string): Bi => renderBi(msg("goods.dealMeansWords.11", { doc: { docType: "LC", short: true }, ref: { code: `${ref}` }, file: { code: `${file}` } })),
  /** the credit asked for with the proforma; the permits the goods need before they ship applied for first */
  creditAsked: (permits: Bi[]): Bi => permits.length
    ? b(`With the supplier's proforma invoice, apply for the ${listIn(permits.map((x) => lowerFirst(x.en)), "en")}, then ask your bank for the letter of credit from the file: it uploads it through its own link.`, `بفاتورة المورد المبدئية اطلبوا ${listIn(permits.map((x) => x.ar), "ar")}، ثم اطلبوا من بنككم الاعتماد المستندي من الملف، فيرفعه عبر رابطه الخاص.`, `С проформой-инвойсом поставщика подайте заявление на получение разрешительных документов (${listIn(permits.map((x) => lowerFirstRu(ruOf(x))), "ru")}), затем попросите банк открыть аккредитив по данным досье: банк загрузит его по собственной ссылке.`)
    : b("With the supplier's proforma invoice, ask your bank for the letter of credit from the file: it uploads it through its own link.", "بفاتورة المورد المبدئية اطلبوا من بنككم الاعتماد المستندي من الملف، فيرفعه عبر رابطه الخاص.", "С проформой-инвойсом поставщика попросите банк открыть аккредитив по данным досье: банк загрузит его по собственной ссылке."),
  appointed: (broker: string): Bi => renderBi(msg("goods.dealMeansWords.12", { broker: { code: `${broker}` } })) };

/** The new-file wizard's questions and choices that name the deal (new-shipment.tsx). */
export const wizardWords = {
  collection: (da: boolean): Bi => renderBi(msg("goods.wizardWords.1", { da: { key: da ? "yes" : "no" } })),
  madeIn: (country: Bi): Bi => renderBi(msg("goods.dealMeansWords.13", { country: { text: country } })),
  terms: (rule: string): Bi => fragment(msg("goods.dealMeansWords.14", { rule: { code: `${rule}` } })),
  fromZone: (zone: Bi): Bi => renderBi(msg("goods.dealMeansWords.15", { zone: { text: zone } })),
  /** goods leaving another GCC state: from its local market (duty paid there) or a free zone there */
  localMarket: (country: Bi): Bi => renderBi(msg("goods.dealMeansWords.16", { country: { text: country } })),
  freeZone: (country: Bi): Bi => renderBi(msg("goods.dealMeansWords.17", { country: { text: country } })),
  enteredGcc: (country: Bi): Bi => b(`The goods entered the GCC in ${country.en}: its customs declaration is asked. Where it shows the duty paid there, Kuwait doesn't charge it again.`, `دخلت البضاعة دول المجلس في ${country.ar}: يُطلب بيانها الجمركي هناك. وإذا أثبت سداد الرسوم، لا تُحصّل مرة أخرى في الكويت.`, `Товары ввезены в ССАГПЗ через страну «${ruOf(country)}»: запрашивается ее таможенная декларация. Если в ней указано, что пошлина уплачена там, Кувейт не взимает ее повторно.`),
  /** what the draft picked up already has, so the one meant is recognised: a list of names that hold commas of their
   * own ("Co., Ltd."; "Table, kitchen or other household articles"), so semicolons between them, the goods and the
   * payment in the sentence's own case (the run of 10 November) */
  carryingOn: (x: { supplier?: Bi; goods?: Bi; way?: Bi; terms?: string; payment?: Bi }): Bi => {
    const chosen = [x.supplier, x.goods && b(lowerFirst(x.goods.en), x.goods.ar), x.way, x.terms ? b(x.terms, x.terms) : undefined, x.payment && b(lowerFirst(x.payment.en), x.payment.ar)].filter((y): y is Bi => !!y?.en.trim());
    return chosen.length ? renderBi(msg("goods.carryingOn", { chosen: { list: chosen.map((y) => ({ text: y })), join: "semi" } })) : b("Carrying on with the shipment you started.", "متابعة الشحنة التي بدأتموها.", "Продолжение начатой вами поставки.");
  },
  howPay: (supplier?: Bi): Bi => { const sup = supplier?.en.trim() ? supplier : b("the supplier", "المورد", "поставщик"); return renderBi(msg("goods.dealMeansWords.19", { sup: { text: sup } })); },
  underCredit: (ref: string): Bi => renderBi(msg("goods.dealMeansWords.20", { doc: { docType: "LC", short: true }, ref: { code: `${ref}` } })),
  creditDrawn: (file: string): Bi => renderBi(msg("goods.dealMeansWords.21", { file: { code: `${file}` } })),
  asAgreed: (supplier?: Bi): Bi => { const sup = supplier?.en.trim() ? supplier : b("the supplier", "المورد", "поставщик"); return renderBi(msg("goods.dealMeansWords.22", { sup: { text: sup } })); } };
