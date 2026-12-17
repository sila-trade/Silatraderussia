"use client";
import { Compass, Globe, Handshake, Languages, Puzzle, ShieldCheck } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";

/** Company: about Sila, the ecosystem it builds, and how it works. */
export default function About() {
  const tx = useTx();
  const ways = [
    { icon: Puzzle, title: tx("Alongside existing systems", "Вместе с действующими системами"),
      line: tx("Sila passes verified documents and data to the systems of customs, the agencies and the banks, and does not replace them.", "Sila передает проверенные документы и данные системам таможни, ведомств и банков и не заменяет их.") },
    { icon: ShieldCheck, title: tx("Decisions stay with their owners", "Решения за теми, кому они принадлежат"),
      line: tx("Customs, the controlling bodies and the banks decide in their own systems, and Sila records each decision with its reference.", "Таможня, контролирующие органы и банки принимают решения в своих системах, а Sila фиксирует каждое решение с реквизитами.") },
    { icon: Compass, title: tx("A record of every action", "Запись каждого действия"),
      line: tx("Every action is recorded in the consignment's history, and significant acts are signed.", "Каждое действие фиксируется в истории партии, а значимые действия подписываются.") },
    { icon: Globe, title: tx("Any route, any country", "Любой маршрут, любая страна"),
      line: tx("By sea, rail, road and air, from any country.", "Морем, по железной дороге, автомобилем и самолетом, из любой страны.") },
    { icon: Handshake, title: tx("Partners", "Партнеры"),
      line: tx("Sila works with carriers, eBL platforms and chambers of commerce.", "Sila работает с перевозчиками, платформами электронных коносаментов и торгово-промышленными палатами.") },
    { icon: Languages, title: tx("Russian and English", "Русский и английский"),
      line: tx("Every screen, notice and e-mail in both languages.", "Все экраны, уведомления и письма на русском и английском языках.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("About Sila", "О Sila")}
        sub={tx("Sila builds the ecosystem for foreign trade and customs, where every party to a deal, from the supplier abroad to customs and the banks, works on the same verified data. The name means connection.",
          "Sila создает экосистему внешней торговли и таможни, в которой все участники сделки, от иностранного поставщика до таможни и банков, работают с одними проверенными данными. Название означает «связь».")} />
      <Section tone="white" title={tx("How we work", "Как мы работаем")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ways.map((w) => <Card key={w.title} icon={w.icon} title={w.title}>{w.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("Tell us about your shipments", "Расскажите о ваших поставках")} sub={tx("We reply in Russian and English.", "Мы отвечаем на русском и английском языках.")} />
    </SitePage>
  );
}
