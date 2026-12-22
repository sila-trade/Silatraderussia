import type { Bi } from "../i18n";
import type { Mode } from "./types";

import { ruOf } from "../i18n";
const b = (en: string, ru?: string): Bi => ({ en, ru });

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
  /** what the seller needs of the booking to hand the goods over, in a sentence: "the vessel" (Incoterms 2020 B4, B10) */
  booked: Bi;
  /** where the dates stand before the carriage is arranged: booked by sea, air and road; by rail, arranged on a carriage
   *  request (Устав ж.д. транспорта ст. 11; audit Obs-7c) */
  notArranged: Bi;
  /** where the dates come from, before they are in */
  datesOnceArranged: Bi;
  /** the arrival date's place, before it is in */
  dateOnceArranged: Bi;
};
const BOOKED = { notArranged: b("Not booked yet", "Еще не забронировано"), datesOnceArranged: b("With the booking", "Даты появятся после бронирования"), dateOnceArranged: b("Date once booked", "Дата — после бронирования") };

const TERMS: Record<Mode, ModeTerms> = {
  sea: { ...BOOKED, booked: b("the vessel", "судно"), journey: b("The sailing", "Рейс судна"), departureDate: b("the sailing date", "дата отхода"), loadedAt: b("the port of loading", "порт погрузки"), arrivalAt: b("the arrival port", "порт прибытия"),
    agent: b("Shipping agent", "Морской агент"), theAgent: b("the shipping agent", "морской агент"), agentField: b("The shipping agent at the arrival port (issues the delivery order)", "Морской агент в порту прибытия (выдает деливери-ордер)") },
  air: { ...BOOKED, booked: b("the flight", "рейс"), journey: b("The flight", "Рейс"), departureDate: b("the flight date", "дата рейса"), loadedAt: b("the airport of departure", "аэропорт отправления"), arrivalAt: b("the arrival airport", "аэропорт прибытия"),
    agent: b("Airline's cargo agent", "Грузовой агент авиакомпании"), theAgent: b("the airline's cargo agent", "грузовой агент авиакомпании"), agentField: b("The airline's cargo agent at the arrival airport (issues the delivery order)", "Грузовой агент авиакомпании в аэропорту прибытия (выдает деливери-ордер)") },
  land: { ...BOOKED, booked: b("the truck and pick-up date", "транспортное средство и дата погрузки"), journey: b("The journey", "Маршрут"), departureDate: b("the departure date", "дата отправления"), loadedAt: b("the place of loading", "место погрузки"), arrivalAt: b("the border post", "пункт пропуска"),
    agent: b("Carrier's agent", "Агент перевозчика"), theAgent: b("the carrier's agent", "агент перевозчика"), agentField: b("The carrier's agent at the border post (issues the delivery order)", "Агент перевозчика в пункте пропуска (выдает деливери-ордер)") },
  // (by rail the station of destination hands the goods out on the waybill, СМГС ст. 26: no delivery order)
  rail: { notArranged: b("Carriage not arranged yet", "Перевозка еще не согласована"), datesOnceArranged: b("Once the carriage is arranged", "Даты появятся после согласования перевозки"), dateOnceArranged: b("Date once the carriage is arranged", "Дата — после согласования перевозки"), booked: b("the train and dispatch date", "поезд и дата отправления"), journey: b("The train", "Поезд"), departureDate: b("the departure date", "дата отправления"), loadedAt: b("the station of departure", "станция отправления"), arrivalAt: b("the station of destination", "станция назначения"),
    agent: b("Carrier's agent", "Агент перевозчика"), theAgent: b("the carrier's agent", "агент перевозчика"), agentField: b("The railway carrier's agent at the station of destination", "Агент железнодорожного перевозчика на станции назначения") },
};

/** A mode's words; before the mode is chosen, words that hold for any ("where the goods leave from"). */
export const modeTerms = (m?: Mode): ModeTerms => (m ? TERMS[m] : {
  ...BOOKED, booked: b("the booking", "данные бронирования"),
  journey: b("The journey", "Маршрут"), departureDate: b("the departure date", "дата отправления"), loadedAt: b("where the goods leave from", "откуда отправляются товары"), arrivalAt: b("where the goods arrive", "куда прибывают товары"),
  agent: b("Carrier's agent", "Агент перевозчика"), theAgent: b("the carrier's agent", "агент перевозчика"), agentField: b("The carrier's agent where the goods arrive (issues the delivery order)", "Агент перевозчика в месте прибытия товаров (выдает деливери-ордер)"),
});

/** The words that belong to one mode only: a screen of a file travelling another way never says them (the walks hold every
 * party's screens to it). Proper names ("the Big Port of Saint Petersburg", "Sheremetyevo") are capitalised and don't match. */
export const OTHER_MODES_WORDS: Record<Mode, RegExp> = {
  sea: /\b(flight|airline|air waybill|airport of departure|arrival airport|border post|consignment note|wagon|railway|train|station of (?:departure|destination))\b/,
  air: /\b(arrival port|port of (?:loading|discharge)|the port\b|at the port\b|vessel|sailing|shipping line|bill of lading|container|border post|truck|wagon|railway|train|station of (?:departure|destination))\b/,
  land: /\b(arrival port|port of (?:loading|discharge)|the port\b|at the port\b|vessel|sailing|shipping line|flight|airline|air waybill|airport|wagon|railway|train|station of (?:departure|destination))\b/,
  rail: /\b(arrival port|port of (?:loading|discharge)|the port\b|at the port\b|vessel|sailing|shipping line|bill of lading|flight|airline|air waybill|airport|truck|border post)\b/,
};

/** The form's field for the agent who issues the delivery order: the carrier's, or under a forwarder's house bill the
 * forwarder's own agent there (run J) */
export const agentFieldFor = (m: Mode | undefined, house: boolean): Bi => house && (m === "sea" || m === "air")
  ? (m === "air" ? b("The forwarder's agent at the arrival airport (issues the delivery order)", "Агент экспедитора в аэропорту прибытия (выдает деливери-ордер)")
    : b("The forwarder's agent at the arrival port (issues the delivery order)", "Агент экспедитора в порту прибытия (выдает деливери-ордер)"))
  : modeTerms(m).agentField;

/** The delivery order form's "Issued by" field, in the file's mode's words: who issues one there, the forwarder's agent
 * under its house bill among them (run I: a sea file's form named the airline's handling agent) */
export const orderIssuerField = (m?: Mode): Bi => m === "air"
  ? b("Issued by (the airline's handling agent or the cargo terminal, or the forwarder's agent under its house air waybill)", "Кем выдан (хендлинговый агент авиакомпании или грузовой терминал либо агент экспедитора по его домашней авианакладной, HAWB)")
  : m === "sea" ? b("Issued by (the shipping agent, or the forwarder's agent under its house bill)", "Кем выдан (морской агент либо агент экспедитора по его домашнему коносаменту, House B/L)")
  : b("Issued by (the carrier's agent, or the forwarder's agent under its house bill)", "Кем выдан (агент перевозчика либо агент экспедитора по его домашнему коносаменту, House B/L)");

/** The form's ask for the day the goods leave: "Give the flight date." */
export const departureDateAsk = (m?: Mode): Bi => { const t = modeTerms(m).departureDate; return b(`Give ${t.en}.`, `Укажите: ${ruOf(t)}.`); };
/** The form's ask for the carrier's agent where the goods arrive: "Name the agent at the arrival airport, with an e-mail." */
export const agentAsk = (m?: Mode): Bi => { const t = modeTerms(m).arrivalAt; return b(`Name the agent at ${t.en}, with an e-mail.`, `Укажите агента (${ruOf(t)}) и его адрес электронной почты.`); };
/** The new-shipment page's line on what comes later, by the mode chosen (or before one is). */
export const knownLaterWords = (m?: Mode): Bi => {
  const t = modeTerms(m).loadedAt;
  return b(`Only what you know today. Dates, ${t.en}, the invoice number, weights and packages come later, from the booking and the supplier's own documents.`, `Укажите только то, что известно сейчас. Даты, ${ruOf(t)}, номер инвойса, вес и количество мест появятся позже — из бронирования и документов поставщика.`);
};

/** How the goods travel, the supplier's to change before they ship (party-cards.ts carriageCard): by sea in containers
 * or in bulk on a chartered vessel, by road under the truck's consignment note or under one multimodal bill from
 * origin. Each: how they go now, the change offered, and what the change means. */
export const carriageWords = (sea: boolean, bulk: boolean, multimodal: boolean): { now: Bi; ask: Bi; then?: Bi } => sea
  ? bulk ? { now: b("In bulk on a chartered vessel, under a charter party bill of lading.", "Навалом на зафрахтованном судне, по чартерному коносаменту."), ask: b("In containers after all?", "Все же в контейнерах?") }
    : { now: b("In containers.", "В контейнерах."), ask: b("In bulk, on a chartered vessel?", "Навалом на зафрахтованном судне?"), then: b("The transport document becomes a charter party bill of lading, with a weight certificate in place of the packing list.", "Транспортным документом становится чартерный коносамент, а вместо упаковочного листа — сертификат веса.") }
  : multimodal ? { now: b("Under one multimodal bill of lading from origin.", "По одному мультимодальному коносаменту от пункта отправления."), ask: b("The truck's consignment note instead?", "Или по накладной CMR?") }
    : { now: b("By road, under the truck's consignment note.", "Автомобильным транспортом по накладной CMR."), ask: b("One multimodal bill of lading from origin?", "Или по одному мультимодальному коносаменту от пункта отправления?"), then: b("By sea to a port abroad and on by truck, on one bill in place of the road consignment note.", "Морем до зарубежного порта и далее автомобилем — по одному коносаменту вместо накладной CMR.") };

/** How the goods travel by rail to a station inland, both legs: by sea to an EAEU port, then by rail in customs transit, under
 * one multimodal bill from origin, or under a sea bill of lading and the railway's note (party-cards.ts carriageCard; QA WL-08). */
export const railCarriageWords = (multimodal: boolean, seaBill: boolean): { now: Bi; ask: Bi; then?: Bi } => multimodal
  ? { now: b("Under one multimodal bill of lading from origin: by sea to an EAEU port, then by rail in customs transit.", "По одному мультимодальному коносаменту от места отправления: морем до порта ЕАЭС, далее железной дорогой под таможенным транзитом."), ask: b("The railway's note instead?", "Или по накладной СМГС?") }
  : { now: seaBill ? b("By sea to an EAEU port under the sea bill of lading, then by rail in customs transit under the SMGS consignment note.", "Морем до порта ЕАЭС по коносаменту, далее железной дорогой под таможенным транзитом по накладной СМГС.") : b("By rail, under the SMGS consignment note.", "Железной дорогой по накладной СМГС."),
    ask: b("One multimodal bill of lading from origin?", "Или по одному мультимодальному коносаменту от места отправления?") };

/** An eBL's vessel and voyage, as its card lays them out (an eBL is a sea document: party-words.ts PARTY_UI.ebl). */
/** What the importer's forwarder does when it arranges the clearance: by sea it collects the delivery order from the
 * line's agent too; by air the terminal releases the goods, and by road or rail there is none (catalog.ts M-DO; manual
 * run 27: a road file offered the forwarder "It collects the delivery order"; readiness audit RA-149: an air file). */
export const forwarderArrangesWords = (m?: Mode): Bi => m && m !== "sea"
  ? b("It has the goods cleared and delivered: it names the broker", "Экспедитор организует таможенное оформление и доставку товаров и выбирает таможенного представителя")
  : b("It collects the delivery order and has the goods cleared and delivered: it names the broker", "Экспедитор получает деливери-ордер, организует таможенное оформление и доставку товаров и выбирает таможенного представителя");

/** The road consignment note's arrival field: the border post the truck enters Russia at. A CMR's "place of delivery"
 * (box 3) is the consignee's premises (manual run 27 read Kolpino there and found it nowhere in the list). */
export const BORDER_OF_ENTRY = b("Border post of entry", "Пункт пропуска при ввозе");
/** A truck in customs transit to a post inland: the CMR names where it delivers, the customs office of destination (ТК ЕАЭС ст. 142, 144). */
export const DESTINATION_OFFICE = b("Customs office of destination", "Таможенный орган назначения");

export const VESSEL_VOYAGE = b("Vessel and voyage", "Судно и рейс");

/** What carries the goods, as a paper document's field: the vessel, the flight or the truck's plate. */
export const craftField = (m?: Mode): Bi => m === "air" ? b("Flight number", "Номер рейса") : m === "land" ? b("Truck plate", "Госномер автомобиля") : m === "rail" ? b("Wagon or container number", "Номер вагона или контейнера") : b("Vessel", "Судно");

/** A bill of lading's own fields (sea only): the vessel, its voyage and the two ports. */
export const SEA_BILL_FIELDS = {
  vessel: b("Vessel", "Судно"), voyage: b("Voyage", "Рейс"), vesselAndVoyage: VESSEL_VOYAGE,
  portOfLoading: b("Port of loading", "Порт погрузки"), portOfDischarge: b("Port of discharge", "Порт выгрузки"),
  // (the goods moved onto another vessel on the way, as the bill states it, and the vessel they arrive on, as the line's
  // agent names it: QA CF-08)
  portOfTransshipment: b("Port of transshipment, if the bill states one", "Порт перегрузки, если указан в коносаменте"),
  // (the packages of the booking the vessel left behind: QA CF-08)
  shutOut: b("Packages shut out, not loaded on the vessel", "Недогруженные на судно места"),
  shutOutBill: b("Number of the bill the rest goes on", "Номер коносамента на остаток"),
  arrivalVessel: b("Vessel the goods arrived on, if not the bill's", "Судно, на котором прибыли товары, если не указанное в коносаменте"),
  arrivalVoyage: b("Its voyage", "Его рейс"),
} as const;

/** Sea cargo carried loose in a chartered ship's hold, as an option beside containers. */
export const BULK_CARGO = b("In bulk, on a chartered vessel", "Навалом на зафрахтованном судне");
/** who issues a charter party bill for bulk, on its help sheet: the vessel's owners, or their agent for the master (UCP 600
 * Art. 22; link-words.ts issuerWords; manual run M10, F105) */
export const CHARTER_BILL_ISSUER = b("The vessel's owners issue it, or their agent for the master.", "Выдается судовладельцем или его агентом от имени капитана.");

/** The day the goods left, as a form's field, by mode. */
export const departedField = (m?: Mode): Bi => m === "sea" ? b("Sailed on", "Дата отхода") : m === "air" ? b("Flight date", "Дата рейса") : b("Left on", "Дата отправления");

/** The kinds of place a place list names beside each place. */
export const PLACE_KINDS = { seaport: b("seaport", "морской порт"), airport: b("airport", "аэропорт"), roadTerminal: b("road terminal", "автомобильный терминал") } as const;

/** The carrier's bill of lading screen (sea only): what it asks before issuing, and the agent it names. */
export const SEA_BILL_SCREEN = {
  firstNeeds: b("Number, booking, vessel, voyage, port of loading, on-board date, packages, containers and seals first.", "Прежде всего: номер, номер бронирования, судно, рейс, порт погрузки, дата погрузки на борт, места, контейнеры и пломбы."),
  preFilled: b("Pre-filled from the shipment file. Add the vessel, containers and seals, send it to the shipper to check, then issue it.", "Заполнено по данным досье. Укажите судно, контейнеры и пломбы, направьте проект грузоотправителю на проверку, затем выдайте коносамент."),
  dischargeAgent: b("Your agent at the port of discharge (issues the delivery order)", "Ваш агент в порту выгрузки (выдает деливери-ордер)"),
} as const;

/** The sea bill of lading of the first leg beside the railway's note on to a station inland (catalog.ts M-BL-RAIL, QA WL-08). */
export const SEA_LEG_BILL = {
  label: b("Sea bill of lading (sea leg)", "Морской коносамент (морское плечо)"),
  note: b("The line's bill of lading for the sea leg to the EAEU port, beside the SMGS consignment note the goods travel on from the port, in customs transit, to the station of destination", "Коносамент линии на морское плечо до порта ЕАЭС рядом с накладной СМГС, по которой товары идут от порта под таможенным транзитом до станции назначения"),
  optional: b("If the goods come to the EAEU port by sea first, on a bill of lading of their own and not one multimodal bill from origin: the sea bill, with the vessel the goods entered the Union on", "Если товары сначала прибывают морем в порт ЕАЭС по отдельному коносаменту, а не по одному мультимодальному коносаменту от места отправления: морской коносамент с судном, на котором товары ввезены в Союз"),
};

/** Who lets the goods out once customs released them, by how they came: the port on the delivery order (by sea only, the
 * agent's), the airport's or the station's temporary storage, the truck out of the customs control zone (live run of 14
 * December: a road file read the port's delivery order). */
const GATE: Record<Mode, Bi> = {
  sea: b("The port lets the goods out on customs' release and the delivery order", "Порт выдает товары после их выпуска таможней, по деливери-ордеру"),
  air: b("The airport's temporary storage warehouse hands the goods out on customs' release", "Склад временного хранения аэропорта выдает товары после их выпуска таможней"),
  land: b("The truck leaves the customs control zone on customs' release", "Транспортное средство покидает зону таможенного контроля после выпуска товаров таможней"),
  rail: b("The station's temporary storage warehouse hands the goods out on customs' release", "Склад временного хранения станции выдает товары после их выпуска таможней"),
};
export const gateWords = (m: Mode): Bi => GATE[m];
