import { type Bi, arFem, listIn, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { APPROVED_BODIES } from "./agency";
import { eblBill, originGroup } from "./catalog";
import { appointStage } from "./checklist-words";
import { agentOf, availableFrom, deliveredAgainst, dueOf, isAsk, isDeclared, isLater, isOpen, isOverdue, reusedHere, waitsFor } from "./engine";
import { laterWords, notYet } from "./item-words";
import { type Actor, canAskForOrder } from "./policy";
import { agencyOf, isApproval } from "./process";
import type { ChecklistItem, Shipment, State } from "./types";
import { modeTerms } from "./mode-words";
import { fragment, msg, renderBi } from "./msg";
import { partyNamed } from "./parties";
import { telexRelease } from "./bills";
import { docIn, rowChecked, rowDoc, sentBack, awaitsConfirm } from "./rows";
import { brokerAwaited } from "./stage";
import { departurePassed } from "./arrival";
import { bankHoldOf, holdingBank, holdReleased } from "./money";

// A document's requirement sheet (sheet.tsx): how whoever owes it gets it, who uses it next and for what, where it stands
// now for the reader, and the broker's appointment at its stage, as functions of the file and of who reads it (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out). The walks call it for every
// document at every step (server/test/journeys.test.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
export type SheetStepState = "done" | "now" | "next" | "problem";

/**
 * What the carrier's agent issues the delivery order against, said to the agent from the file: by air or road, with the
 * goods consigned to a bank, the release that bank recorded (its date and reference); else what the transport document
 * calls for (engine.ts deliveredAgainst). The agent's step said "once the air waybill is presented" on an air waybill
 * consigned to the collecting bank, whose release was on the file (the review of 10 November).
 */
export function issueDeliveryWords(st: Pick<State, "orgs" | "docs">, s: Shipment): Bi {
  const hold = bankHoldOf(s), r = holdReleased(s), bank = hold ? st.orgs[holdingBank(s)!]?.short : undefined;
  if (s.mode !== "sea" && hold && r && bank) {
    // (to the importer the step's title names: "the importer" here, never its name again; manual runs M1-M11)
    const to = r.to ? partyNamed(st, r.to) : b("the importer", "المستورد", "импортер"), ref = r.ref ? ` (${r.ref})` : "";
    return fragment(msg("sheetWords.issueDeliveryWords.1", { bank: { text: bank }, to: { text: to }, at: { date: r.at }, ref: { code: `${ref}` } }));
  }
  const against = deliveredAgainst(s, st, true);
  return renderBi(msg("sheetWords.issueDeliveryWords.2", { against: { text: against } }));
}

export function sheetWords(st: State, s: Shipment, it: ChecklistItem, a: Actor, now: number) {
  const org = a.org, mine = it.owner === org, isImporter = org === s.importer, brokerIsMe = s.broker === org;
  const ownerName = mine ? b("You", "أنتم", "Вы") : st.orgs[it.owner]?.short ?? b("", "");
  const later = notYet(st, s, it, now), open = isOpen(it), from = availableFrom(it, s);
  // made from another document that isn't in yet (the KUCAS certificate from the inspection report), or an agency's
  // release that follows the declaration
  const after = later && (waitsFor(it, s) || !from || !isLater(it, s, now)) ? laterWords(it, s, st, true) : undefined;
  const doc = rowDoc(st, it);
  const day = (iso: string | undefined) => b(fmtDate(iso, "en"), fmtDate(iso, "ar"), fmtDate(iso, "ru"));
  const brokerName = st.orgs[s.broker ?? ""]?.short ?? b("the broker", "المخلّص", "таможенный представитель");
  const sup = st.orgs[s.exporter]?.short ?? b("the supplier", "المورد", "поставщик"), impName0 = st.orgs[s.importer]?.short ?? b("the importer", "المستورد", "импортер");

  // how whoever owes it gets it, before it reaches the file: as "you" (the reader owes it) and as a third person
  const group = originGroup(s.origin.country);
  // (in Russian the reader's own step reads as a task, in the infinitive: "выпустить и подписать")
  const v = (youEn: string, youAr: string, theyEn: string, theyAr: string, youRu?: string, theyRu?: string) => ({ you: b(youEn, youAr, youRu), they: b(theyEn, theyAr, theyRu) });
  const against = deliveredAgainst(s, st), againstYou = deliveredAgainst(s, st, true);
  const agentName = agentOf(st, s);
  const issuer = it.owner === s.agent;
  // the goods on board a day or more ago (the file's ship date): what follows their loading is no longer to come
  const loaded = departurePassed(s.etd, now);
  const bodies = { en: listIn(APPROVED_BODIES, "en", { or: true }), ar: listIn(APPROVED_BODIES, "ar", { or: true }), ru: listIn(APPROVED_BODIES, "ru", { or: true }) };
  const GETS: Partial<Record<string, { you: Bi; they: Bi }>> = {
    INV: v("issue and sign it", "أصدروها ووقّعوها", "issues and signs it", "يصدرها ويوقّعها", "выпустить и подписать", "выпускает и подписывает"),
    PL: v("issue and stamp it", "أصدروها واختموها", "issues and stamps it", "يصدرها ويختمها", "выпустить и заверить печатью", "выпускает и заверяет печатью"),
    COO: group !== "other" && it.rule === "O-COO-A" ? v("get the certificate on form A from the country's authorised body", "احصلوا على الشهادة على النموذج A من الجهة المخولة في البلد", "gets the certificate on form A from the country's authorised body", "يحصل على الشهادة على النموذج A من الجهة المخولة في البلد", "получить сертификат по форме A в уполномоченном органе страны", "получает сертификат по форме A в уполномоченном органе страны")
        // (PAAF's veterinary quarantine asks it attested by Kuwait's embassy, for animals and their products)
        : it.rule === "G-COO-VET" ? v("get it from the chamber, attested by Kuwait's embassy", "احصلوا عليها من الغرفة معتمدة من سفارة الكويت", "gets it from the chamber, attested by Kuwait's embassy", "يحصل عليها من الغرفة معتمدة من سفارة الكويت", "получить в торговой палате", "получает в торговой палате")
          : v("get it from the chamber", "احصلوا عليها من الغرفة", "gets it from the chamber", "يحصل عليها من الغرفة", "получить в торговой палате", "получает в торговой палате"),
    // (the line that carries the goods issues it; anyone else gets it from the line; once loaded, no more "once")
    // (in bulk on a chartered vessel, the vessel's owners or their agent for the master, as its help says: guide.ts,
    // CHARTER_BILL_ISSUER; manual run 7, M112)
    BL: s.bulk && s.mode === "sea" && it.owner !== s.line
      ? v("get it from the vessel's owners or their agent", "احصلوا عليه من ملاك السفينة أو وكيلهم", "gets it from the vessel's owners or their agent", "يحصل عليه من ملاك السفينة أو وكيلهم", "получить у судовладельцев или их агента", "получает у судовладельцев или их агента")
      : it.owner === s.line
      ? loaded ? v("issue it", "أصدروها", "issues it", "يصدرها", "выпустить", "выпускает") : v("issue it once the goods are loaded", "أصدروها بعد تحميل البضاعة", "issues it once the goods are loaded", "يصدرها بعد تحميل البضاعة", "выпустить после погрузки товаров", "выпускает после погрузки товаров")
      : loaded ? v("get it from the shipping line", "احصلوا عليها من الخط الملاحي", "gets it from the shipping line", "يحصل عليها من الخط الملاحي", "получить у судоходной линии", "получает у судоходной линии")
      : v("get it from the shipping line once the goods are loaded", "احصلوا عليها من الخط الملاحي بعد تحميل البضاعة", "gets it from the shipping line once the goods are loaded", "يحصل عليها من الخط الملاحي بعد تحميل البضاعة", "получить у судоходной линии после погрузки товаров", "получает у судоходной линии после погрузки товаров"),
    EBL: v("pass the eBL on in Sila", "انقلوا سند الشحن الإلكتروني في صلة", "passes the eBL on in Sila", "ينقل سند الشحن الإلكتروني في صلة", "передать электронный коносамент в Sila", "передает электронный коносамент в Sila"),
    AWB: v("get it from the airline when the goods fly", "احصلوا عليها من شركة الطيران عند الإقلاع", "gets it from the airline when the goods fly", "يحصل عليها من شركة الطيران عند الإقلاع", "получить у авиакомпании при отправке груза", "получает у авиакомпании при отправке груза"),
    CMR: v("fill it in with the road carrier as the truck leaves", "عبّئوه مع الناقل البري عند انطلاق الشاحنة", "fills it in with the road carrier as the truck leaves", "يعبّئه مع الناقل البري عند انطلاق الشاحنة", "заполнить с автоперевозчиком при отправке грузовика", "заполняет с автоперевозчиком при отправке грузовика"),
    // against what the file's transport document calls for: the bill surrendered, a waybill's named consignee, the
    // origin office's telex release, the air waybill's consignee, or the bank's release; the agent issues it, and the
    // broker or the importer, with no agent asked for it, collects it from the agent
    DO: issuer ? v(`issue it against ${againstYou.en}, once the charges are paid`, `أصدروه مقابل ${againstYou.ar} بعد دفع الرسوم`, `issues it against ${against.en}, once the charges are paid`, `يصدره مقابل ${against.ar} بعد دفع الرسوم`, `выпустить по документу: ${againstYou.ru ?? againstYou.en}, после оплаты сборов`, `выпускает по документу: ${against.ru ?? against.en}, после оплаты сборов`)
      : v(`collect it from ${agentName.en}, which issues it against ${against.en} once the charges are paid,`, `استلموه من ${agentName.ar} الذي يصدره مقابل ${against.ar} بعد دفع الرسوم،`,
        `collects it from ${agentName.en}, which issues it against ${against.en} once the charges are paid,`, `يستلمه من ${agentName.ar} الذي يصدره مقابل ${against.ar} بعد دفع الرسوم،`, `получить у ${agentName.ru ?? agentName.en}, который выпускает его по документу: ${against.ru ?? against.en}, после оплаты сборов,`, `получает у ${agentName.ru ?? agentName.en}, который выпускает его по документу: ${against.ru ?? against.en}, после оплаты сборов,`),
    // the freight invoice from whoever carries the goods, or books their carriage (manual run 7, M112: "get it")
    FREIGHT: it.owner === s.forwarder ? v("issue it", "أصدروها", "issues it", "يصدرها", "выпустить", "выпускает")
      : s.bulk && s.mode === "sea" ? v("get it from the vessel's owners", "احصلوا عليها من ملاك السفينة", "gets it from the vessel's owners", "يحصل عليها من ملاك السفينة", "получить у судовладельцев", "получает у судовладельцев")
      : s.forwarder ? v("get it from your forwarder", "احصلوا عليها من وكيل الشحن", "gets it from its forwarder", "يحصل عليها من وكيل الشحن", "получить у экспедитора", "получает у экспедитора")
      : s.mode === "air" ? v("get it from the airline", "احصلوا عليها من شركة الطيران", "gets it from the airline", "يحصل عليها من شركة الطيران", "получить у авиакомпании", "получает у авиакомпании")
      : s.mode === "land" ? v("get it from the road carrier", "احصلوا عليها من الناقل البري", "gets it from the road carrier", "يحصل عليها من الناقل البري", "получить у автоперевозчика", "получает у автоперевозчика")
      : v("get it from the shipping line", "احصلوا عليها من الخط الملاحي", "gets it from the shipping line", "يحصل عليها من الخط الملاحي", "получить у судоходной линии", "получает у судоходной линии"),
    // (one list with "and submit it" after it: "insures the goods, gets the certificate and submits it", never
    // "… and sends the certificate and submits it"; manual run 13, M147)
    INSCERT: v("insure the goods, get the certificate", "أمّنوا البضاعة واحصلوا على الشهادة", "insures the goods, gets the certificate", "يؤمّن البضاعة ويحصل على الشهادة", "застраховать товары, получить сертификат", "страхует товары, получает сертификат"),
    KTIR: v(`book the inspection with a PAI-approved body (${bodies.en})`, `احجزوا الفحص لدى جهة معتمدة من الهيئة (${bodies.ar})`, `books the inspection with a PAI-approved body (${bodies.en})`, `يحجز الفحص لدى جهة معتمدة من الهيئة (${bodies.ar})`, `заказать инспекцию в аккредитованном органе (${bodies.ru})`, `заказывает инспекцию в аккредитованном органе (${bodies.ru})`),
    COC: v("apply to the Public Authority for Industry with the exporter's inspection report", "تقدّموا إلى الهيئة العامة للصناعة بتقرير الفحص من المصدّر", "applies to the Public Authority for Industry with the exporter's inspection report", "يتقدّم إلى الهيئة العامة للصناعة بتقرير الفحص من المصدّر", "подать заявление с отчетом об инспекции экспортера", "подает заявление с отчетом об инспекции экспортера"),
    PRE: v("file the pre-clearance in the customs system", "قدّموا التخليص المسبق في النظام الجمركي", "files the pre-clearance in the customs system", "يقدّم التخليص المسبق في النظام الجمركي", "подать предварительную информацию в таможенную систему", "подает предварительную информацию в таможенную систему"),
    LC: v("have your bank issue it (the bank can upload it through its own link)", "اطلبوا من بنككم إصداره (ويمكن للبنك رفعه عبر رابطه الخاص)", "has its bank issue it", "يطلب من بنكه إصداره", "поручить банку выпустить его (банк может загрузить его по своей ссылке)", "поручает своему банку выпустить его"),
  };
  // an approval is the agency's to issue: the file takes the one issued, nothing about the application
  const agency = agencyOf(it) ?? b("the agency", "الجهة", "орган");
  // an eBL file's bill: issued here by the line, never fetched and uploaded (the supplier names the line, where it holds
  // the item); its holder surrenders it for the delivery order
  const eblHere = eblBill(s, it.type);
  if (eblHere) GETS.BL = it.owner === s.line
    ? v("issue the eBL in Sila once the goods are on board", "أصدروا سند الشحن الإلكتروني في صلة بعد شحن البضاعة على متن السفينة", "issues the eBL in Sila once the goods are on board", "يصدر سند الشحن الإلكتروني في صلة بعد شحن البضاعة على متن السفينة", "выпустить электронный коносамент в Sila после погрузки товаров на борт", "выпускает электронный коносамент в Sila после погрузки товаров на борт")
    : v("name the shipping line, which issues the eBL in Sila once the goods are on board", "سمّوا الخط الملاحي الذي يصدر سند الشحن الإلكتروني في صلة بعد شحن البضاعة على متن السفينة", "names the shipping line, which issues the eBL in Sila once the goods are on board", "يسمّي الخط الملاحي الذي يصدر سند الشحن الإلكتروني في صلة بعد شحن البضاعة على متن السفينة", "указать судоходную линию, которая выпускает электронный коносамент в Sila после погрузки на борт", "указывает судоходную линию, которая выпускает электронный коносамент в Sila после погрузки на борт");
  // (what follows getting it: submitting it, except an eBL, issued in Sila)
  const submit = eblHere ? { you: "", youAr: "", youRu: "", they: "", theyAr: "", theyRu: "" } : { you: " and submit it", youAr: " ثم قدّموا المستند", youRu: " и загрузить", they: " and submits it", theyAr: " ثم يقدّم المستند", theyRu: " и загружает" };
  const how = GETS[it.type] ?? (isApproval(it.type) ? v(`get it from ${agency.en}`, `احصلوا عليه من ${agency.ar}`, `gets it from ${agency.en}`, `يحصل عليه من ${agency.ar}`, `получить: ${agency.ru ?? agency.en}`, `получает: ${agency.ru ?? agency.en}`) : v("get it", "احصلوا عليه", "provides it", "يقدّمه", "получить", "предоставляет"));
  // who uses it next, and for what
  const declares = brokerIsMe ? b("You declare with it in the customs system", "تقدّمون البيان بموجبه في النظام الجمركي", "Вы декларируете с ним в таможенной системе") : fragment(msg("sheetWords.sheetWords.1", { brokerName: { text: brokerName } }));
  const agentIs = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  const uses: Partial<Record<string, Bi>> = {
    // a sea waybill or a bill surrendered at origin is never handed in: the agent releases on the consignee's identity or
    // the origin office's word
    // (to the agent the file names, or the one its bill makes it: the forwarder's at the port under its house bill, run I)
    BL: eblHere ? renderBi(msg("sheetWords.sheetWords.2", { doc: { docType: "DO" }, agentIs: { text: agentIs } }))
      : s.billKind === "swb" || telexRelease(s) ? renderBi(msg("sheetWords.sheetWords.3", { doc: { docType: "DO" }, agentIs: { text: agentIs }, against: { text: against } }))
      : brokerIsMe ? renderBi(msg("sheetWords.sheetWords.4", { doc: { docType: "DO" }, agentIs: { text: agentIs } })) : fragment(msg("sheetWords.sheetWords.5", { doc: { docType: "DO" }, brokerName: { text: brokerName }, agentIs: { text: agentIs } })),
    EBL: renderBi(msg("sheetWords.sheetWords.2", { doc: { docType: "DO" }, agentIs: { text: agentIs } })),
    DO: fragment(msg("sheetWords.sheetWords.7", { declares: { text: declares }, arrivalAt: { text: modeTerms(s.mode).arrivalAt } })),
    CMR: b("Presented at the border post when the truck arrives", "يُقدَّم في المنفذ البري عند وصول الشاحنة", "Предъявляется в пункте пропуска при прибытии грузовика"),
    PRE: b("The truck clears the border without waiting", "تعبر الشاحنة المنفذ دون انتظار", "Грузовик проходит границу без ожидания"),
    LC: b("The bank examines the supplier's documents against it before paying", "يفحص البنك مستندات المورد مقابله قبل الدفع", "Банк проверяет документы поставщика на соответствие ему перед оплатой"),
    // (payment records are the sale's, not the declaration's: B4, 8 November, an MT103 read "the broker declares with it")
    SETTLE: org === s.exporter ? b("You trace the payment with it, and ship once the money is in", "تتتبّعون الدفعة بموجبه، وتشحنون بعد وصول المبلغ", "Вы отслеживаете по нему платеж и отгружаете после поступления денег")
      : fragment(msg("sheetWords.sheetWords.8", { sup: { text: sup } })),
    PROFORMA: s.payment === "lc" ? b("The bank issues the credit against it", "يصدر البنك الاعتماد بموجبها", "Банк открывает аккредитив на его основании")
      : s.payment === "advance" ? fragment(msg("sheetWords.sheetWords.29", { isImporter: { key: isImporter ? "yes" : "no" }, impName0: { text: impName0 } }))
      : b("The commercial invoice follows it when the goods ship", "تتبعها الفاتورة التجارية عند الشحن", "Коммерческий инвойс следует за ним при отгрузке товаров"),
    KTIR: fragment(msg("sheetWords.sheetWords.9", { declares: { text: declares } })),
  };
  const use = uses[it.type] ?? declares;

  // the broker's appointment is never uploaded: the importer signs it in Sila once per broker, and it covers every
  // shipment the importer gives that broker, who accepts each (the owner, 7 November)
  const appoint = it.type === "MANDATE" ? appointStage(st, s) : undefined;
  const named = s.broker ?? brokerAwaited(s);
  const bName = st.orgs[named ?? ""]?.short ?? b("the broker", "المخلّص", "таможенный представитель");
  const impName = st.orgs[s.importer]?.short ?? b("the importer", "المستورد", "импортер");
  const mandate = named ? st.mandates.find((m) => m.importer === s.importer && m.broker === named && m.state !== "ended") : undefined;
  // signed: the copy on the file is dated as the appointment was; one asked and not answered yet, as it was signed
  const signedOn = doc?.date ?? (mandate?.state === "active" || mandate?.state === "requested" ? mandate.signed?.at ?? mandate.from : undefined);
  const appointSteps: { text: Bi; when?: Bi; state: SheetStepState }[] = [
    { text: isImporter ? b("You appoint the broker in Sila, once: it covers every shipment you give it", "تفوّضون المخلّص في صلة مرة واحدة، ويغطّي التفويض كل شحنة تسلّمونها له", "Вы назначаете таможенного представителя в Sila один раз: назначение охватывает каждую поставку, которую вы ему поручаете") : fragment(msg("sheetWords.sheetWords.10", { impName: { text: impName } })),
      when: signedOn ? day(signedOn) : undefined, state: signedOn ? "done" : appoint === "invited" ? "next" : "now" },
    // the broker accepts each shipment
    ...(appoint === "in" ? [] : [{ text: named ? fragment(msg("sheetWords.sheetWords.11", { bName: { text: bName } })) : b("The broker accepts this shipment", "يقبل المخلّص هذه الشحنة", "Таможенный представитель принимает эту поставку"), state: appoint === "asked" ? "now" as const : "next" as const }]),
    { text: named ? (brokerIsMe ? b("You declare with it in the customs system", "تقدّمون البيان بموجبه في النظام الجمركي", "Вы декларируете с ним в таможенной системе") : fragment(msg("sheetWords.sheetWords.1", { brokerName: { text: bName } }))) : b("The broker declares with it in the customs system", "يقدّم المخلّص البيان بموجبه في النظام الجمركي", "Таможенный представитель декларирует с ним в таможенной системе"), state: isDeclared(s) ? "done" : "next" },
  ];
  const appointNow = appoint === "in" ? renderBi(msg("sheetWords.sheetWords.13", { signedOn: { text: day(signedOn) }, bName: { text: bName } }))
    : appoint === "asked" ? mandate?.state === "requested"
      ? b(`Signed ${day(signedOn).en}. Waiting for ${bName.en} to accept it${isImporter ? ". You're told when it answers" : ""}.`, `وُقّع ${day(signedOn).ar}، وبانتظار قبول ${bName.ar}${isImporter ? "، ويصلكم ردّه" : ""}.`, `Подписано ${ruOf(day(signedOn))}. Ожидается, что ${ruOf(bName)} примет его${isImporter ? ". Вы получите уведомление о его ответе" : ""}.`)
      : b(`Waiting for ${bName.en} to accept this shipment${isImporter ? ". You're told when it answers" : ""}.`, `بانتظار قبول ${bName.ar} لهذه الشحنة${isImporter ? "، ويصلكم ردّه" : ""}.`, `Ожидается, что ${ruOf(bName)} примет эту поставку${isImporter ? ". Вы получите уведомление о его ответе" : ""}.`)
    : appoint === "sign" ? isImporter ? renderBi(msg("sheetWords.sheetWords.14", { bName: { text: bName, owns: true } }))
      : renderBi(msg("sheetWords.sheetWords.15", { impName: { text: impName }, bName: { text: bName, owns: true } }))
    : appoint === "invited" ? renderBi(msg("sheetWords.sheetWords.26", { isImporter: { key: isImporter ? "yes" : "no" }, bName: { text: bName } }))
    : isImporter ? b("Your step: choose your broker. One you appointed takes it without a new signature; one new to you, you appoint in Sila as you choose it. There is nothing to upload.", "خطوتكم: اختاروا مخلّصكم. يتسلّمها مخلّص فوّضتموه دون توقيع جديد، ومخلّص جديد عليكم تفوّضونه في صلة عند اختياره، دون رفع أي مستند.", "Ваш шаг: выберите таможенного представителя. Назначенный вами принимает поставку без новой подписи; нового вы назначаете в Sila при выборе. Загружать ничего не нужно.")
      : renderBi(msg("sheetWords.sheetWords.16", { impName: { text: impName } }));

  // a document asked beyond the checklist is neither checked against the file nor declared with: Sila can't tell what it
  // is for (the owner, 9 November). It reaches whoever asked for it, who shares it where it is needed
  const asker = isAsk(it) ? (it.asker === org ? undefined : st.orgs[it.asker ?? ""]?.short ?? b("", "")) : null;
  const askedUse: Bi = asker ? fragment(msg("sheetWords.sheetWords.17", { asker: { text: asker } }))
    : b("You receive it and share it where it is needed", "تتسلّمونه وتشاركونه حيث يلزم", "Вы получаете его и пересылаете туда, где он нужен");
  const steps: { text: Bi; when?: Bi; state: SheetStepState }[] = appoint ? appointSteps : [
    {
      text: it.fromPapers ? b("Attached from company papers", "أُرفقت من أوراق الشركة", "Приложено из документов компании") : mine ? b(`You ${how.you.en}${submit.you}`, `${how.you.ar}${submit.youAr}`, `Ваш шаг: ${how.you.ru ?? how.you.en}${submit.youRu}`) : b(`${ownerName.en} ${how.they.en}${submit.they}`, `${ownerName.ar} ${how.they.ar}${submit.theyAr}`, `${ruOf(ownerName)} ${how.they.ru ?? how.they.en}${submit.theyRu}`),
      when: doc ? day(doc.at) : later && after ? after : later && from ? fragment(msg("bank.collectionStepsWords.9", { owner: { text: day(from) } }))
        : dueOf(it) && isOverdue(it, now) ? fragment(msg("sheet.wasDue", { dueAt: { date: dueOf(it) } })) : dueOf(it) ? fragment(msg("sheetWords.sheetWords.19", { dueAt: { text: day(dueOf(it)) } })) : undefined,
      state: doc ? "done" : later ? "next" : "now",
    },
    {
      text: sentBack(it) ? b(`Returned to ${mine ? "you" : ownerName.en} for correction`, `أُعيد ${mine ? "إليكم" : `إلى ${ownerName.ar}`} للتصحيح`, `Возвращено ${mine ? "вам" : `компании ${ruOf(ownerName)}`} на исправление`) : asker !== null ? askedUse : b("Checked against the rest of the file", "يُفحص مقابل بقية الملف", "Сверено с остальным досье"),
      state: rowChecked(it) ? "done" : awaitsConfirm(it) ? "now" : sentBack(it) ? "problem" : "next",
    },
    ...(asker !== null ? [] : [{ text: use, state: (isDeclared(s) ? "done" : "next") as SheetStepState }]),
  ];

  // the deadline, once the file's dates give it one
  const by = dueOf(it) ? { en: ` by ${day(dueOf(it)).en}`, ar: ` بحلول ${day(dueOf(it)).ar}`, ru: ` до ${ruOf(day(dueOf(it)))}` } : { en: "", ar: "", ru: "" };
  const youDo = { en: `${how.you.en}${submit.you.replace(" here", "")}`, ar: `${how.you.ar}${submit.youAr.replace(" هنا", "")}`, ru: `${how.you.ru ?? how.you.en}${submit.youRu}` };
  // what happens now, for the person reading; closed, only when it came (or what's left to confirm)
  const fem = arFem(it.label.ar), sent = fem ? "أُرسلت" : "أُرسل";
  const nowText: Bi | undefined = appoint ? appointNow : !open
    // (the verb agrees with the document's Arabic name: «الفاتورة التجارية · أُرسلت»)
    ? (awaitsConfirm(it) ? b(`Sent${doc ? ` ${day(doc.at).en}` : ""}. A field to confirm by the sender.`, `${sent}${doc ? ` ${day(doc.at).ar}` : ""}، وبانتظار تأكيد المرسل لحقل فيه.`, `Отправлено${doc ? ` ${ruOf(day(doc.at))}` : ""}. Есть поле, которое должен подтвердить отправитель.`) : doc ? (doc.version > 1 ? renderBi(msg("sheetWords.sheetWords.27", { fem: { key: fem ? "yes" : "no" }, at: { text: day(doc.at) } })) : b(`Sent ${day(doc.at).en}.`, `${sent} ${day(doc.at).ar}.`, `Отправлено ${ruOf(day(doc.at))}.`)) : undefined)
    : mine
      ? sentBack(it) ? reusedHere(s, it) ? b("Returned to you: it is on another file. Send the one issued for this shipment.", "أُعيد إليكم لأنه في ملف آخر. أرسلوا المستند الصادر لهذه الشحنة.", "Возвращено вам: он есть в другом досье. Отправьте документ, выданный для этой поставки.") : b("Returned to you. Send a corrected version.", "أُعيد إليكم. أرسلوا نسخة مصحّحة.", "Возвращено вам. Отправьте исправленную версию.")
        : later && after ? renderBi(msg("sheetWords.sheetWords.20", { after: { text: after }, youDo: { text: youDo }, by: { text: by } }))
        : later ? b(`Your step, from ${from ? day(from).en : day(dueOf(it)).en}: ${youDo.en}.`, `خطوتكم، من ${from ? day(from).ar : day(dueOf(it)).ar}: ${youDo.ar}.`, `Ваш шаг с ${from ? day(from).ru : day(dueOf(it)).ru}: ${youDo.ru}.`)
          : dueOf(it) && isOverdue(it, now) ? renderBi(msg("sheet.yourStepDue", { act: { text: youDo }, dueAt: { date: dueOf(it) } }))
          : renderBi(msg("sheetWords.sheetWords.21", { youDo: { text: youDo }, by: { text: by } }))
      : sentBack(it) ? renderBi(msg("sheetWords.sheetWords.22", { ownerName: { text: ownerName } }))
        : later ? b(`${ownerName.en} submits it ${after?.en ?? (from ? `from ${day(from).en}` : by.en.trim() || "once the dates are known")}. There is nothing for you to do until then.`, `يقدّم ${ownerName.ar} المستند ${after?.ar ?? (from ? `من ${day(from).ar}` : by.ar.trim() || "عند تحديد المواعيد")}. لا شيء مطلوب منكم حتى ذلك الحين.`, `${ruOf(ownerName)} загружает документ ${after?.ru ?? after?.en ?? (from ? `с ${ruOf(day(from))}` : (by.ru ?? "").trim() || "когда станут известны даты")}. До тех пор от вас ничего не требуется.`)
          : isOverdue(it, now) ? renderBi(msg("sheetWords.sheetWords.23", { ownerName: { text: ownerName }, dueAt: { text: day(dueOf(it)) } }))
            : renderBi(msg("sheetWords.sheetWords.28", { ownerName: { text: ownerName }, dueAt: { text: day(dueOf(it)) }, dueAt2: { key: dueOf(it) ? "yes" : "no" } }));
  // the appointment's line to the importer: signed once it is, waiting on the broker's acceptance as much as after it
  // (a first-time run read "Yours to sign" over "Signed 7 Nov 2026. Waiting for … to accept it", 7 November)
  const appointLine = appoint ? (open && appoint === "choose" ? b("Yours: choose the broker", "عليكم اختيار المخلّص", "Ваше: выбрать таможенного представителя") : open && appoint !== "asked" ? b("Yours to sign", "عليكم توقيعه", "Вам подписать") : b("Signed by you", "وقّعتموه", "Подписано вами")) : undefined;
  return {
    appoint, appointLine, later, steps, now: nowText,
    remind: renderBi(msg("sheetWords.sheetWords.24", { ownerName: { text: ownerName } })),
    // the delivery order still to come, to the importer or its broker: they ask the agent at arrival for it, or another
    // in place of the one asked (the line abroad, by default, until its agent at the port is named: the broker had no
    // way to name it, 9 November)
    askAgent: it.type === "DO" && open && !docIn(it) && canAskForOrder(s, a)
      ? it.owner === s.agent ? b("Ask another agent for it", "اطلبوه من وكيل آخر", "Запросить у другого агента") : renderBi(msg("sheetWords.sheetWords.25", { agentName: { text: agentName } }))
      : undefined,
  };
}
