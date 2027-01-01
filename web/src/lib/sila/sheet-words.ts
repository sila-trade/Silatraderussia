import { type Bi, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { eblBill, originGroup } from "./catalog";
import { appointStage } from "./checklist-words";
import { agentOf, availableFrom, deliveredAgainst, transportDoc, dueOf, isAsk, isDeclared, isLater, isOpen, isOverdue, reusedHere, waitsFor } from "./engine";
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
import { importerSide } from "./view";

// A document's requirement sheet (sheet.tsx): how whoever owes it gets it, who uses it next and for what, where it stands
// now for the reader, and the broker's appointment at its stage, as functions of the file and of who reads it (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out). The walks call it for every
// document at every step (server/test/journeys.test.ts).

const b = (en: string, ru?: string): Bi => ({ en, ru });
export type SheetStepState = "done" | "now" | "next" | "problem";

/**
 * What the carrier's agent issues the delivery order against, said to the agent from the file: by air or road, with the
 * goods consigned to a bank, the release that bank recorded (its date and reference); else what the transport document
 * calls for (engine.ts deliveredAgainst). The agent's step said "once the air waybill is presented" on an air waybill
 * consigned to the collecting bank, whose release was on the file (the review of 10 November).
 */
/** The file's transport document issued by a forwarder (a house bill): the forwarder booked the carriage and bills it. */
const forwarderIssued = (st: Pick<State, "docs" | "orgs">, s: Shipment) => {
  const by = transportDoc(st, s)?.submittedBy;
  return !!by && by !== s.exporter && st.orgs[by]?.profile === "forwarder";
};

export function issueDeliveryWords(st: Pick<State, "orgs" | "docs">, s: Shipment): Bi {
  const hold = bankHoldOf(s), r = holdReleased(s), bank = hold ? st.orgs[holdingBank(s)!]?.short : undefined;
  if (s.mode !== "sea" && hold && r && bank) {
    // (to the importer the step's title names: "the importer" here, never its name again; manual runs M1-M11)
    const to = r.to ? partyNamed(st, r.to) : b("the importer", "импортер"), ref = r.ref ? ` (${r.ref})` : "";
    return fragment(msg("sheetWords.issueDeliveryWords.1", { bank: { text: bank }, to: { text: to }, at: { date: r.at }, ref: { code: `${ref}` } }));
  }
  const against = deliveredAgainst(s, st, true);
  return renderBi(msg("sheetWords.issueDeliveryWords.2", { against: { text: against } }));
}

export function sheetWords(st: State, s: Shipment, it: ChecklistItem, a: Actor, now: number) {
  // (the importer's rows are its broker's to send on a file the broker runs for its client off Sila, view.ts importerSide:
  // the sheet read "Waiting for" the client, nothing from you, while the file's steps said the broker does them; the real
  // shipments' run, 1 January 2027)
  const owner = it.owner === s.importer ? importerSide(st, s) : it.owner;
  const org = a.org, mine = owner === org, isImporter = org === s.importer, brokerIsMe = s.broker === org;
  const ownerName = mine ? b("You", "Вы") : st.orgs[owner]?.short ?? b("");
  const later = notYet(st, s, it, now), open = isOpen(it), from = availableFrom(it, s);
  // made from another document that isn't in yet (the the technical regulations certificate from the inspection report), or an agency's
  // release that follows the declaration
  const after = later && (waitsFor(it, s) || !from || !isLater(it, s, now)) ? laterWords(it, s, st, true) : undefined;
  const doc = rowDoc(st, it);
  const day = (iso: string | undefined) => b(fmtDate(iso, "en"), fmtDate(iso, "ru"));
  const brokerName = st.orgs[s.broker ?? ""]?.short ?? b("the broker", "таможенный представитель");
  const sup = st.orgs[s.exporter]?.short ?? b("the supplier", "поставщик"), impName0 = st.orgs[s.importer]?.short ?? b("the importer", "импортер");

  // how whoever owes it gets it, before it reaches the file: as "you" (the reader owes it) and as a third person
  const group = originGroup(s.origin.country);
  // (in Russian the reader's own step reads as a task, in the infinitive: "выпустить и подписать")
  const v = (youEn: string, theyEn: string, youRu?: string, theyRu?: string) => ({ you: b(youEn, youRu), they: b(theyEn, theyRu) });
  const against = deliveredAgainst(s, st), againstYou = deliveredAgainst(s, st, true);
  const agentName = agentOf(st, s);
  const issuer = it.owner === s.agent;
  // the goods on board a day or more ago (the file's ship date): what follows their loading is no longer to come
  const loaded = departurePassed(s.etd, now);
  const GETS: Partial<Record<string, { you: Bi; they: Bi }>> = {
    INV: v("issue and sign it", "issues and signs it", "выставить и подписать", "выставляет и подписывает"),
    PL: v("issue and stamp it", "issues and stamps it", "составить и заверить печатью", "составляет и заверяет печатью"),
    COO: group !== "other" && it.rule === "O-COO-A" ? v("get the certificate on form A from the country's authorised body", "gets the certificate on form A from the country's authorised body", "получить сертификат по форме A в уполномоченном органе страны", "получает сертификат по форме A в уполномоченном органе страны")
          : v("get it from the chamber", "gets it from the chamber", "получить в торгово-промышленной палате", "получает в торгово-промышленной палате"),
    // (the line that carries the goods issues it; anyone else gets it from the line; once loaded, no more "once")
    // (in bulk on a chartered vessel, the vessel's owners or their agent for the master, as its help says: guide.ts,
    // CHARTER_BILL_ISSUER; manual run 7, M112)
    BL: s.bulk && s.mode === "sea" && it.owner !== s.line
      ? v("get it from the vessel's owners or their agent", "gets it from the vessel's owners or their agent", "получить у судовладельцев или их агента", "получает у судовладельцев или их агента")
      : it.owner === s.line
      ? loaded ? v("issue it", "issues it", "выдать", "выдает") : v("issue it once the goods are loaded", "issues it once the goods are loaded", "выдать после погрузки товаров", "выдает после погрузки товаров")
      // (on a file by rail the bill is the sea leg's, beside the railway's note: said so, QA WL-08)
      : s.mode === "rail"
      ? loaded ? v("get it from the shipping line that carried the sea leg", "gets it from the shipping line that carried the sea leg", "получить у судоходной линии, перевозившей товары на морском плече", "получает у судоходной линии, перевозившей товары на морском плече")
      : v("get it from the shipping line once the goods are loaded for the sea leg", "gets it from the shipping line once the goods are loaded for the sea leg", "получить у судоходной линии после погрузки товаров на морское плечо", "получает у судоходной линии после погрузки товаров на морское плечо")
      : loaded ? v("get it from the shipping line", "gets it from the shipping line", "получить у судоходной линии", "получает у судоходной линии")
      : v("get it from the shipping line once the goods are loaded", "gets it from the shipping line once the goods are loaded", "получить у судоходной линии после погрузки товаров", "получает у судоходной линии после погрузки товаров"),
    EBL: v("pass the eBL on in Sila", "passes the eBL on in Sila", "передать электронный коносамент в Sila", "передает электронный коносамент в Sila"),
    AWB: v("get it from the airline when the goods fly", "gets it from the airline when the goods fly", "получить у авиакомпании при отправке груза", "получает у авиакомпании при отправке груза"),
    CMR: v("fill it in with the road carrier as the truck leaves", "fills it in with the road carrier as the truck leaves", "оформить вместе с автоперевозчиком при отправке автомобиля", "оформляет вместе с автоперевозчиком при отправке автомобиля"),
    // against what the file's transport document calls for: the bill surrendered, a waybill's named consignee, the
    // origin office's telex release, the air waybill's consignee, or the bank's release; the agent issues it, and the
    // broker or the importer, with no agent asked for it, collects it from the agent
    DO: issuer ? v(`issue it against ${againstYou.en}, once the charges are paid`, `issues it against ${against.en}, once the charges are paid`, `выдать (основание: ${againstYou.ru ?? againstYou.en}) после оплаты сборов`, `выдает (основание: ${against.ru ?? against.en}) после оплаты сборов`)
      : v(`collect it from ${agentName.en}, which issues it against ${against.en} once the charges are paid,`,
        `collects it from ${agentName.en}, which issues it against ${against.en} once the charges are paid,`, `получить у агента (${agentName.ru ?? agentName.en}), который выдает его (основание: ${against.ru ?? against.en}) после оплаты сборов,`, `получает у агента (${agentName.ru ?? agentName.en}), который выдает его (основание: ${against.ru ?? against.en}) после оплаты сборов,`),
    // the freight invoice from whoever carries the goods, or books their carriage (manual run 7, M112: "get it")
    // (and a forwarder that issued the transport document, a house air waybill on an EXW file, bills the carriage it
    // booked: never "from the airline"; audit Obs-9g)
    FREIGHT: it.owner === s.forwarder ? v("issue it", "issues it", "выставить", "выставляет")
      : s.bulk && s.mode === "sea" ? v("get it from the vessel's owners", "gets it from the vessel's owners", "получить у судовладельцев", "получает у судовладельцев")
      : s.forwarder || forwarderIssued(st, s) ? v("get it from your forwarder", "gets it from its forwarder", "получить у экспедитора", "получает у экспедитора")
      : s.mode === "air" ? v("get it from the airline", "gets it from the airline", "получить у авиакомпании", "получает у авиакомпании")
      : s.mode === "land" ? v("get it from the road carrier", "gets it from the road carrier", "получить у автоперевозчика", "получает у автоперевозчика")
      : s.mode === "rail" ? v("get it from the railway carrier", "gets it from the railway carrier", "получить у железнодорожного перевозчика", "получает у железнодорожного перевозчика")
      : v("get it from the shipping line", "gets it from the shipping line", "получить у судоходной линии", "получает у судоходной линии"),
    // (one list with "and submit it" after it: "insures the goods, gets the certificate and submits it", never
    // "… and sends the certificate and submits it"; manual run 13, M147)
    INSCERT: v("insure the goods, get the certificate", "insures the goods, gets the certificate", "застраховать товары, получить сертификат", "страхует товары, получает сертификат"),
    // (what it gets, said last, so "and submit it" follows it: never "… and issues the certificate and submit it"; manual run 01, F5)
    COC: v("apply to an accredited certification body (Rosaccreditation's register), which tests samples and issues the certificate; get it", "applies to an accredited certification body (Rosaccreditation's register), which tests samples and issues the certificate; gets it", "подать заявку в аккредитованный орган по сертификации (реестр Росаккредитации), который проводит испытания образцов и выдает сертификат, получить его", "подает заявку в аккредитованный орган по сертификации (реестр Росаккредитации), который проводит испытания образцов и выдает сертификат, получает его"),
    PRE: v("submit the preliminary information to customs", "submits the preliminary information to customs", "направить предварительную информацию в таможенный орган", "направляет предварительную информацию в таможенный орган"),
    LC: v("have your bank issue it (the bank can upload it through its own link)", "has its bank issue it", "поручить своему банку открыть аккредитив (банк может загрузить его по своей ссылке)", "поручает своему банку открыть аккредитив"),
  };
  // an approval is the agency's to issue: the file takes the one issued, nothing about the application
  const agency = agencyOf(it) ?? b("the agency", "контролирующий орган");
  // an eBL file's bill: issued here by the line, never fetched and uploaded (the supplier names the line, where it holds
  // the item); its holder surrenders it for the delivery order
  const eblHere = eblBill(s, it.type);
  if (eblHere) GETS.BL = it.owner === s.line
    ? v("issue the eBL in Sila once the goods are on board", "issues the eBL in Sila once the goods are on board", "выдать электронный коносамент в Sila после погрузки товаров на борт", "выдает электронный коносамент в Sila после погрузки товаров на борт")
    : v("name the shipping line, which issues the eBL in Sila once the goods are on board", "names the shipping line, which issues the eBL in Sila once the goods are on board", "указать судоходную линию, которая выдаст электронный коносамент в Sila после погрузки на борт", "указывает судоходную линию, которая выдаст электронный коносамент в Sila после погрузки на борт");
  // (what follows getting it: submitting it, except an eBL, issued in Sila)
  const submit = eblHere ? { you: "", youRu: "", they: "", theyRu: "" } : { you: " and submit it", youRu: " и загрузить", they: " and submits it", theyRu: " и загружает" };
  const how = GETS[it.type] ?? (isApproval(it.type) ? v(`get it from ${agency.en}`, `gets it from ${agency.en}`, `получить (выдает ${agency.ru ?? agency.en})`, `получает (выдает ${agency.ru ?? agency.en})`) : v("get it", "provides it", "получить", "представляет"));
  // who uses it next, and for what
  const declares = brokerIsMe ? b("You declare with it in the customs system", "Вы используете его при декларировании в таможенной системе") : fragment(msg("sheetWords.sheetWords.1", { brokerName: { text: brokerName } }));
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
    CMR: b("Presented at the border post when the truck arrives", "Предъявляется в пункте пропуска при прибытии автомобиля"),
    PRE: b("The truck clears the border without waiting", "Автомобиль проходит пункт пропуска без ожидания"),
    LC: b("The bank examines the supplier's documents against it before paying", "Перед платежом банк проверяет документы поставщика на соответствие условиям аккредитива"),
    // (to the seller and the importer, the sale's payment; to the broker, the proof the goods were paid, which it
    // declares with: view.ts PAID_PROOF)
    SETTLE: org === s.exporter ? b("You trace the payment with it, and ship once the money is in", "По нему вы отслеживаете платеж и отгружаете товары после поступления денег")
      : brokerIsMe ? declares : fragment(msg("sheetWords.sheetWords.8", { sup: { text: sup } })),
    PROFORMA: s.payment === "lc" ? b("The bank issues the credit against it", "Банк открывает аккредитив на его основании")
      : s.payment === "advance" ? fragment(msg("sheetWords.sheetWords.29", { isImporter: { key: isImporter ? "yes" : "no" }, impName0: { text: impName0 } }))
      : b("The commercial invoice follows it when the goods ship", "При отгрузке товаров за ним последует коммерческий инвойс"),
  };
  const use = uses[it.type] ?? declares;

  // the broker's appointment is never uploaded: the importer signs it in Sila once per broker, and it covers every
  // shipment the importer gives that broker, who accepts each (the owner, 7 November)
  const appoint = it.type === "MANDATE" ? appointStage(st, s) : undefined;
  const named = s.broker ?? brokerAwaited(s);
  const bName = st.orgs[named ?? ""]?.short ?? b("the broker", "таможенный представитель");
  const impName = st.orgs[s.importer]?.short ?? b("the importer", "импортер");
  const mandate = named ? st.mandates.find((m) => m.importer === s.importer && m.broker === named && m.state !== "ended") : undefined;
  // signed: the copy on the file is dated as the appointment was; one asked and not answered yet, as it was signed
  const signedOn = doc?.date ?? (mandate?.state === "active" || mandate?.state === "requested" ? mandate.signed?.at ?? mandate.from : undefined);
  const appointSteps: { text: Bi; when?: Bi; state: SheetStepState }[] = [
    { text: isImporter ? b("You appoint the broker in Sila, once: it covers every shipment you give it", "Вы назначаете таможенного представителя в Sila один раз: назначение распространяется на все поставки, которые вы ему поручаете") : fragment(msg("sheetWords.sheetWords.10", { impName: { text: impName } })),
      when: signedOn ? day(signedOn) : undefined, state: signedOn ? "done" : appoint === "invited" ? "next" : "now" },
    // the broker accepts each shipment
    ...(appoint === "in" ? [] : [{ text: named ? fragment(msg("sheetWords.sheetWords.11", { bName: { text: bName } })) : b("The broker accepts this shipment", "Таможенный представитель принимает эту поставку"), state: appoint === "asked" ? "now" as const : "next" as const }]),
    { text: named ? (brokerIsMe ? b("You declare with it in the customs system", "Вы используете его при декларировании в таможенной системе") : fragment(msg("sheetWords.sheetWords.1", { brokerName: { text: bName } }))) : b("The broker declares with it in the customs system", "Таможенный представитель использует его при декларировании в таможенной системе"), state: isDeclared(s) ? "done" : "next" },
  ];
  const appointNow = appoint === "in" ? renderBi(msg("sheetWords.sheetWords.13", { signedOn: { text: day(signedOn) }, bName: { text: bName } }))
    : appoint === "asked" ? mandate?.state === "requested"
      ? b(`Signed ${day(signedOn).en}. Waiting for ${bName.en} to accept it${isImporter ? ". You're told when it answers" : ""}.`, `Подписано ${ruOf(day(signedOn))}. Назначение ждет ответа таможенного представителя: ${ruOf(bName)}${isImporter ? ". Вы получите уведомление, когда он ответит" : ""}.`)
      : b(`Waiting for ${bName.en} to accept this shipment${isImporter ? ". You're told when it answers" : ""}.`, `Поставка ждет принятия таможенным представителем: ${ruOf(bName)}${isImporter ? ". Вы получите уведомление, когда он ответит" : ""}.`)
    : appoint === "sign" ? isImporter ? renderBi(msg("sheetWords.sheetWords.14", { bName: { text: bName, owns: true } }))
      : renderBi(msg("sheetWords.sheetWords.15", { impName: { text: impName }, bName: { text: bName, owns: true } }))
    : appoint === "invited" ? renderBi(msg("sheetWords.sheetWords.26", { isImporter: { key: isImporter ? "yes" : "no" }, bName: { text: bName } }))
    : isImporter ? b("Your step: choose your broker. One you appointed takes it without a new signature; one new to you, you appoint in Sila as you choose it. There is nothing to upload.", "Ваш шаг: выберите таможенного представителя. Уже назначенный вами примет поставку без новой подписи, нового вы назначите в Sila при выборе. Загружать ничего не нужно.")
      : renderBi(msg("sheetWords.sheetWords.16", { impName: { text: impName } }));

  // a document asked beyond the checklist is neither checked against the file nor declared with: Sila can't tell what it
  // is for (the owner, 9 November). It reaches whoever asked for it, who shares it where it is needed
  const asker = isAsk(it) ? (it.asker === org ? undefined : st.orgs[it.asker ?? ""]?.short ?? b("")) : null;
  const askedUse: Bi = asker ? fragment(msg("sheetWords.sheetWords.17", { asker: { text: asker } }))
    : b("You receive it and share it where it is needed", "Вы получаете документ и направляете его туда, где он нужен");
  const steps: { text: Bi; when?: Bi; state: SheetStepState }[] = appoint ? appointSteps : [
    {
      text: it.fromPapers ? b("Attached from company papers", "Приложено из документов компании") : mine ? b(`You ${how.you.en}${submit.you}`, `Ваш шаг: ${how.you.ru ?? how.you.en}${submit.youRu}`) : b(`${ownerName.en} ${how.they.en}${submit.they}`, `${ruOf(ownerName)} ${how.they.ru ?? how.they.en}${submit.theyRu}`),
      when: doc ? day(doc.at) : later && after ? after : later && from ? fragment(msg("bank.collectionStepsWords.9", { owner: { text: day(from) } }))
        : dueOf(it) && isOverdue(it, now) ? fragment(msg("sheet.wasDue", { dueAt: { date: dueOf(it) } })) : dueOf(it) ? fragment(msg("sheetWords.sheetWords.19", { dueAt: { text: day(dueOf(it)) } })) : undefined,
      state: doc ? "done" : later ? "next" : "now",
    },
    {
      text: sentBack(it) ? b(`Returned to ${mine ? "you" : ownerName.en} for correction`, `Возвращено ${mine ? "вам" : `компании ${ruOf(ownerName)}`} на исправление`) : asker !== null ? askedUse : b("Checked against the rest of the file", "Сверка с остальными документами досье"),
      state: rowChecked(it) ? "done" : awaitsConfirm(it) ? "now" : sentBack(it) ? "problem" : "next",
    },
    ...(asker !== null ? [] : [{ text: use, state: (isDeclared(s) ? "done" : "next") as SheetStepState }]),
  ];

  // the deadline, once the file's dates give it one
  const by = dueOf(it) ? { en: ` by ${day(dueOf(it)).en}`, ru: ` до ${ruOf(day(dueOf(it)))}` } : { en: "", ru: "" };
  const youDo = { en: `${how.you.en}${submit.you.replace(" here", "")}`, ru: `${how.you.ru ?? how.you.en}${submit.youRu}` };
  // what happens now, for the person reading; closed, only when it came (or what's left to confirm)
  const nowText: Bi | undefined = appoint ? appointNow : !open
    ? (awaitsConfirm(it) ? b(`Sent${doc ? ` ${day(doc.at).en}` : ""}. A field to confirm by the sender.`, `Направлено${doc ? ` ${ruOf(day(doc.at))}` : ""}. Отправителю нужно подтвердить одно поле.`) : doc ? (doc.version > 1 ? renderBi(msg("sheetWords.sheetWords.27", { at: { text: day(doc.at) } })) : b(`Sent ${day(doc.at).en}.`, `Направлено ${ruOf(day(doc.at))}.`)) : undefined)
    : mine
      ? sentBack(it) ? reusedHere(s, it) ? b("Returned to you: it is on another file. Send the one issued for this shipment.", "Возвращено вам: этот документ уже есть в другом досье. Направьте документ, выданный для этой поставки.") : b("Returned to you. Send a corrected version.", "Возвращено вам. Направьте исправленную версию.")
        : later && after ? renderBi(msg("sheetWords.sheetWords.20", { after: { text: after }, youDo: { text: youDo }, by: { text: by } }))
        : later ? b(`Your step, from ${from ? day(from).en : day(dueOf(it)).en}: ${youDo.en}.`, `Ваш шаг с ${from ? day(from).ru : day(dueOf(it)).ru}: ${youDo.ru}.`)
          : dueOf(it) && isOverdue(it, now) ? renderBi(msg("sheet.yourStepDue", { act: { text: youDo }, dueAt: { date: dueOf(it) } }))
          : renderBi(msg("sheetWords.sheetWords.21", { youDo: { text: youDo }, by: { text: by } }))
      : sentBack(it) ? renderBi(msg("sheetWords.sheetWords.22", { ownerName: { text: ownerName } }))
        : later ? b(`${ownerName.en} submits it ${after?.en ?? (from ? `from ${day(from).en}` : by.en.trim() || "once the dates are known")}. There is nothing for you to do until then.`, `${ruOf(ownerName)} загрузит документ ${after?.ru ?? after?.en ?? (from ? `с ${ruOf(day(from))}` : (by.ru ?? "").trim() || "когда станут известны даты")}. До этого от вас ничего не требуется.`)
          : isOverdue(it, now) ? renderBi(msg("sheetWords.sheetWords.23", { ownerName: { text: ownerName }, dueAt: { text: day(dueOf(it)) } }))
            : renderBi(msg("sheetWords.sheetWords.28", { ownerName: { text: ownerName }, dueAt: { text: day(dueOf(it)) }, dueAt2: { key: dueOf(it) ? "yes" : "no" } }));
  // the appointment's line to the importer: signed once it is, waiting on the broker's acceptance as much as after it
  // (a first-time run read "Yours to sign" over "Signed 7 Nov 2026. Waiting for … to accept it", 7 November)
  const appointLine = appoint ? (open && appoint === "choose" ? b("Yours: choose the broker", "Выберите таможенного представителя") : open && appoint !== "asked" ? b("Yours to sign", "На подпись") : b("Signed by you", "Подписано вами")) : undefined;
  return {
    appoint, appointLine, later, steps, now: nowText,
    remind: renderBi(msg("sheetWords.sheetWords.24", { ownerName: { text: ownerName } })),
    // the delivery order still to come, to the importer or its broker: they ask the agent at arrival for it, or another
    // in place of the one asked (the line abroad, by default, until its agent at the port is named: the broker had no
    // way to name it, 9 November)
    askAgent: it.type === "DO" && open && !docIn(it) && canAskForOrder(s, a)
      ? it.owner === s.agent ? b("Ask another agent for it", "Запросить у другого агента") : renderBi(msg("sheetWords.sheetWords.25", { agentName: { text: agentName } }))
      : undefined,
  };
}
