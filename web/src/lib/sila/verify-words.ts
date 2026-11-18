import { countOf } from "./msg";
import type { Bi, Tri } from "../i18n";
import { fmtDate } from "../format";
import { listIn } from "../i18n";

// What Sila Verify says about a document, a set or a proof (app/verify/live-verify.tsx): the public site's own page, so
// in Russian too where the site is (the owner, 2 November). Every sentence it shows from what the look-up found is a
// function here; the page lays them out.

const t = (en: string, ar: string, ru: string): Tri => ({ en, ar, ru });
/** A day as the Russian site writes it ("9 ноября 2026 г."). */
const ruDay = (iso: string) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** A document's version, past the first. */
export const versionWords = (v: number): Tri => t(`v${v}`, `الإصدار ${v}`, `v${v}`);
/** An electronic bill surrendered: handed to whoever takes delivery of the goods. */
export const eblHandedWords = (holder: Bi | null): Tri => t(`Handed to ${holder?.en ?? ""} for delivery`, `سُلّمت إلى ${holder?.ar ?? ""} لاستلام البضاعة`, `Передан ${holder?.en ?? ""} для выдачи груза`);

/** Where the document is on the public chain: the companies it was delivered to there, and an eBL's title moves. */
export function onChainWords(deliveries: number, moves: number): Tri | undefined {
  const n = deliveries, m = moves;
  const co = countOf("company", n, "of"), companies = t(co.en, co.ar, n === 1 ? "одной компании" : `${n} компаниям`);
  const parts: Tri[] = [];
  if (n) parts.push(t(`Delivered to ${companies.en}`, `سُلّم إلى ${companies.ar}`, `Доставлен ${companies.ru}`));
  if (m) parts.push(t(`title moved ${countOf("time", m).en}`, `نُقلت الملكية ${countOf("time", m, "obj").ar}`, `право собственности переходило ${m} ${[2, 3, 4].includes(m % 10) && ![12, 13, 14].includes(m % 100) ? "раза" : "раз"}`));
  return parts.length ? t(parts.map((x) => x.en).join("; "), listIn(parts.map((x) => x.ar), "ar", { and: false }), parts.map((x) => x.ru).join("; ")) : undefined;
}

/** The ledger proof as checked in the browser, as the page holds it (lib/live/ledger.ts Proven; the rules core doesn't
 * import the ledger's code, so its shape is stated here). */
type Proof = { bundle: { batch: { n: number; anchor?: { chainId: number } | null } } | null; pending: boolean; checks: { key: string; ok: boolean | null; detail: string }[]; chain: { ok: boolean | null; detail: string; block?: number; at?: string } | null };
/** The check that failed, if one did: the ledger's own, or the chain's. */
export const proofBroken = (p: Proof) => p.checks.find((c) => c.ok === false) ?? (p.chain?.ok === false ? { detail: p.chain.detail } : undefined);

/** The ledger proof in one line: not recorded, recorded and batching, broken, anchored, or recorded and anchoring next. */
export function proofLineWords(p: Proof): Tri {
  const b = p.bundle;
  if (!b) return p.pending ? t("Recorded in Sila's ledger. It joins the next batch within minutes.", "مسجّل في سجل صلة، ويدخل الدفعة التالية خلال دقائق.", "Записано в реестре Sila. Войдёт в следующий пакет в течение нескольких минут.")
    : t("Not in Sila's ledger.", "غير مسجّل في سجل صلة.", "В реестре Sila не найдено.");
  const broken = proofBroken(p);
  if (broken) return t(`The ledger proof doesn't hold: ${broken.detail}.`, `إثبات السجل لا يصح: ${broken.detail}.`, `Доказательство по реестру не сходится: ${broken.detail}.`);
  if (p.chain?.ok) {
    const at = p.chain.at;
    return t(`Recorded in Sila's ledger and anchored on a public blockchain${at ? ` on ${fmtDate(at, "en", true)}` : ""}.`, `مسجّل في سجل صلة ومثبّت على سلسلة كتل عامة${at ? ` في ${fmtDate(at, "ar", true)}` : ""}.`, `Записано в реестре Sila и закреплено в публичном блокчейне${at ? ` ${ruDay(at)}` : ""}.`);
  }
  return b.batch.anchor ? t(`Recorded in Sila's ledger, batch ${b.batch.n}, anchored on chain ${b.batch.anchor.chainId}.`, `مسجّل في سجل صلة، الدفعة ${b.batch.n}، ومثبّت على السلسلة ${b.batch.anchor.chainId}.`, `Записано в реестре Sila, пакет ${b.batch.n}, закреплено в сети ${b.batch.anchor.chainId}.`)
    : t(`Recorded in Sila's ledger, batch ${b.batch.n}. Anchoring on a public blockchain follows.`, `مسجّل في سجل صلة، الدفعة ${b.batch.n}، ويليه التثبيت على سلسلة كتل عامة.`, `Записано в реестре Sila, пакет ${b.batch.n}. Закрепление в публичном блокчейне последует.`);
}

/** Each check of the proof in the reader's language; a failure the chain explains keeps its own words (undefined). */
export function proofCheckWords(p: Proof, key: string, ok: boolean | null): Tri | undefined {
  const b = p.bundle;
  if (!b) return undefined;
  if (key === "file") return ok ? t("Sila's ledger records this very file", "يسجّل سجل صلة هذا الملف بعينه", "Реестр Sila содержит запись именно об этом файле") : t("The ledger doesn't record this file", "لا يسجّل السجل هذا الملف", "Реестр не содержит записи об этом файле");
  if (key === "event") return ok ? t("The event's content gives its hash", "محتوى الحدث يعطي بصمته", "Содержание события даёт его хеш") : t("The event's content doesn't give its hash", "محتوى الحدث لا يعطي بصمته", "Содержание события не даёт его хеш");
  if (key === "batch") return ok ? t(`The Merkle path leads to batch ${b.batch.n}'s root`, `مسار ميركل يقود إلى جذر الدفعة ${b.batch.n}`, `Путь Меркла ведёт к корню пакета ${b.batch.n}`)
    : t(`The Merkle path doesn't lead to batch ${b.batch.n}'s root`, `مسار ميركل لا يقود إلى جذر الدفعة ${b.batch.n}`, `Путь Меркла не ведёт к корню пакета ${b.batch.n}`);
  if (ok && p.chain?.block !== undefined) return t(`The contract holds the root, anchored in block ${p.chain.block} on chain ${b.batch.anchor?.chainId}`, `يحفظ العقد الجذر، المثبّت في الكتلة ${p.chain.block} على السلسلة ${b.batch.anchor?.chainId}`, `Контракт хранит корень, закреплённый в блоке ${p.chain.block} в сети ${b.batch.anchor?.chainId}`);
  if (ok === null && !b.batch.anchor) return t("Not anchored yet", "لم يُثبّت بعد", "Пока не закреплено");
  return undefined;
}

/** A set found with some of its documents replaced since. */
export const setReplacedWords = (n: number): Tri => t(`Found. ${countOf("document", n).en} ${n > 1 ? "have" : "has"} a newer version`, `موجودة، ولـ${n} من مستنداتها إصدار أحدث`, `Найдено; более новая версия есть у документов: ${n}`);
/** Who made a set (its name as the reader's language gives it). */
export const setMadeByWords = (maker: string): Tri => t(`made by ${maker}`, `من إعداد ${maker}`, `сформирован: ${maker}`);
/** A document of a set replaced since, by which version and when. */
export const replacedByWords = (newer: { version: number; at: string }): Tri => t(`replaced by v${newer.version} on ${fmtDate(newer.at, "en")}`, `حلّ محله الإصدار ${newer.version} في ${fmtDate(newer.at, "ar")}`, `заменён версией v${newer.version} ${ruDay(newer.at)}`);
/** An eBL now on another platform (by its name where known). */
export const onPlatformWords = (platform?: string): Tri => t(`On ${platform ?? "another platform"}`, `على ${platform ?? "منصة أخرى"}`, `На ${platform ?? "другой платформе"}`);
