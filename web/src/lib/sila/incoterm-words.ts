import { msg, renderBi, fragment } from "./msg";
import type { Bi } from "../i18n";
import { landIn } from "./engine";
import { HOME } from "./home";
import { INCOTERMS, INCOTERM_RULES } from "./incoterms";
import type { Mode } from "./types";

import { ruOf } from "../i18n";
// What the new-shipment form says of each Incoterms 2020 rule (components/sila/new-shipment.tsx): who does what under
// it, for the way the goods travel, as a function of the mode and the home country.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * Every Incoterms 2020 rule, whatever the way the goods travel, each in a line, by who books and pays the main
 * transport: the importer under E and F terms, the supplier under C and D terms. A sea rule chosen for air or road
 * says so, and names the rule ICC gives for that transport; the contract still decides.
 */
const CARRIAGE_NOUN: Record<Mode, Bi> = { sea: b("sea freight", "морскую перевозку"), air: b("air freight", "авиаперевозку"), land: b("trucking", "автоперевозку"), rail: b("rail freight", "железнодорожную перевозку") };
const BY: Record<Mode, Bi> = { sea: b("sea", "морской перевозки"), air: b("air transport", "воздушной перевозки"), land: b("road transport", "автомобильной перевозки"), rail: b("rail transport", "железнодорожной перевозки") };
/** a sea rule on a file by air or road: said to be one, with the rule for any transport in its place */
const seaRule = (m: Mode, h: Bi, instead: string): Bi => m === "sea" ? h
  : b(`${h.en}. A sea rule: ${instead} fits ${BY[m].en}`, `${ruOf(h)}. Это правило только для морского транспорта: для ${ruOf(BY[m])} подходит ${instead}`);
/** own: as said to the importer; client: as said to the broker opening the file for its client (the client books, insures
 * and is the declarant; the broker, appointed by it, clears the goods: manual run AU4). */
const y = (c: boolean, own: Bi, client: Bi): Bi => (c ? client : own);
// (the country the goods are carried to, as the D rules' catalogue sentences say it: "до России", never "до страны ввоза"
// beside them; manual run RA-35. This platform imports into Russia alone)
const toHomeRu = "России";
const clientInsures = (m: Mode): Bi => renderBi(msg("incoterm.clientInsures", { carriage: { text: CARRIAGE_NOUN[m] }, country: { text: landIn(HOME.country) }, cc: { key: HOME.country } }));
const HINTS: Record<(typeof INCOTERMS)[number], (m: Mode, c: boolean) => Bi> = {
  EXW: (_m, c) => y(c, b("You collect the goods at the supplier's premises", "Вы забираете товары на территории поставщика"), b("The client collects the goods at the supplier's premises", "Клиент забирает товары на территории поставщика")),
  FCA: (m, c) => m === "sea" ? y(c, b("The supplier hands the goods to your forwarder in its country", "Поставщик передает товары вашему экспедитору в своей стране"), b("The supplier hands the goods to the client's forwarder in its country", "Поставщик передает товары экспедитору клиента в своей стране"))
    : m === "air" ? y(c, b("The supplier hands the goods to your forwarder or airline", "Поставщик передает товары вашему экспедитору или авиакомпании"), b("The supplier hands the goods to the client's forwarder or airline", "Поставщик передает товары экспедитору клиента или авиакомпании"))
      : m === "rail" ? y(c, b("The supplier hands the goods to your forwarder or the railway at the station of departure", "Поставщик передает товары вашему экспедитору или железной дороге на станции отправления"), b("The supplier hands the goods to the client's forwarder or the railway at the station of departure", "Поставщик передает товары экспедитору клиента или железной дороге на станции отправления"))
      : y(c, b("The supplier hands the goods to your trucking company", "Поставщик передает товары вашей автотранспортной компании"), b("The supplier hands the goods to the client's trucking company", "Поставщик передает товары автотранспортной компании клиента")),
  FAS: (m, c) => seaRule(m, m === "sea" ? y(c, b("The supplier places the goods alongside the ship you book", "Поставщик размещает товары вдоль борта судна, указанного вами"), b("The supplier places the goods alongside the ship the client books", "Поставщик размещает товары вдоль борта судна, указанного клиентом"))
    : y(c, b("The supplier places the goods alongside the transport you book", "Поставщик размещает товары у транспортного средства, указанного вами"), b("The supplier places the goods alongside the transport the client books", "Поставщик размещает товары у транспортного средства, указанного клиентом")), "FCA"),
  FOB: (m, c) => seaRule(m, m === "sea" ? y(c, b("The supplier loads the goods on the ship you book", "Поставщик грузит товары на борт судна, указанного вами"), b("The supplier loads the goods on the ship the client books", "Поставщик грузит товары на борт судна, указанного клиентом"))
    : y(c, b("The supplier loads the goods on the transport you book", "Поставщик грузит товары на транспортное средство, указанное вами"), b("The supplier loads the goods on the transport the client books", "Поставщик грузит товары на транспортное средство, указанное клиентом")), "FCA"),
  // (a sea rule means sea freight whatever the file's mode: never "pays the air freight… a sea rule"; manual run 02)
  CFR: (m, c) => seaRule(m, y(c, b(`The supplier pays the ${CARRIAGE_NOUN.sea.en} to ${landIn(HOME.country).en}, and you insure the goods`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN.sea)} до ${toHomeRu}, а вы страхуете товары`),
    clientInsures("sea")), "CPT"),
  CIF: (m) => seaRule(m, b(`The supplier pays the ${CARRIAGE_NOUN.sea.en} and the insurance to ${landIn(HOME.country).en}`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN.sea)} и страхование до ${toHomeRu}`), "CIP"),
  // by sea, the C rules for any transport pass the risk when the goods reach the first carrier, not on board
  CPT: (m, c) => m === "sea" ? renderBi(msg("incoterm.HINTS.1", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country }, client: { key: c ? "yes" : "no" } }))
    : y(c, b(`The supplier pays the ${CARRIAGE_NOUN[m].en} to ${landIn(HOME.country).en}, and you insure the goods`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN[m])} до ${toHomeRu}, а вы страхуете товары`),
      clientInsures(m)),
  CIP: (m) => m === "sea" ? renderBi(msg("incoterm.HINTS.2", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } }))
    : b(`The supplier pays the ${CARRIAGE_NOUN[m].en} and the insurance to ${landIn(HOME.country).en}`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN[m])} и страхование до ${toHomeRu}`),
  // (the broker clears the goods on its client's file: "you clear customs" holds for it too)
  DAP: () => renderBi(msg("incoterm.HINTS.3", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
  DPU: () => renderBi(msg("incoterm.HINTS.4", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
  DDP: () => renderBi(msg("incoterm.HINTS.5", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
};
/** The rules a file may be opened on, in the table's order: all of them, by any transport. */
// (the rules for sea and inland waterway only, never offered by air, road or rail: Incoterms 2020, as actions.ts termsByMode
// refuses them; audit Obs-8a, CIF picked on a road file was refused only once the appointment was signed)
export const incotermChoices = (m: Mode, client = false) => INCOTERMS.filter((k) => m === "sea" || !INCOTERM_RULES[k as keyof typeof INCOTERM_RULES]?.seaOnly).map((k) => ({ k: k as string, hint: HINTS[k](m, client) }));

/** A rule as its help names it: "FOB (Incoterms 2020)". */
export const incotermTitle = (rule: string): Bi => fragment(msg("credit.creditDetails.2", { term: { text: { en: rule } } }));
