import { lowerFirst, tidy, type Bi, ruOf, lowerFirstRu } from "../i18n";
import { releaseByImporterWords } from "./broker-words";
import { declarationCard } from "./declaration-card";
import { dutySaid } from "./filing";
import { onePage, pageNames, pageThings, type PageBlock, type PageStep } from "./page";
import { canRecordRelease, type Actor } from "./policy";
import type { Shipment, State } from "./types";
import { declarationOf, declStage, releaseOf } from "./engine";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// The broker's declaration sheet (broker/declaration/page.tsx) as data (page.ts): its three steps with where the
// declaration stands above them, what is still open, and the filing package. The sheet draws it; the walks read it at
// every step of every generated file, in both languages, with the page checks (text-props.ts saidTwiceOnPage, dayTwice).

/** The duty line in both languages (filing.ts dutySaid speaks one). */
const dutyBi = (st: State, s: Shipment): Bi | undefined => {
  const one = (lang: "en" | "ar") => dutySaid(st, s, { L: (x) => x[lang], tx: (en, ar) => (lang === "en" ? en : ar), lang });
  const en = one("en"), ar = one("ar");
  return en && ar ? { en, ar } : undefined;
};

/** The sheet's steps: approve and sign, file in the customs system, the release; each as the step list lays it out. */
export function declarationSteps(st: State, s: Shipment, a: Actor): PageStep[] {
  const c = declarationCard(st, s, a), d = declarationOf(s);
  // (a file recorded further along before Sila stopped at the approval: every step done; filed, the release is the step
  // in hand until the importer or the broker marks it)
  const order = ["draft", "approved"] as const, stateAt = declStage(s) === "not_ready" ? "draft" : declStage(s);
  const at = releaseOf(s) ? order.length + 1 : order.indexOf(stateAt as (typeof order)[number]) < 0 ? order.length : order.indexOf(stateAt as (typeof order)[number]);
  const state = (i: number): PageStep["state"] => (i < at ? "done" : i === at ? "current" : "later");
  const duty = dutyBi(st, s), hasCoo = s.checklist.some((i) => i.type === "COO");
  const who = (p?: string) => (p ? st.people[p]?.name : undefined);
  return [
    { key: "sign", name: b("Approve and sign", "الاعتماد والتوقيع", "Утверждение и подпись"), done: b("Approved and signed", "اعتُمد ووُقّع", "Утверждено и подписано"), state: state(0),
      hint: b("Sila fills it in from the checked documents. A licensed broker checks it and signs.", "تملؤه صلة من المستندات المفحوصة، ويراجعه مخلّص مرخّص ويوقّع.", "Sila заполняет ее по проверенным документам. Таможенный представитель проверяет и подписывает."),
      meta: d.approvedBy ? { who: who(d.approvedBy), at: d.approvedAt } : undefined,
      // (to a licensed broker, what holds the signing and what only flags; to a colleague without the licence, who signs)
      text: c.sign ? [c.sign.lead, ...c.sign.held, ...c.sign.flagged, ...(c.sign.orderFirst ? [c.sign.orderFirst] : [])] : c.unlicensed ? [c.unlicensed] : [] },
    { key: "file", name: b("File in the customs system", "التقديم في النظام الجمركي", "Подать в таможенной системе"), done: b("Filed in the customs system", "قُدّم في النظام الجمركي", "Подано в таможенной системе"), state: state(1),
      hint: b("Key the values below into the customs system and attach the filing package or each document on its own. Recording the temporary declaration number here is optional.",
        "أدخلوا القيم أدناه في النظام الجمركي وأرفقوا ملف التقديم أو كل مستند على حدة. وتسجيل رقم البيان المؤقت هنا اختياري.", "Введите значения ниже в таможенную систему и приложите пакет для подачи или каждый документ отдельно. Запись временного номера декларации здесь необязательна."),
      meta: d.tempNo ? { ref: d.tempNo, at: d.filedAt } : undefined,
      text: [
        b(`In the customs system, key the values below and attach the filing package.${duty ? tidy(` Sila's duty estimate: ${lowerFirst(duty.en)}.`) : ""}`,
          `في النظام الجمركي، أدخلوا القيم أدناه وأرفقوا ملف التقديم.${duty ? tidy(` تقدير صلة للرسوم: ${duty.ar}.`) : ""}`, `В таможенной системе введите значения ниже и приложите пакет для подачи.${duty ? tidy(` Оценка пошлины Sila: ${lowerFirstRu(ruOf(duty))}.`) : ""}`),
        // (the Ministry of Foreign Affairs' attestation is requested in the customs system itself, before the declaration
        // is created: Customs Instruction 24/2024, in force from 2 June 2024 under 28/2024; the broker holds the documents)
        hasCoo
          ? b("Before you create the declaration, send the invoice and the certificate of origin for the Ministry of Foreign Affairs' electronic attestation through the customs system, and attach the attested request to the declaration (Customs Instruction 24/2024).",
            "قبل إنشاء البيان، أرسلوا الفاتورة وشهادة المنشأ للتصديق الإلكتروني لدى وزارة الخارجية من خلال النظام الجمركي، وأرفقوا طلب التصديق المعتمد بالبيان (التعليمات الجمركية 24/2024).", "Перед созданием декларации направьте инвойс и сертификат о происхождении на электронную легализацию Министерства иностранных дел через таможенную систему и приложите легализованный запрос к декларации (Таможенная инструкция 24/2024).")
          : b("Before you create the declaration, send the invoice for the Ministry of Foreign Affairs' electronic attestation through the customs system, and attach the attested request to the declaration (Customs Instruction 24/2024).",
            "قبل إنشاء البيان، أرسلوا الفاتورة للتصديق الإلكتروني لدى وزارة الخارجية من خلال النظام الجمركي، وأرفقوا طلب التصديق المعتمد بالبيان (التعليمات الجمركية 24/2024).", "Перед созданием декларации направьте инвойс на электронную легализацию Министерства иностранных дел через таможенную систему и приложите легализованный запрос к декларации (Таможенная инструкция 24/2024)."),
      ] },
    // (the file stays open until the importer marks its goods released: the owner, 6 November; the day customs released
    // them, as recorded, a day, never a time)
    { key: "release", name: b("Released by customs", "إفراج الجمارك", "Выпущено таможней"), done: b("Released by customs", "أفرجت الجمارك عن البضاعة", "Выпущено таможней"), state: state(2),
      hint: releaseByImporterWords(),
      // (finished work in one line, who, when and the customs reference: manual run E1 again, the broker's sheet left
      // the reference out)
      meta: releaseOf(s) ? { who: st.orgs[releaseOf(s)!.org]?.short, at: releaseOf(s)!.on, ref: releaseOf(s)!.ref } : undefined,
      // (the broker's, while it waits: who marks it, as the hint says before it is the step in hand)
      text: canRecordRelease(st, a, s) || releaseOf(s) ? [] : [releaseByImporterWords()] },
  ];
}

/** The declaration sheet, block by block, as the person at the brokerage reads it. */
export function declarationSheetPage(st: State, s: Shipment, a: Actor): PageBlock[] {
  const c = declarationCard(st, s, a), open = c.data.toPrepare;
  // (the sheet draws these blocks' lines as they come from here, said once: page.ts onePage)
  return onePage([
    // (the declaration's card rides on its steps: the sheet draws the card the model carries, the walks read it with the page)
    { id: "the declaration's steps", shown: true, title: b("Steps", "الخطوات", "Шаги"), line: c.status, steps: declarationSteps(st, s, a), card: c },
    { id: "still open", shown: open.length > 0, title: b("Still open", "لم يكتمل بعد", "Еще не завершено"), line: c.open?.sub, rows: open.map((x) => ({ heading: x.reason, sentence: true as const })) },
    { id: "the filing package", shown: true, act: true, title: b("Filing package", "ملف التقديم", "Пакет для подачи"), line: c.package.sub,
      rows: c.notes.map((n) => ({ heading: n.label, line: n.found?.en ? n.found : undefined })) },
  ], pageNames(st, s), pageThings(s));
}
