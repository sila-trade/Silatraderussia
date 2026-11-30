import { msg, renderBi, fragment } from "./msg";
import type { Bi } from "../i18n";
import { fmtDate } from "../format";

// What a person's own account page says (app/account/page.tsx): their company's papers, how they sign in, their API
// keys, their e-mail and their time zone, as functions of what Sila holds for them (the owner, 5 November: every
// sentence a screen shows from data is a function in the core, the screens lay it out). Names come in as the reader's
// language shows them.

const b = (en: string, ru?: string): Bi => ({ en, ru });
const on = (iso: string) => b(fmtDate(iso, "en"), fmtDate(iso, "ru"));

/** The company's papers Sila holds: its state registration and its signatories' authority; a brokerage's entry in the
 * register of customs representatives besides. */
export const companyPapersWords = (broker: boolean, org: string): Bi => broker
  ? fragment(msg("account.companyPapersWords.1", { same: { code: `${org}` } }))
  : b(`${org}'s state registration and its signatories' authority, as Sila holds them.`, `Выписка из ЕГРЮЛ и документы о полномочиях подписантов компании ${org}, хранящиеся в Sila.`);

/** When an authenticator app was set up, or a passkey added. */
export const setUpOnWords = (at: string): Bi => renderBi(msg("account.setUpOnWords.1", { at: { text: on(at) } }));
export const addedOnWords = (at: string): Bi => renderBi(msg("account.addedOnWords.1", { at: { text: on(at) } }));
/** Removing a passkey, by its name. */
export const removePasskeyWords = (name?: string): Bi => b(`Remove ${name || "the passkey"}`, `Удалить ${name || "ключ доступа"}`);

/** What a key does: the person's own systems use Sila as them, at their company, and never sign. */
export const apiKeysWords = (org: string): Bi => renderBi(msg("account.apiKeysWords.1", { same: { code: `${org}` } }));
/** A person holds at most `max` keys. */
export const tooManyKeysWords = (max: number): Bi => renderBi(msg("account.tooManyKeysWords.1", { max: { code: `${max}` } }));
/** A key's dates: until when it works, and when it was last used. */
export const keyDatesWords = (k: { expiresAt: string; lastUsedAt: string | null }): Bi => {
  const until = on(k.expiresAt), last = k.lastUsedAt ? on(k.lastUsedAt) : undefined;
  return fragment(msg("account.keyDatesWords.1", { last: { key: last ? "yes" : "no" }, until: { text: until }, last2: { text: last ?? { en: "", ru: "" } } }));
};
/** Revoking a key, by its name. */
export const revokeKeyWords = (name: string): Bi => renderBi(msg("account.revokeKeyWords.1", { same: { code: `${name}` } }));

/** A change of e-mail: the link went to the new address, and Sila writes to the current one until it is opened. */
export const emailLinkSentWords = (to?: string | null): Bi => to ? renderBi(msg("account.emailLinkSentWords.1", { to: { code: `${to}` } })) : b("Open the link sent to the new address", "Откройте ссылку, отправленную на новый адрес");
export const emailUntilWords = (current: string): Bi => renderBi(msg("account.emailUntilWords.1", { current: { code: `${current}` } }));

/** The device's own time zone, by its name where the browser gives it. */
export const deviceZoneWords = (device?: string | null): Bi => {
  const z = device ? ` (${device.replace(/_/g, " ")})` : "";
  return renderBi(msg("account.deviceZoneWords.1", { z: { code: `${z}` } }));
};

/** A company paper about to expire: renew it, as every new file uses it. */
export const renewPaperWords = (doc: Bi): Bi => renderBi(msg("account.renewPaperWords.1", { doc: { text: doc, noun: true } }));
export const paperExpiresWords = (at: string): Bi => renderBi(msg("account.paperExpiresWords.1", { at: { text: on(at) } }));
/** Why the company's papers are needed now, and whether they are missing or being checked. */
export const papersNeededWords = (why: "ebl" | string, missing: boolean): Bi => {
  const r = why === "ebl" ? b("An electronic bill of lading passes only between verified companies", "Электронный коносамент передается только между проверенными компаниями")
    : b("Sila confirms a credit comes from your bank before the supplier is asked under it", "Прежде чем направить по аккредитиву запрос поставщику, Sila проверяет, что аккредитив открыт вашим банком");
  return missing ? fragment(msg("account.papersNeededWords.1", { r: { text: r } })) : fragment(msg("account.papersNeededWords.2", { r: { text: r } }));
};
/** The company's papers, used by its shipments from here. */
export const shipmentsUseWords = (n: number): Bi => renderBi(msg("account.shipmentsUse", { n: { n } }));
