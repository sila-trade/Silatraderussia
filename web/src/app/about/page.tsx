"use client";
import { Languages, Puzzle, ShieldCheck } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";

/** Company: about Sila. What it builds, its mission and vision (the business plan), and how it works. */
export default function About() {
  const tx = useTx();
  const ways = [
    { icon: Puzzle, title: tx("We complement existing systems", "Дополняем действующие системы"),
      line: tx("Sila passes verified documents and data to the systems of customs, the agencies and the banks, and does not replace them.", "Sila передает проверенные документы и данные системам таможни, ведомств и банков и не заменяет их.") },
    { icon: ShieldCheck, title: tx("Decisions stay with their owners", "Решения принимают те, кому они принадлежат"),
      line: tx("Customs, the controlling bodies and the banks decide in their own systems, and Sila records each decision with its reference.", "Таможня, контролирующие органы и банки принимают решения в своих системах, а Sila фиксирует каждое решение с реквизитами.") },
    { icon: Languages, title: tx("Russian and English", "Русский и английский"),
      line: tx("The platform, its notices and e-mails in Russian and English, for parties to the deal from any country.", "Платформа, уведомления и письма на русском и английском языках для участников сделки из любой страны.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("About Sila", "О Sila")}
        sub={tx("Sila builds one digital environment for foreign trade, where the state and business work on the same verified data. The name means connection: the platform connects every party to the deal, from the supplier abroad to customs and the banks.",
          "Sila создает единую цифровую среду внешней торговли, в которой государство и бизнес работают с одними проверенными данными. Название означает «связь»: платформа связывает всех участников сделки, от иностранного поставщика до таможни и банков.")} />
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="border-t-2 border-sea-600 pt-6">
            <h2 className="hx-3 text-fg">{tx("Mission", "Миссия")}</h2>
            <p className="mt-4 text-[20px] leading-snug text-fg sm:text-[24px]">{tx("To make foreign trade transparent before the goods arrive.", "Сделать внешнюю торговлю прозрачной до прибытия товаров.")}</p>
          </div>
          <div className="border-t-2 border-sea-600 pt-6">
            <h2 className="hx-3 text-fg">{tx("Vision", "Видение")}</h2>
            <p className="mt-4 text-[20px] leading-snug text-fg sm:text-[24px]">{tx("The state and business working in one digital environment, from the contract to release and payment.", "Государство и бизнес работают в единой цифровой среде, от контракта до выпуска товаров и оплаты.")}</p>
          </div>
        </div>
      </section>
      <Section title={tx("How we work", "Как мы работаем")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {ways.map((w) => <Card key={w.title} icon={w.icon} title={w.title}>{w.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("Tell us about your shipments", "Расскажите о ваших поставках")} sub={tx("We reply in Russian and English.", "Мы отвечаем на русском и английском языках.")} />
    </SitePage>
  );
}
