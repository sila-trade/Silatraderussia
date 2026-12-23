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
  /** a part shown opened: the `data-show-open` control of that name, pressed once the page has drawn */
  open?: string;
  /** the focused part's first list that opens on demand is shown open (what the still is for is inside it) */
  expand?: true;
  /** the part of the page the site shows (the owner, 21 December: "a screen which shows value, not generic"): its left,
   * top, width and height in the page's pixels at 1280 wide (the height, if not given, following the window's usual
   * shape, 764:440), so the window holds what proves its line and no empty page.
   * scripts/screens.cjs takes exactly this part, at twice its pixels. */
  crop?: [number, number, number] | [number, number, number, number];
  /** the part a phone shows, where the crop is too wide to read on one (the owner, 22 December: "shit screen format"):
   * the same screen, its main column only, so its text stays legible; left, top, width and height as `crop` */
  pcrop?: [number, number, number, number];
  /** two or more parts of the page stacked into one still, in place of `crop` (each left, top, width, height; one
   * width): where a card between them says nothing to the reader */
  parts?: [number, number, number, number][];
  /** where the crop is measured from, when text above it runs to more lines in one language than the other: a pattern
   * matched on an element's own text in either language, and where that element stands on the Russian page; the crop
   * (and every part from it down) moves with it in the English page, so the window starts on the same row in both */
  anchor?: [string, number];
  /** the screen runs on past its window: its foot fades out instead of cutting through a row (the owner, 22 December:
   * "why is this cut off") */
  fade?: true;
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
const DALPRODUKT = { ws: "trade", org: "dalprodukt", person: "p-slebedev" } as const;

export const SCENES = {
  file: { title: { en: "A shipment file", ru: "Досье поставки" }, page: "trade/shipment", params: { id: "SF-26-0377" }, as: IMPORTER, height: 600, crop: [12, 532, 1256, 660], pcrop: [12, 596, 860, 390], anchor: ["^(Как проходит этот ввоз|How this import goes)$", 556] },
  documents: { title: { en: "The file's documents", ru: "Документы досье" }, page: "trade/shipment", params: { id: "SF-26-0377" }, hash: "documents", as: IMPORTER, height: 620, crop: [12, 285, 1264, 706], pcrop: [12, 285, 860, 500], fade: true },
  "shipments-forwarder": { title: { en: "A forwarder's shipments", ru: "Поставки экспедитора" }, page: "trade/shipments", as: FORWARDER, height: 460, crop: [12, 0, 1256, 400], pcrop: [12, 0, 700, 400] },
  request: { title: { en: "A supplier's request link", ru: "Ссылка на запрос поставщику" }, page: "request", params: { t: "t-0412" }, height: 620, crop: [170, 110, 960], pcrop: [170, 110, 740, 450], fade: true },
  desk: { title: { en: "A broker's client files", ru: "Досье клиентов таможенного представителя" }, page: "broker/home", as: BROKER, height: 600, crop: [12, 0, 1256], pcrop: [12, 0, 860, 560], fade: true },
  declaration: { title: { en: "A declaration sheet", ru: "Проект декларации на товары" }, page: "broker/declaration", params: { id: "SF-26-0398" }, as: BROKER, height: 640, crop: [12, 170, 1256], pcrop: [12, 170, 860, 540], fade: true },
  package: { title: { en: "A filing package: the checks across its documents", ru: "Пакет для подачи: сверка документов" }, page: "broker/package", params: { id: "SF-26-0398" }, as: BROKER, height: 600, crop: [240, 532, 800], fade: true },
  pack: { title: { en: "A file at customs: its signals", ru: "Досье на таможне: сигналы" }, page: "customs/pack", params: { id: "SF-26-0416" }, as: CUSTOMS, height: 620, crop: [12, 272, 850], fade: true },
  brief: { title: { en: "A post's integrity brief", ru: "Аналитическая справка таможенного поста" }, page: "customs/brief", as: HEAD, height: 600, crop: [12, 170, 1256, 452] },
  agency: { title: { en: "A controlling body before arrival", ru: "Контролирующий орган до прибытия" }, page: "agency/home", as: RSN, height: 600, crop: [12, 170, 1256, 320] },
  "agency-plan": { title: { en: "A controlled shipment before arrival, and the control its goods need", ru: "Подконтрольная поставка до прибытия и контроль, который нужен её товарам" }, page: "agency/file", params: { id: "SF-26-0389" }, hash: "review", as: RSN, height: 620, crop: [12, 0, 860, 496], parts: [[12, 0, 860, 196], [12, 640, 860, 300]], anchor: ["^(План контроля при прибытии|Arrival plan)$", 653] },
  "agency-goods": { title: { en: "The goods a controlling body decides on, and the control set for each", ru: "Товары, по которым решение принимает контролирующий орган, и контроль для каждого" }, page: "agency/file", params: { id: "SF-26-0398" }, hash: "goods", as: RSN, height: 620, crop: [12, 0, 790, 446], parts: [[12, 0, 790, 196], [12, 466, 790, 250]] },
  "pack-reuse": { title: { en: "A file at customs: documents also on another file", ru: "Досье на таможне: документы, которые есть и в другом досье" }, page: "customs/pack", params: { id: "SF-26-0416" }, hash: "checks", as: CUSTOMS, height: 620, crop: [24, 284, 1212, 580] },
  "pack-duty": { title: { en: "A file at customs: its value and the possible duty shortfall", ru: "Досье на таможне: стоимость и возможный недобор пошлины" }, page: "customs/pack", params: { id: "SF-26-0416" }, hash: "goods", as: CUSTOMS, height: 620, crop: [24, 284, 760, 480] },
  "docs-due": { title: { en: "The documents a shipment still needs, who owes each and by when", ru: "Документы, которых ещё не хватает поставке, кто и к какому сроку их представляет" }, page: "trade/shipment", params: { id: "SF-26-0412" }, hash: "documents", as: IMPORTER, height: 620, crop: [12, 340, 1264, 560], pcrop: [892, 390, 370, 470], fade: true, anchor: ["^(Документы по этой поставке|Documents for this shipment)$", 414] },
  "dates-fix": { title: { en: "A document returned for correction before arrival", ru: "Документ возвращён на исправление до прибытия" }, page: "trade/shipment", params: { id: "SF-26-0389" }, hash: "documents", as: DALPRODUKT, height: 620, crop: [24, 808, 848, 272], anchor: ["TR-CMR-0098231", 940] },
  "dates-checks": { title: { en: "A failed check, with its rule, before arrival", ru: "Непройденная проверка и её правило, до прибытия" }, page: "trade/shipment", params: { id: "SF-26-0389" }, hash: "documents", as: DALPRODUKT, height: 620, crop: [24, 1895, 848, 300], anchor: ["^(Проверки|Checks)$", 1903] },
  credit: { title: { en: "A bank's link to a letter of credit file", ru: "Ссылка банка на досье с аккредитивом" }, page: "request", params: { t: "t-0415-bank" }, height: 640, crop: [170, 110, 960, 584], fade: true },
  release: { title: { en: "Documents waiting for the importer", ru: "Документы, ожидающие импортёра" }, page: "trade/shipment", params: { id: "SF-26-0412" }, as: IMPORTER, height: 560, prep: "release", crop: [12, 280, 1264], pcrop: [24, 280, 848, 500], fade: true },
  history: { title: { en: "A file's history", ru: "История досье" }, page: "trade/shipment", params: { id: "SF-26-0377" }, hash: "history", as: IMPORTER, height: 600, crop: [196, 90, 888, 520], pcrop: [196, 90, 600, 440], fade: true },
  ebl: { title: { en: "An electronic bill of lading", ru: "Электронный коносамент" }, page: "trade/shipment", params: { id: "SF-26-0377", doc: "EBL" }, as: IMPORTER, height: 600, crop: [104, 0, 1176, 690], pcrop: [104, 0, 816, 600], fade: true },
  bankset: { title: { en: "A document set for a bank", ru: "Комплект документов для банка" }, page: "trade/bank-set", params: { id: "SF-26-0415" }, as: { ws: "trade", org: "siam", person: "p-somchai" }, height: 640, crop: [12, 0, 1256, 500], pcrop: [12, 0, 900, 470] },
  "home-importer": { title: { en: "Importer home", ru: "Главная импортёра" }, page: "trade/home", as: IMPORTER, height: 700, crop: [12, 0, 1256], pcrop: [12, 0, 840, 560], fade: true },
  "home-forwarder": { title: { en: "Forwarder home", ru: "Главная экспедитора" }, page: "trade/home", as: FORWARDER, height: 700, crop: [12, 0, 1256, 460], pcrop: [12, 0, 840, 460] },
  "home-exporter": { title: { en: "Exporter home", ru: "Главная экспортёра" }, page: "trade/home", as: { ws: "trade", org: "ningbo", person: "p-chen" }, height: 700, crop: [12, 0, 852, 576] },
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;
export const sceneOf = (id: string): Scene | undefined => (SCENES as Record<string, Scene>)[id];

/** The frame's address: the view and what its page is opened with. */
export function sceneSrc(id: SceneId): string {
  const s: Scene = SCENES[id];
  const q = new URLSearchParams({ scene: id, ...(s.params ?? {}) });
  return `/show/?${q}${s.hash ? `#${s.hash}` : ""}`;
}
