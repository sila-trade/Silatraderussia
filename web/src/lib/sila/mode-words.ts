import type { Bi } from "../i18n";
import type { Mode } from "./types";

import { ruOf } from "../i18n";
const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * What a file's journey is called by how the goods travel: one vocabulary, so no screen or rule names a port on an air
 * file or a flight on a sea one (the review of 10 November found "the agent at the arrival port" on an air waybill's form,
 * and "the port of loading" on the new-shipment page whatever the mode). Every text that names where the goods leave
 * or arrive, the journey, its date or the carrier's agent takes it from here; the screens' guard (check-wording.mjs) and
 * the walks' check of every screen (journeys.test.ts) hold the rest to it.
 */
export type ModeTerms = {
  /** the journey as a heading: "The sailing" */
  journey: Bi;
  /** the day it leaves: "the sailing date" */
  departureDate: Bi;
  /** where the goods are loaded: "the port of loading" */
  loadedAt: Bi;
  /** where they arrive: "the arrival port" */
  arrivalAt: Bi;
  /** the carrier's agent where they arrive, who issues the delivery order, as a label: "Shipping agent" */
  agent: Bi;
  /** the same in a sentence, before it is named: "the shipping agent" */
  theAgent: Bi;
  /** the agent's field on a form */
  agentField: Bi;
};

const TERMS: Record<Mode, ModeTerms> = {
  sea: { journey: b("The sailing", "الإبحار", "Рейс судна"), departureDate: b("the sailing date", "تاريخ الإبحار", "дата отхода"), loadedAt: b("the port of loading", "ميناء الشحن", "порт погрузки"), arrivalAt: b("the arrival port", "ميناء الوصول", "порт прибытия"),
    agent: b("Shipping agent", "الوكيل الملاحي", "Морской агент"), theAgent: b("the shipping agent", "الوكيل الملاحي", "морской агент"), agentField: b("The shipping agent at the arrival port (issues the delivery order)", "الوكيل الملاحي في ميناء الوصول (يصدر إذن التسليم)", "Морской агент в порту прибытия (выдает деливери-ордер)") },
  air: { journey: b("The flight", "الرحلة الجوية", "Рейс"), departureDate: b("the flight date", "تاريخ الرحلة", "дата рейса"), loadedAt: b("the airport of departure", "مطار المغادرة", "аэропорт отправления"), arrivalAt: b("the arrival airport", "مطار الوصول", "аэропорт прибытия"),
    agent: b("Airline's cargo agent", "وكيل الشحن لشركة الطيران", "Грузовой агент авиакомпании"), theAgent: b("the airline's cargo agent", "وكيل الشحن لشركة الطيران", "грузовой агент авиакомпании"), agentField: b("The airline's cargo agent at the arrival airport (issues the delivery order)", "وكيل الشحن لشركة الطيران في مطار الوصول (يصدر إذن التسليم)", "Грузовой агент авиакомпании в аэропорту прибытия (выдает деливери-ордер)") },
  land: { journey: b("The journey", "الرحلة البرية", "Маршрут"), departureDate: b("the departure date", "تاريخ المغادرة", "дата отправления"), loadedAt: b("the place of loading", "مكان التحميل", "место погрузки"), arrivalAt: b("the border post", "منفذ الوصول", "пункт пропуска"),
    agent: b("Carrier's agent", "وكيل الناقل", "Агент перевозчика"), theAgent: b("the carrier's agent", "وكيل الناقل", "агент перевозчика"), agentField: b("The carrier's agent at the border post (issues the delivery order)", "وكيل الناقل في منفذ الوصول (يصدر إذن التسليم)", "Агент перевозчика в пункте пропуска (выдает деливери-ордер)") },
};

/** A mode's words; before the mode is chosen, words that hold for any ("where the goods leave from"). */
export const modeTerms = (m?: Mode): ModeTerms => (m ? TERMS[m] : {
  journey: b("The journey", "الرحلة", "Маршрут"), departureDate: b("the departure date", "تاريخ المغادرة", "дата отправления"), loadedAt: b("where the goods leave from", "مكان شحن البضاعة", "откуда отправляются товары"), arrivalAt: b("where the goods arrive", "مكان وصول البضاعة", "куда прибывают товары"),
  agent: b("Carrier's agent", "وكيل الناقل", "Агент перевозчика"), theAgent: b("the carrier's agent", "وكيل الناقل", "агент перевозчика"), agentField: b("The carrier's agent where the goods arrive (issues the delivery order)", "وكيل الناقل في مكان الوصول (يصدر إذن التسليم)", "Агент перевозчика в месте прибытия товаров (выдает деливери-ордер)"),
});

/** The words that belong to one mode only: a screen of a file travelling another way never says them (the walks hold every
 * party's screens to it). Proper names ("the Big Port of Saint Petersburg", "Sheremetyevo") are capitalised and don't match. */
export const OTHER_MODES_WORDS: Record<Mode, RegExp> = {
  sea: /\b(flight|airline|air waybill|airport of departure|arrival airport|border post|consignment note)\b/,
  air: /\b(arrival port|port of (?:loading|discharge)|the port\b|at the port\b|vessel|sailing|shipping line|bill of lading|container|border post|truck)\b/,
  land: /\b(arrival port|port of (?:loading|discharge)|the port\b|at the port\b|vessel|sailing|shipping line|flight|airline|air waybill|airport)\b/,
};

/** The form's field for the agent who issues the delivery order: the carrier's, or under a forwarder's house bill the
 * forwarder's own agent there (run J) */
export const agentFieldFor = (m: Mode | undefined, house: boolean): Bi => house && (m === "sea" || m === "air")
  ? (m === "air" ? b("The forwarder's agent at the arrival airport (issues the delivery order)", "وكيل الشحن في مطار الوصول (يصدر إذن التسليم)", "Агент экспедитора в аэропорту прибытия (выдает деливери-ордер)")
    : b("The forwarder's agent at the arrival port (issues the delivery order)", "وكيل الشحن في ميناء الوصول (يصدر إذن التسليم)", "Агент экспедитора в порту прибытия (выдает деливери-ордер)"))
  : modeTerms(m).agentField;

/** The delivery order form's "Issued by" field, in the file's mode's words: who issues one there, the forwarder's agent
 * under its house bill among them (run I: a sea file's form named the airline's handling agent) */
export const orderIssuerField = (m?: Mode): Bi => m === "air"
  ? b("Issued by (the airline's handling agent or the cargo terminal, or the forwarder's agent under its house air waybill)", "الجهة المصدرة (وكيل المناولة لشركة الطيران أو محطة الشحن، أو وكيل الشحن بموجب وثيقة الشحن الجوي الفرعية)", "Кем выдан (агент по обработке авиакомпании или грузовой терминал либо агент экспедитора по его домашней авианакладной)")
  : m === "sea" ? b("Issued by (the shipping agent, or the forwarder's agent under its house bill)", "الجهة المصدرة (الوكيل الملاحي، أو وكيل الشحن بموجب سند الشحن الفرعي)", "Кем выдан (морской агент либо агент экспедитора по его домашнему коносаменту)")
  : b("Issued by (the carrier's agent, or the forwarder's agent under its house bill)", "الجهة المصدرة (وكيل الناقل، أو وكيل الشحن بموجب سند الشحن الفرعي)", "Кем выдан (агент перевозчика либо агент экспедитора по его домашнему коносаменту)");

/** The form's ask for the day the goods leave: "Give the flight date." */
export const departureDateAsk = (m?: Mode): Bi => { const t = modeTerms(m).departureDate; return b(`Give ${t.en}.`, `أدخلوا ${t.ar}.`, `Укажите: ${ruOf(t)}.`); };
/** The form's ask for the carrier's agent where the goods arrive: "Name the agent at the arrival airport, with an e-mail." */
export const agentAsk = (m?: Mode): Bi => { const t = modeTerms(m).arrivalAt; return b(`Name the agent at ${t.en}, with an e-mail.`, `سمّوا الوكيل في ${t.ar} مع بريده الإلكتروني.`, `Укажите агента: ${ruOf(t)}, с электронной почтой.`); };
/** The new-shipment page's line on what comes later, by the mode chosen (or before one is). */
export const knownLaterWords = (m?: Mode): Bi => {
  const t = modeTerms(m).loadedAt;
  return b(`Only what you know today. Dates, ${t.en}, the invoice number, weights and packages come later, from the booking and the supplier's own documents.`,
    `بما تعرفونه اليوم فقط. المواعيد و${t.ar} ورقم الفاتورة والأوزان والطرود تأتي لاحقاً من الحجز ومن مستندات المورد نفسها.`, `Только то, что известно сегодня. Даты, ${ruOf(t)}, номер инвойса, вес и места появятся позже из бронирования и собственных документов поставщика.`);
};

/** How the goods travel, the supplier's to change before they ship (party-cards.ts carriageCard): by sea in containers
 * or in bulk on a chartered vessel, by road under the truck's consignment note or under one multimodal bill from
 * origin. Each: how they go now, the change offered, and what the change means. */
export const carriageWords = (sea: boolean, bulk: boolean, multimodal: boolean): { now: Bi; ask: Bi; then?: Bi } => sea
  ? bulk ? { now: b("In bulk on a chartered vessel, under a charter party bill of lading.", "سائبة على سفينة مستأجرة، بسند شحن صادر بموجب مشارطة إيجار.", "Навалом на зафрахтованном судне, по чартерному коносаменту."), ask: b("In containers after all?", "في حاويات بدلاً من ذلك؟", "Все-таки в контейнерах?") }
    : { now: b("In containers.", "في حاويات.", "В контейнерах."), ask: b("In bulk, on a chartered vessel?", "سائبة، على سفينة مستأجرة؟", "Навалом на зафрахтованном судне?"), then: b("The transport document becomes a charter party bill of lading, with a weight certificate in place of the packing list.", "يصبح مستند النقل سند شحن بموجب مشارطة إيجار، مع شهادة وزن بدلاً من قائمة التعبئة.", "Транспортным документом становится чартерный коносамент, а вместо упаковочного листа — сертификат веса.") }
  : multimodal ? { now: b("Under one multimodal bill of lading from origin.", "بموجب سند شحن واحد متعدد الوسائط من بلد الشحن.", "По одному мультимодальному коносаменту от пункта отправления."), ask: b("The truck's consignment note instead?", "إشعار شحن الشاحنة بدلاً منها؟", "Вместо этого накладная CMR?") }
    : { now: b("By road, under the truck's consignment note.", "براً، بموجب إشعار شحن الشاحنة.", "Автомобильным транспортом по накладной CMR."), ask: b("One multimodal bill of lading from origin?", "سند شحن واحد متعدد الوسائط من بلد الشحن؟", "Один мультимодальный коносамент от пункта отправления?"), then: b("By sea to a port abroad and on by truck, on one bill in place of the road consignment note.", "بحراً إلى ميناء خليجي ثم بالشاحنة، بسند شحن واحد بدلاً من إشعار الشحن البري.", "Морем до порта и далее автомобилем, по одному коносаменту вместо накладной CMR.") };

/** An eBL's vessel and voyage, as its card lays them out (an eBL is a sea document: party-words.ts PARTY_UI.ebl). */
/** What the importer's forwarder does when it arranges the clearance: by sea or air it collects the delivery order from
 * the carrier's agent too; by road there is none (manual run 27: a road file offered the forwarder "It collects the
 * delivery order"). */
export const forwarderArrangesWords = (m?: Mode): Bi => m === "land"
  ? b("It has the goods cleared and delivered: it names the broker", "يتولى تخليص البضاعة وتوصيلها: يسمّي المخلّص", "Она организует таможенное оформление и доставку товаров: назначает таможенного представителя")
  : b("It collects the delivery order and has the goods cleared and delivered: it names the broker", "يستلم إذن التسليم ويتولى تخليص البضاعة وتوصيلها: يسمّي المخلّص", "Она получает деливери-ордер и организует таможенное оформление и доставку товаров: назначает таможенного представителя");

/** The road consignment note's arrival field: the border post the truck enters Russia at. A CMR's "place of delivery"
 * (box 3) is the consignee's premises (manual run 27 read Kolpino there and found it nowhere in the list). */
export const BORDER_OF_ENTRY = b("Border post of entry", "منفذ الوصول", "Пункт пропуска при ввозе");

export const VESSEL_VOYAGE = b("Vessel and voyage", "السفينة والرحلة", "Судно и рейс");

/** What carries the goods, as a paper document's field: the vessel, the flight or the truck's plate. */
export const craftField = (m?: Mode): Bi => m === "air" ? b("Flight", "الرحلة الجوية", "Рейс") : m === "land" ? b("Truck plate", "لوحة الشاحنة", "Госномер грузовика") : b("Vessel", "السفينة", "Судно");

/** A bill of lading's own fields (sea only): the vessel, its voyage and the two ports. */
export const SEA_BILL_FIELDS = {
  vessel: b("Vessel", "السفينة", "Судно"), voyage: b("Voyage", "الرحلة", "Рейс"), vesselAndVoyage: VESSEL_VOYAGE,
  portOfLoading: b("Port of loading", "ميناء الشحن", "Порт погрузки"), portOfDischarge: b("Port of discharge", "ميناء التفريغ", "Порт выгрузки"),
} as const;

/** Sea cargo carried loose in a chartered ship's hold, as an option beside containers. */
export const BULK_CARGO = b("In bulk, on a chartered vessel", "سائبة، على سفينة مستأجرة", "Навалом на зафрахтованном судне");
/** who issues a charter party bill for bulk, on its help sheet: the vessel's owners, or their agent for the master (UCP 600
 * Art. 22; link-words.ts issuerWords; manual run M10, F105) */
export const CHARTER_BILL_ISSUER = b("The vessel's owners issue it, or their agent for the master.", "يصدره ملاك السفينة، أو وكيلهم عن الربّان.", "Его выдают судовладельцы или их агент за капитана.");

/** The day the goods left, as a form's field, by mode. */
export const departedField = (m?: Mode): Bi => m === "sea" ? b("Sailed on", "أبحرت في", "Дата отхода") : m === "air" ? b("Flight date", "تاريخ الرحلة", "Дата рейса") : b("Left on", "غادرت في", "Отправлено");

/** The kinds of place a place list names beside each place. */
export const PLACE_KINDS = { seaport: b("seaport", "ميناء بحري", "морской порт"), airport: b("airport", "مطار", "аэропорт"), roadTerminal: b("road terminal", "محطة برية", "автомобильный терминал") } as const;

/** The carrier's bill of lading screen (sea only): what it asks before issuing, and the agent it names. */
export const SEA_BILL_SCREEN = {
  firstNeeds: b("Number, booking, vessel, voyage, port of loading, on-board date, packages, containers and seals first.", "الرقم والحجز والسفينة والرحلة وميناء الشحن وتاريخ الشحن والطرود والحاويات والأختام أولاً.", "Сначала номер, бронирование, судно, рейс, порт погрузки, дата погрузки на борт, места, контейнеры и пломбы."),
  preFilled: b("Pre-filled from the shipment file. Add the vessel, containers and seals, send it to the shipper to check, then issue it.", "مُعبأة مسبقاً من ملف الشحنة. أضيفوا السفينة والحاويات والأختام، وأرسلوها إلى الشاحن للمراجعة، ثم أصدروها.", "Заполнено по досье поставки. Добавьте судно, контейнеры и пломбы, направьте грузоотправителю на проверку, затем выдайте."),
  dischargeAgent: b("Your agent at the port of discharge (issues the delivery order)", "وكيلكم في ميناء التفريغ (يصدر إذن التسليم)", "Ваш агент в порту выгрузки (выдает деливери-ордер)"),
} as const;
