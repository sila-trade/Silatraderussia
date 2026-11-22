import type { Bi } from "./i18n";
import type { Ws } from "./sila/types";

/**
 * The product views the public site shows (components/site/product-shot.tsx): real screens of Sila, opened at `/show/`
 * as the person they belong to, on the platform's example scenario, in the frame only. Nothing on the site is drawn by
 * hand, so nothing on it can show the product other than as it is.
 */
export type Scene = {
  /** what the frame says it is */
  title: Bi;
  /** the product page, and what it is opened with (its query, the tab in its hash) */
  page: ShowPage;
  params?: Record<string, string>;
  hash?: string;
  /** whose screen it is: a workspace seat, or none for a request link (the link is the access) */
  as?: { ws: Ws; org: string; person: string };
  /** how tall the frame is on a wide screen and on a phone, and the part of the page it opens at (a `data-show` mark) */
  height?: number;
  phoneHeight?: number;
  focus?: string;
  /** the example scenario as this view needs it (lib/scene-prep.ts) */
  prep?: "release" | "collection";
};

export type ShowPage =
  | "trade/shipment" | "trade/shipments" | "trade/home" | "trade/bank-set" | "broker/home" | "broker/declaration" | "broker/package" | "customs/home"
  | "customs/arrivals" | "customs/pack" | "customs/brief" | "agency/home" | "agency/file" | "request" | "request/bank-set" | "verify";

const IMPORTER = { ws: "trade", org: "gulf", person: "p-fatima" } as const;
const BROKER = { ws: "broker", org: "mirqab", person: "p-khalid" } as const;
const FORWARDER = { ws: "trade", org: "wafra", person: "p-bader" } as const;
const CUSTOMS = { ws: "customs", org: "kgac", person: "p-noura" } as const;
const HEAD = { ws: "customs", org: "kgac", person: "p-fahad" } as const;
const PAI = { ws: "agency", org: "pai", person: "p-sara" } as const;

export const SCENES = {
  hero: { title: { en: "A shipment file in Sila: the documents the shipment needs, who owes each one and by when", ar: "ملف شحنة في صلة: المستندات التي تحتاجها الشحنة، ومن عليه كل مستند ومتى", ru: "Досье поставки в Sila: документы, необходимые для поставки, кто и к какому сроку должен представить каждый" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "documents", as: IMPORTER, height: 680, phoneHeight: 600 },
  file: { title: { en: "A shipment file", ar: "ملف شحنة", ru: "Досье поставки" }, page: "trade/shipment", params: { id: "SF-26-0412" }, as: IMPORTER, height: 600 },
  documents: { title: { en: "The file's documents", ar: "مستندات الملف", ru: "Документы досье" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "documents", as: IMPORTER, height: 620 },
  checks: { title: { en: "Checks on a file", ar: "فحوصات ملف", ru: "Проверки досье" }, page: "trade/shipment", params: { id: "SF-26-0418" }, hash: "checks", as: IMPORTER, height: 620 },
  shipments: { title: { en: "An importer's shipments", ar: "شحنات مستورد", ru: "Поставки импортера" }, page: "trade/shipments", as: IMPORTER, height: 520 },
  "shipments-forwarder": { title: { en: "A forwarder's shipments", ar: "شحنات وكيل شحن", ru: "Поставки экспедитора" }, page: "trade/shipments", as: FORWARDER, height: 460 },
  request: { title: { en: "A supplier's request link", ar: "رابط طلب لمورد", ru: "Ссылка-запрос поставщика" }, page: "request", params: { t: "t-0412" }, height: 620 },
  desk: { title: { en: "A broker's client files", ar: "ملفات عملاء مخلّص", ru: "Досье клиентов таможенного представителя" }, page: "broker/home", as: BROKER, height: 600 },
  declaration: { title: { en: "A declaration sheet", ar: "ورقة بيان جمركي", ru: "Лист декларации" }, page: "broker/declaration", params: { id: "SF-26-0398" }, as: BROKER, height: 640 },
  package: { title: { en: "A filing package", ar: "ملف تقديم", ru: "Пакет для подачи" }, page: "broker/package", params: { id: "SF-26-0398" }, as: BROKER, height: 600 },
  customs: { title: { en: "Customs before arrival", ar: "الجمارك قبل الوصول", ru: "Таможня до прибытия" }, page: "customs/home", as: CUSTOMS, height: 600 },
  arrivals: { title: { en: "Arrivals at a customs post", ar: "الوصول إلى مركز جمركي", ru: "Прибытия на таможенный пост" }, page: "customs/arrivals", as: CUSTOMS, height: 560 },
  pack: { title: { en: "A file at customs", ar: "ملف لدى الجمارك", ru: "Досье на таможне" }, page: "customs/pack", params: { id: "SF-26-0416" }, as: CUSTOMS, height: 620 },
  brief: { title: { en: "A post's integrity brief", ar: "تقرير النزاهة لمركز جمركي", ru: "Сводка добросовестности поста" }, page: "customs/brief", as: HEAD, height: 600 },
  agency: { title: { en: "An agency before arrival", ar: "جهة حكومية قبل الوصول", ru: "Контролирующий орган до прибытия" }, page: "agency/home", as: PAI, height: 600 },
  "agency-file": { title: { en: "A regulated shipment at an agency", ar: "شحنة خاضعة للرقابة لدى جهة حكومية", ru: "Поднадзорная поставка в контролирующем органе" }, page: "agency/file", params: { id: "SF-26-0416" }, as: PAI, height: 620 },
  "agency-tests": { title: { en: "Certificates and tests for a shipment's goods", ar: "الشهادات والاختبارات لبضائع شحنة", ru: "Сертификаты и испытания для товаров поставки" }, page: "agency/file", params: { id: "SF-26-0377" }, hash: "goods", as: PAI, height: 620, focus: "agency-tests" },
  "agency-food": { title: { en: "Certificates and tests for food", ar: "الشهادات والاختبارات للأغذية", ru: "Сертификаты и испытания для продовольствия" }, page: "agency/file", params: { id: "SF-26-0398" }, hash: "goods", as: { ws: "agency", org: "pafn", person: "p-dana" }, height: 620, focus: "agency-tests" },
  credit: { title: { en: "A bank's link to a letter of credit file", ar: "رابط بنك لملف اعتماد مستندي", ru: "Ссылка банка на досье с аккредитивом" }, page: "request", params: { t: "t-0415-bank" }, height: 640 },
  release: { title: { en: "Documents waiting for the importer", ar: "مستندات بانتظار المستورد", ru: "Документы, ожидающие импортера" }, page: "trade/shipment", params: { id: "SF-26-0412" }, as: IMPORTER, height: 560, prep: "release" },
  history: { title: { en: "A file's history", ar: "سجل ملف", ru: "История досье" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "history", as: IMPORTER, height: 600 },
  "customs-log": { title: { en: "Customs on a file", ar: "الجمارك في ملف", ru: "Таможня по досье" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "customs", as: IMPORTER, height: 600 },
  ebl: { title: { en: "An electronic bill of lading", ar: "سند شحن إلكتروني", ru: "Электронный коносамент" }, page: "trade/shipment", params: { id: "SF-26-0377", doc: "EBL" }, as: IMPORTER, height: 600, focus: "ebl-title" },
  collection: { title: { en: "A bank's link to a documentary collection", ar: "رابط بنك لتحصيل مستندي", ru: "Ссылка банка на документарное инкассо" }, page: "request", params: { t: "show-0405-bank" }, height: 640, prep: "collection" },
  bankset: { title: { en: "A document set for a bank", ar: "مجموعة مستندات لبنك", ru: "Комплект документов для банка" }, page: "trade/bank-set", params: { id: "SF-26-0415" }, as: { ws: "trade", org: "siam", person: "p-somchai" }, height: 640 },
  "home-importer": { title: { en: "Importer home", ar: "الرئيسية للمستورد", ru: "Главная импортера" }, page: "trade/home", as: IMPORTER, height: 700 },
  "home-forwarder": { title: { en: "Forwarder home", ar: "الرئيسية لوكيل الشحن", ru: "Главная экспедитора" }, page: "trade/home", as: FORWARDER, height: 700 },
  "home-exporter": { title: { en: "Exporter home", ar: "الرئيسية للمصدّر", ru: "Главная экспортера" }, page: "trade/home", as: { ws: "trade", org: "ningbo", person: "p-chen" }, height: 700 },
  "home-pafn": { title: { en: "Food authority home", ar: "الرئيسية لهيئة الغذاء", ru: "Главная органа по продовольствию" }, page: "agency/home", as: { ws: "agency", org: "pafn", person: "p-dana" }, height: 700 },
  verify: { title: { en: "Verifying a document", ar: "التحقق من مستند", ru: "Проверка документа" }, page: "verify", params: { q: "PGLU2690550" }, height: 560, focus: "verify-result" },
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;
export const sceneOf = (id: string): Scene | undefined => (SCENES as Record<string, Scene>)[id];

/** The frame's address: the view and what its page is opened with. */
export function sceneSrc(id: SceneId): string {
  const s: Scene = SCENES[id];
  const q = new URLSearchParams({ scene: id, ...(s.params ?? {}) });
  return `/show/?${q}${s.hash ? `#${s.hash}` : ""}`;
}
