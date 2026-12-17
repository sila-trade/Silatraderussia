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
  /** the focused part's first list that opens on demand is shown open (what the still is for is inside it) */
  expand?: true;
  /** the example scenario as this view needs it (lib/scene-prep.ts) */
  prep?: "release" | "collection";
};

export type ShowPage =
  | "trade/shipment" | "trade/shipments" | "trade/home" | "trade/new" | "trade/bank-set" | "broker/home" | "broker/declaration" | "broker/package" | "customs/home"
  | "customs/arrivals" | "customs/pack" | "customs/brief" | "agency/home" | "agency/file" | "request" | "request/bank-set" | "verify";

const IMPORTER = { ws: "trade", org: "gorizont", person: "p-sokolova" } as const;
const BROKER = { ws: "broker", org: "tpartner", person: "p-orlov" } as const;
const FORWARDER = { ws: "trade", org: "severput", person: "p-smirnov" } as const;
const CUSTOMS = { ws: "customs", org: "fts", person: "p-ivanova" } as const;
const HEAD = { ws: "customs", org: "fts", person: "p-petrov" } as const;
const RSN = { ws: "agency", org: "rsn", person: "p-belova" } as const;

export const SCENES = {
  hero: { title: { en: "A shipment file in Sila: the documents the shipment needs, who owes each one and by when", ru: "Досье поставки в Sila: документы, необходимые для поставки, кто и к какому сроку должен представить каждый" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "documents", as: IMPORTER, height: 680, phoneHeight: 600 },
  file: { title: { en: "A shipment file", ru: "Досье поставки" }, page: "trade/shipment", params: { id: "SF-26-0421" }, as: IMPORTER, height: 600 },
  open: { title: { en: "Opening a shipment file", ru: "Открытие досье поставки" }, page: "trade/new", as: IMPORTER, height: 680 },
  permits: { title: { en: "The documents the commodity code calls for, with the lists that name it", ru: "Документы, которые требует код ТН ВЭД, и перечни, в которых он указан" }, page: "trade/shipment", params: { id: "SF-26-0421" }, hash: "documents", as: IMPORTER, height: 620 },
  duty: { title: { en: "The goods and their duty, by the commodity code", ru: "Товары и пошлины по коду ТН ВЭД" }, page: "trade/shipment", params: { id: "SF-26-0421" }, hash: "customs", as: IMPORTER, height: 640 },
  documents: { title: { en: "The file's documents", ru: "Документы досье" }, page: "trade/shipment", params: { id: "SF-26-0418" }, hash: "documents", as: IMPORTER, height: 620 },
  checks: { title: { en: "Checks on a file", ru: "Проверки досье" }, page: "trade/shipment", params: { id: "SF-26-0418" }, hash: "checks", as: IMPORTER, height: 620 },
  shipments: { title: { en: "An importer's shipments", ru: "Поставки импортера" }, page: "trade/shipments", as: IMPORTER, height: 520 },
  rail: { title: { en: "A shipment by rail and its documents", ru: "Поставка по железной дороге и ее документы" }, page: "trade/shipment", params: { id: "SF-26-0421" }, hash: "documents", as: IMPORTER, height: 620 },
  "shipments-forwarder": { title: { en: "A forwarder's shipments", ru: "Поставки экспедитора" }, page: "trade/shipments", as: FORWARDER, height: 460 },
  request: { title: { en: "A supplier's request link", ru: "Ссылка на запрос поставщика" }, page: "request", params: { t: "t-0412" }, height: 620 },
  desk: { title: { en: "A broker's client files", ru: "Досье клиентов таможенного представителя" }, page: "broker/home", as: BROKER, height: 600 },
  declaration: { title: { en: "A declaration sheet", ru: "Проект декларации" }, page: "broker/declaration", params: { id: "SF-26-0398" }, as: BROKER, height: 640 },
  package: { title: { en: "A filing package: the checks across its documents", ru: "Пакет для подачи: сверка документов" }, page: "broker/package", params: { id: "SF-26-0398" }, as: BROKER, height: 600, focus: "pkg-checks" },
  customs: { title: { en: "Customs before arrival", ru: "Таможня до прибытия" }, page: "customs/home", as: CUSTOMS, height: 600 },
  arrivals: { title: { en: "Arrivals at a customs post", ru: "Прибытия на таможенный пост" }, page: "customs/arrivals", as: CUSTOMS, height: 560 },
  pack: { title: { en: "A file at customs: its signals", ru: "Досье на таможне: сигналы" }, page: "customs/pack", params: { id: "SF-26-0416" }, as: CUSTOMS, height: 620, focus: "pack-signals" },
  brief: { title: { en: "A post's integrity brief", ru: "Аналитическая справка поста" }, page: "customs/brief", as: HEAD, height: 600 },
  agency: { title: { en: "An agency before arrival", ru: "Контролирующий орган до прибытия" }, page: "agency/home", as: RSN, height: 600 },
  "agency-file": { title: { en: "A regulated shipment at an agency", ru: "Подконтрольная поставка в контролирующем органе" }, page: "agency/file", params: { id: "SF-26-0398" }, as: RSN, height: 620 },
  "agency-tests": { title: { en: "Certificates and tests for a shipment's goods", ru: "Сертификаты и испытания для товаров поставки" }, page: "agency/file", params: { id: "SF-26-0398" }, hash: "goods", as: RSN, height: 620, focus: "agency-tests", expand: true },
  "agency-food": { title: { en: "Certificates and tests for food", ru: "Сертификаты и испытания для продовольствия" }, page: "agency/file", params: { id: "SF-26-0398" }, hash: "goods", as: RSN, height: 620, focus: "agency-tests" },
  credit: { title: { en: "A bank's link to a letter of credit file", ru: "Ссылка банка на досье с аккредитивом" }, page: "request", params: { t: "t-0415-bank" }, height: 640 },
  release: { title: { en: "Documents waiting for the importer", ru: "Документы, ожидающие импортера" }, page: "trade/shipment", params: { id: "SF-26-0412" }, as: IMPORTER, height: 560, prep: "release" },
  history: { title: { en: "A file's history", ru: "История досье" }, page: "trade/shipment", params: { id: "SF-26-0418" }, hash: "history", as: IMPORTER, height: 600 },
  "customs-log": { title: { en: "Customs on a file", ru: "Таможня по досье" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "customs", as: IMPORTER, height: 600 },
  ebl: { title: { en: "An electronic bill of lading", ru: "Электронный коносамент" }, page: "trade/shipment", params: { id: "SF-26-0377", doc: "EBL" }, as: IMPORTER, height: 600, focus: "ebl-title" },
  collection: { title: { en: "A bank's link to a documentary collection", ru: "Ссылка банка на документарное инкассо" }, page: "request", params: { t: "show-0405-bank" }, height: 640, prep: "collection" },
  bankset: { title: { en: "A document set for a bank", ru: "Комплект документов для банка" }, page: "trade/bank-set", params: { id: "SF-26-0415" }, as: { ws: "trade", org: "siam", person: "p-somchai" }, height: 640 },
  "home-importer": { title: { en: "Importer home", ru: "Главная импортера" }, page: "trade/home", as: IMPORTER, height: 700 },
  "home-forwarder": { title: { en: "Forwarder home", ru: "Главная экспедитора" }, page: "trade/home", as: FORWARDER, height: 700 },
  "home-exporter": { title: { en: "Exporter home", ru: "Главная экспортера" }, page: "trade/home", as: { ws: "trade", org: "ningbo", person: "p-chen" }, height: 700 },
  "home-rsn": { title: { en: "Rosselkhoznadzor home", ru: "Главная Россельхознадзора" }, page: "agency/home", as: RSN, height: 700 },
  verify: { title: { en: "Verifying a document", ru: "Проверка документа" }, page: "verify", params: { q: "PGLU2690550" }, height: 560, focus: "verify-result" },
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;
export const sceneOf = (id: string): Scene | undefined => (SCENES as Record<string, Scene>)[id];

/** The frame's address: the view and what its page is opened with. */
export function sceneSrc(id: SceneId): string {
  const s: Scene = SCENES[id];
  const q = new URLSearchParams({ scene: id, ...(s.params ?? {}) });
  return `/show/?${q}${s.hash ? `#${s.hash}` : ""}`;
}
