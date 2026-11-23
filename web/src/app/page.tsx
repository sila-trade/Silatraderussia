"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FilmCurtain } from "@/components/film-intro";
import { ArrowLink, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { btnLg } from "@/components/ui";
import type { SceneId } from "@/lib/scenes";
import { learnMoreWords } from "@/lib/sila/site-words";

/**
 * The public home page. The sea film fills the first screen on its own and the site slides up over it
 * (components/film-intro): what Sila is in a line, then each capability, one at a time, with a small picture of the real
 * screen that shows it whole and a link to its page. The home page names no country: Russia appears on the pages where it is product fact.
 */
export default function Home() {
  const tx = useTx();

  /** what Sila does, capability by capability: a line, a screen that shows it whole, and its page */
  const capabilities: { scene: SceneId; href: string; title: string; line: string }[] = [
    { scene: "shipments", href: "/platform/shipment-files/",
      title: tx("Every shipment in one place", "كل الشحنات في مكان واحد", "Все поставки в одном месте"),
      line: tx("Importers, exporters, forwarders and brokers work in the same shipment file instead of e-mail chains and WhatsApp, each seeing what it needs to do next.",
        "يعمل المستوردون والمصدّرون ووكلاء الشحن والمخلّصون في ملف الشحنة نفسه بدلاً من تبادل الرسائل عبر البريد الإلكتروني وواتساب، ويرى كل منهم خطوته التالية.", "Импортёры, экспортёры, экспедиторы и брокеры работают в одном файле поставки вместо цепочек писем и WhatsApp, и каждый видит, что ему нужно сделать дальше.") },
    { scene: "documents", href: "/platform/checks/",
      title: tx("Documents collected and checked", "مستندات تُجمع وتُفحص", "Документы собираются и проверяются"),
      line: tx("Sila knows which documents each shipment needs, requests each one from the company that issues it, and catches errors as they arrive, not at the port.",
        "تعرف صلة المستندات التي تحتاجها كل شحنة، وتطلب كلاً منها من الشركة التي تصدره، وتكشف الأخطاء فور وصول كل مستند، لا في الميناء.", "Sila знает, какие документы нужны для каждой поставки, запрашивает каждый у компании, которая его выдаёт, и выявляет ошибки сразу при поступлении документа, а не в порту.") },
    { scene: "desk", href: "/solutions/brokers/",
      title: tx("Declarations from checked data", "بيانات جمركية من معلومات مفحوصة", "Декларации на основе проверенных данных"),
      line: tx("Customs brokers declare from values already checked against the documents, with every client's files on one desk.",
        "يُعدّ المخلّصون الجمركيون البيانات من قيم سبق مطابقتها مع المستندات، وتجتمع ملفات جميع عملائهم في مكتب واحد.", "Таможенные брокеры декларируют значения, уже сверенные с документами, а файлы всех их клиентов собраны на одном рабочем столе.") },
    { scene: "customs", href: "/solutions/government/",
      title: tx("Customs before arrival", "الجمارك قبل وصول البضاعة", "Таможня до прибытия товаров"),
      line: tx("Customs reviews verified documents days before the goods arrive, with the risks already ranked and the duty at stake shown. Every decision stays in the customs system.",
        "تراجع الجمارك مستندات موثّقة قبل وصول البضاعة بأيام، مع ترتيب المخاطر وبيان الرسوم المعرّضة للضياع، ويبقى كل قرار في النظام الجمركي.", "Таможня проверяет верифицированные документы за несколько дней до прибытия товаров: риски уже ранжированы, а сумма пошлин под риском указана. Каждое решение остаётся в таможенной системе.") },
    { scene: "ebl", href: "/platform/ebl/",
      title: tx("Electronic bills of lading and trade finance", "سندات الشحن الإلكترونية وتمويل التجارة", "Электронные коносаменты и торговое финансирование"),
      line: tx("Ownership of the goods passes to the buyer by digital signature, with no paper originals to courier, and banks receive signed documents for letters of credit and collections through a secure link.",
        "تنتقل ملكية البضاعة إلى المشتري بتوقيع رقمي دون أصول ورقية تُرسل بالبريد، وتتسلّم البنوك مستندات موقّعة للاعتمادات المستندية والتحصيل المستندي عبر رابط آمن.", "Право собственности на товар переходит к покупателю по цифровой подписи, без бумажных оригиналов и курьеров, а банки получают подписанные документы по аккредитивам и инкассо через защищённую ссылку.") },
    { scene: "history", href: "/platform/security/",
      title: tx("Records no one can alter", "سجلات لا يمكن لأحد تغييرها", "Записи, которые никто не может изменить"),
      line: tx("Every document and every step is anchored to a public blockchain: no one, Sila included, can change or delete it without it showing, and anyone can prove a document is genuine.",
        "يُثبَّت كل مستند وكل خطوة على سلسلة كتل عامة: لا يستطيع أحد، ولا صلة نفسها، تغييره أو حذفه دون أن يظهر ذلك، ويستطيع أي شخص إثبات أن المستند أصلي.", "Каждый документ и каждый шаг закрепляются в публичном блокчейне: никто, включая саму Sila, не может изменить или удалить их незаметно, и любой может доказать подлинность документа.") },
  ];

  return (
    <SitePage overlay>
      <FilmCurtain focus={{ desk: "50% 55%", phone: "50% 50%" }} label={tx("Continue to the site", "تابعوا إلى الموقع", "Перейти на сайт")}>
        {/* What Sila is */}
        <section className="mx-auto max-w-[1040px] px-5 pb-12 pt-24 sm:px-8 sm:pb-16 sm:pt-32">
          <h1 className="hx-display max-w-[44rem] text-fg">{tx("Trade and customs on one platform", "التجارة والجمارك على منصة واحدة", "Торговля и таможня на одной платформе")}</h1>
          <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-fg/75 sm:text-[19px]">
            {tx("From the supplier's invoice to customs release: every document verified at its source, every party working from one file, and customs ready before the goods arrive.",
              "من فاتورة المورد إلى الإفراج الجمركي: كل مستند موثّق من مصدره، وكل الأطراف تعمل على ملف واحد، والجمارك جاهزة قبل وصول البضاعة.", "От инвойса поставщика до таможенного выпуска: каждый документ подтверждён его источником, все участники работают в одном файле, а таможня готова до прибытия товаров.")}
          </p>
          <div className="mt-8"><Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "تواصلوا معنا", "Связаться с нами")}<ArrowRight className="size-4 rtl:-scale-x-100" /></Link></div>
        </section>

        {/* What it does, one capability at a time */}
        <div className="border-t border-line bg-white">
          <div className="mx-auto max-w-[1040px] divide-y divide-line px-5 sm:px-8">
            {capabilities.map((f) => (
              <section key={f.scene} className="reveal py-12 sm:py-16">
                <h2 className="hx-2 text-fg">{f.title}</h2>
                <p className="mt-3 max-w-3xl text-body text-muted">{f.line}</p>
                <ScreenMini scene={f.scene} className="mt-7 max-w-[760px]" />
                <ArrowLink href={f.href} className="mt-6" label={((w) => tx(w.en, w.ar, w.ru))(learnMoreWords(f.title))}>{tx("Learn more", "اعرفوا المزيد", "Подробнее")}</ArrowLink>
              </section>
            ))}
          </div>
        </div>
      </FilmCurtain>
    </SitePage>
  );
}
