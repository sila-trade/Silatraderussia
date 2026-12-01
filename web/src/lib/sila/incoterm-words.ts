import { msg, renderBi, fragment } from "./msg";
import type { Bi } from "../i18n";
import { landIn } from "./engine";
import { HOME } from "./home";
import { INCOTERMS } from "./incoterms";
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
const HINTS: Record<(typeof INCOTERMS)[number], (m: Mode) => Bi> = {
  EXW: () => b("You collect the goods at the supplier's premises", "Вы забираете товары на территории поставщика"),
  FCA: (m) => m === "sea" ? b("The supplier hands the goods to your forwarder in its country", "Поставщик передает товары вашему экспедитору в своей стране")
    : m === "air" ? b("The supplier hands the goods to your forwarder or airline", "Поставщик передает товары вашему экспедитору или авиакомпании")
      : m === "rail" ? b("The supplier hands the goods to your forwarder or the railway at the station of departure", "Поставщик передает товары вашему экспедитору или железной дороге на станции отправления")
      : b("The supplier hands the goods to your trucking company", "Поставщик передает товары вашей автотранспортной компании"),
  FAS: (m) => seaRule(m, m === "sea" ? b("The supplier places the goods alongside the ship you book", "Поставщик размещает товары вдоль борта судна, указанного вами")
    : b("The supplier places the goods alongside the transport you book", "Поставщик размещает товары у транспортного средства, указанного вами"), "FCA"),
  FOB: (m) => seaRule(m, m === "sea" ? b("The supplier loads the goods on the ship you book", "Поставщик грузит товары на борт судна, указанного вами")
    : b("The supplier loads the goods on the transport you book", "Поставщик грузит товары на транспортное средство, указанное вами"), "FCA"),
  // (a sea rule means sea freight whatever the file's mode: never "pays the air freight… a sea rule"; manual run 02)
  CFR: (m) => seaRule(m, b(`The supplier pays the ${CARRIAGE_NOUN.sea.en} to ${landIn(HOME.country).en}, and you insure the goods`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN.sea)} до страны ввоза, а вы страхуете товары`), "CPT"),
  CIF: (m) => seaRule(m, b(`The supplier pays the ${CARRIAGE_NOUN.sea.en} and the insurance to ${landIn(HOME.country).en}`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN.sea)} и страхование до страны ввоза`), "CIP"),
  // by sea, the C rules for any transport pass the risk when the goods reach the first carrier, not on board
  CPT: (m) => m === "sea" ? renderBi(msg("incoterm.HINTS.1", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } }))
    : b(`The supplier pays the ${CARRIAGE_NOUN[m].en} to ${landIn(HOME.country).en}, and you insure the goods`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN[m])} до страны ввоза, а вы страхуете товары`),
  CIP: (m) => m === "sea" ? renderBi(msg("incoterm.HINTS.2", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } }))
    : b(`The supplier pays the ${CARRIAGE_NOUN[m].en} and the insurance to ${landIn(HOME.country).en}`, `Поставщик оплачивает ${ruOf(CARRIAGE_NOUN[m])} и страхование до страны ввоза`),
  DAP: () => renderBi(msg("incoterm.HINTS.3", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
  DPU: () => renderBi(msg("incoterm.HINTS.4", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
  DDP: () => renderBi(msg("incoterm.HINTS.5", { country: { text: landIn(HOME.country) }, cc: { key: HOME.country } })),
};
/** The rules a file may be opened on, in the table's order: all of them, by any transport. */
export const incotermChoices = (m: Mode) => INCOTERMS.map((k) => ({ k: k as string, hint: HINTS[k](m) }));

/** A rule as its help names it: "FOB (Incoterms 2020)". */
export const incotermTitle = (rule: string): Bi => fragment(msg("credit.creditDetails.2", { term: { text: { en: rule } } }));
