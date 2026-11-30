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
      title: tx("Every shipment in one place", "Все поставки в одном месте"),
      line: tx("Importers, exporters, forwarders and brokers work in the same shipment file instead of e-mail chains and WhatsApp, each seeing what it needs to do next.", "Импортеры, экспортеры, экспедиторы и таможенные представители работают в одном досье поставки вместо цепочек писем и WhatsApp, и каждый видит, что ему нужно сделать дальше.") },
    { scene: "documents", href: "/platform/checks/",
      title: tx("Documents collected and checked", "Документы собираются и проверяются"),
      line: tx("Sila knows which documents each shipment needs, requests each one from the company that issues it, and catches errors as they arrive, not at the port.", "Sila знает, какие документы нужны для каждой поставки, запрашивает каждый у компании, которая его выдает, и выявляет ошибки сразу при поступлении документа, а не в порту.") },
    { scene: "desk", href: "/solutions/brokers/",
      title: tx("Declarations from checked data", "Декларации на основе проверенных данных"),
      line: tx("Customs brokers declare from values already checked against the documents, with every client's files on one desk.", "Таможенные представители заявляют в декларации сведения, уже сверенные с документами, а досье всех их клиентов собраны на одном рабочем столе.") },
    { scene: "customs", href: "/solutions/government/",
      title: tx("Customs before arrival", "Таможня до прибытия товаров"),
      line: tx("Customs reviews verified documents days before the goods arrive, with the risks already ranked and the duty at stake shown. Every decision stays in the customs system.", "Таможня проверяет верифицированные документы за несколько дней до прибытия товаров: риски уже ранжированы, а возможный недобор пошлин указан. Каждое решение остается в таможенной системе.") },
    { scene: "ebl", href: "/platform/ebl/",
      title: tx("Electronic bills of lading and trade finance", "Электронные коносаменты и торговое финансирование"),
      line: tx("Ownership of the goods passes to the buyer by digital signature, with no paper originals to courier, and banks receive signed documents for letters of credit and collections through a secure link.", "Право собственности на товар переходит к покупателю по цифровой подписи, без бумажных оригиналов и курьеров, а банки получают подписанные документы по аккредитивам и инкассо через защищенную ссылку.") },
    { scene: "history", href: "/platform/security/",
      title: tx("Records no one can alter", "Записи, которые никто не может изменить"),
      line: tx("Every document and every step is anchored to a public blockchain: no one, Sila included, can change or delete it without it showing, and anyone can prove a document is genuine.", "Каждый документ и каждый шаг закрепляются в публичном блокчейне: никто, включая саму Sila, не может изменить или удалить их незаметно, и любой может доказать подлинность документа.") },
  ];

  return (
    <SitePage overlay>
      <FilmCurtain focus={{ desk: "50% 55%", phone: "50% 50%" }} label={tx("Continue to the site", "Перейти на сайт")}>
        {/* What Sila is */}
        <section className="mx-auto max-w-[1040px] px-5 pb-12 pt-24 sm:px-8 sm:pb-16 sm:pt-32">
          <h1 className="hx-display max-w-[44rem] text-fg">{tx("Trade and customs on one platform", "Торговля и таможня на одной платформе")}</h1>
          <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-fg/75 sm:text-[19px]">
            {tx("From the supplier's invoice to customs release: every document verified at its source, every party working from one file, and customs ready before the goods arrive.", "От инвойса поставщика до выпуска товаров: каждый документ подтвержден его источником, все участники работают в одном досье, а таможня видит его до прибытия товаров.")}
          </p>
          <div className="mt-8"><Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link></div>
        </section>

        {/* What it does, one capability at a time */}
        <div className="border-t border-line bg-white">
          <div className="mx-auto max-w-[1040px] divide-y divide-line px-5 sm:px-8">
            {capabilities.map((f) => (
              <section key={f.scene} className="reveal py-12 sm:py-16">
                <h2 className="hx-2 text-fg">{f.title}</h2>
                <p className="mt-3 max-w-3xl text-body text-muted">{f.line}</p>
                <ScreenMini scene={f.scene} className="mt-7 max-w-[760px]" />
                <ArrowLink href={f.href} className="mt-6" label={((w) => tx(w.en, w.ru))(learnMoreWords(f.title))}>{tx("Learn more", "Подробнее")}</ArrowLink>
              </section>
            ))}
          </div>
        </div>
      </FilmCurtain>
    </SitePage>
  );
}
