import { type Bi, type Lang } from "../i18n";
import { atCustoms } from "./policy";
import { arrivalAhead, customsReview, customsSide, docOf, isDone, noticeDays, reachedCustomsAt, stage } from "./engine";
import { kybStatus } from "./kyb";
import { dutyAtStake, signalsOf } from "./signals";
import type { Shipment, Stage, State } from "./types";
import { HOME } from "./home";
import { homeDay } from "../format";
import { isCancelled } from "./stage";

// The integrity brief for the head of a post (07 §8.2): what the files shared with the post show, counted from the
// files themselves. The head's page counts the post's current files; each month Sila keeps the month's brief, counted
// from the files shared during it (`server/src/ops/briefs.ts`).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** The problems the checks catch, as the brief names them. */
export const PROBLEMS = {
  weights: b("Weights or packages disagree", "عدم تطابق الأوزان أو الطرود", "Вес или места не совпадают"),
  hs: b("HS code not in Kuwait's tariff, or goods prohibited", "رمز غير موجود في التعرفة الكويتية أو بضاعة ممنوعة", "Кода ТН ВЭД нет в ТН ВЭД ЕАЭС, или товары запрещены"),
  math: b("Invoice doesn't add up", "خطأ في حساب الفاتورة", "Суммы в инвойсе не сходятся"),
  consignee: b("Consignee isn't the licence holder", "المرسل إليه ليس صاحب الرخصة", "Грузополучатель не является владельцем лицензии"),
  duplicate: b("Documents reused from another file", "مستندات مكررة من ملف آخر", "Документы использованы повторно из другого досье"),
  declared: b("Documents differ from what the file declares", "مستندات تخالف ما يصرّح به الملف", "Документы отличаются от заявленного в досье"),
  origin: b("Origin disagrees, or a duty-free origin isn't backed", "منشأ غير متطابق أو منشأ معفى غير مُثبت", "Происхождение не совпадает, или беспошлинное происхождение не подтверждено"),
  export: b("Invoice under the export declaration", "فاتورة دون بيان التصدير", "Инвойс ниже экспортной декларации"),
  issuer: b("Sender not yet verified", "مرسل غير موثّق بعد", "Отправитель еще не проверен"),
} satisfies Record<string, Bi>;
export type Problem = keyof typeof PROBLEMS;

/** The signals on shared files, as the brief names them. */
export const SIGNALS = {
  valuation: b("Value well under the exports of the same goods to Russia", "قيمة دون صادرات السلع نفسها إلى روسيا", "Стоимость значительно ниже экспорта тех же товаров в Россию"),
  overvalue: b("Value far above the exports of the same goods to Russia", "قيمة تفوق كثيراً صادرات السلع نفسها إلى روسيا", "Стоимость значительно выше экспорта тех же товаров в Россию"),
  antidumping: b("Goods under a GCC anti-dumping duty", "بضاعة يشملها رسم خليجي لمكافحة الإغراق", "Товары под антидемпинговой пошлиной ССАГПЗ"),
  supplier: b("Supplier on a sanctions list or changed in its registry", "مورد في قائمة عقوبات أو تغيّر في سجله التجاري", "Поставщик в санкционном списке или изменен в реестре"),
  approval: b("Approval missing near arrival", "موافقة ناقصة قرب الوصول", "Нет разрешения незадолго до прибытия"),
  notice: b("Sent later than the post asks", "أُرسل متأخراً عمّا يطلبه المركز", "Отправлено позже, чем требует пост"),
  check: b("A check failed", "فحص لم ينجح", "Проверка не пройдена"),
} satisfies Record<string, Bi>;
export type SignalKind = keyof typeof SIGNALS;

export type BriefFigures = {
  /** files counted, and how many customs reviewed before arrival */
  files: number;
  reviewed: number;
  /** days between sharing and arrival, on average */
  noticeDays: number;
  /** files with each problem the checks caught, and the total */
  problems: Record<Problem, number>;
  caught: number;
  /** files carrying each signal */
  signals: Record<SignalKind, number>;
  /** duty at stake in dinars, and on how many files */
  stake: number;
  staked: number;
  /** files by country of origin, most first */
  origins: [string, number][];
  /** invoices on the files, and how many a verified exporter signed */
  invoices: number;
  signedByVerified: number;
  /** exporters whose verification is on hold */
  onHold: string[];
  /** files by stage */
  // (a file held by a body's ban counts with the problems: a check it failed)
  stages: Record<Exclude<Stage, "cancelled" | "held">, number>;
};

/** The brief's figures over the files given (shared with the post), as they stand now. */
export function briefOf(st: State, files: Shipment[], now: number): BriefFigures {
  // the notice customs had: from sharing to the arrival date, on the files whose arrival date is known
  const notice = files.map(noticeDays).filter((n): n is number => n !== undefined);
  // a problem the checks found (failed) before the file was declared, put right since or not; not a warning
  const flagged = (k: string) => files.filter((s) => !!s.caught?.[k] || s.checks.some((c) => c.key === k && c.state === "fail")).length;
  const problems = Object.fromEntries(Object.keys(PROBLEMS).map((k) => [k, flagged(k)])) as Record<Problem, number>;
  const all = files.map((s) => signalsOf(st, s, now));
  const kinds = all.map((x) => x.map((y) => y.key.replace(/-.*/, "")));
  const signals = Object.fromEntries(Object.keys(SIGNALS).map((k) => [k, kinds.filter((x) => x.includes(k)).length])) as Record<SignalKind, number>;
  const origins = Object.entries(files.reduce<Record<string, number>>((a, s) => ({ ...a, [s.origin.country]: (a[s.origin.country] ?? 0) + 1 }), {})).sort((a, c) => c[1] - a[1]);
  const invoices = files.map((s) => docOf(st, s, "INV")).filter((d) => !!d);
  const count = (x: Stage) => files.filter((s) => stage(s) === x).length;
  return {
    files: files.length,
    reviewed: files.filter((s) => customsReview(s)).length,
    noticeDays: Math.round(notice.reduce((a, x) => a + x, 0) / Math.max(1, notice.length)),
    problems, caught: Object.values(problems).reduce((a, n) => a + n, 0),
    signals,
    stake: all.reduce((a, x) => a + dutyAtStake(x), 0), staked: all.filter((x) => dutyAtStake(x) > 0).length,
    origins,
    invoices: invoices.length,
    // verified now: every check made and nothing found since (an exporter on hold doesn't count)
    signedByVerified: invoices.filter((d) => kybStatus(st.orgs[d.issuer]) === "verified").length,
    onHold: [...new Set(invoices.map((d) => d.issuer))].filter((id) => kybStatus(st.orgs[id]) === "hold"),
    stages: { collecting: count("collecting"), problems: count("problems") + count("held"), ready: count("ready"), declared: count("declared") },
  };
}

/** Shipments the trader shared with customs, for the posts given (need to know, 07 §4). */
export const sharedAt = (st: State, posts: string | string[]) => {
  const set = new Set(Array.isArray(posts) ? posts : [posts]);
  // (a file its importer cancelled leaves customs' desk: the owner, 31 October)
  return st.shipments.filter((s) => atCustoms(s) && !isCancelled(s) && set.has(s.post));
};

/**
 * A file on customs' pre-arrival desk: shared with it, not done (cancelled or released: engine.ts isDone), and its goods
 * not in yet (arriving today or later, or no arrival date yet). Once they are in it leaves the desk; look-up still finds
 * it. The server counts the same (core/projection.ts postCounts).
 */
export const isOpenForCustoms = (s: Shipment) => !isDone(s) && arrivalAhead(s.eta);

/** The month a moment falls in, at home, as YYYY-MM. */
export const monthOf = (at: string | number) => homeDay(at).slice(0, 7);
/** The month before the one given. */
export const monthBefore = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};
/** A month's name: "September 2026". */
export const monthName = (month: string, lang: Lang = "en") =>
  new Date(`${month}-15T00:00:00Z`).toLocaleDateString(HOME.locale[lang], { month: "long", year: "numeric", timeZone: "UTC" });

/** The files shared with the post during the month, in Kuwait time (not cancelled). */
export const sharedIn = (st: State, post: string, month: string) =>
  sharedAt(st, post).filter((s) => !isCancelled(s) && monthOf(reachedCustomsAt(s) ?? customsSide(s).sharedAt ?? s.createdAt) === month);
