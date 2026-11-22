import type { Bi } from "../i18n";
import type { Shipment } from "./types";

import { ruOf } from "../i18n";
// How a notice, an e-mail's subject or a page's title names the file it is about, in one place so every one says it
// the same way (server/scripts/check-facts.mjs file-titles holds the count of any built by hand).

/** What happened, then the file it happened on: "eBL issued · SF-26-0417". */
export const fileTitle = (s: Pick<Shipment, "id">, what: Bi): Bi => ({ en: `${what.en} · ${s.id}`, ar: `${what.ar} · ${s.id}`, ru: `${ruOf(what)} · ${s.id}` });
/** The file, then its goods: "SF-26-0417 · Lamps". */
export const fileLine = (s: Pick<Shipment, "id" | "goods">): Bi => ({ en: `${s.id} · ${s.goods.en}`, ar: `${s.id} · ${s.goods.ar}`, ru: `${s.id} · ${ruOf(s.goods)}` });
/** The broker's notice that a file is ready to declare: sent by the actions, looked for again by the trace. */
export const readyTitle = (s: Pick<Shipment, "id">): Bi => fileTitle(s, { en: "Ready to declare", ar: "جاهز للبيان", ru: "Готово к декларированию" });
