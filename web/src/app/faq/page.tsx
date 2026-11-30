"use client";
import { FaqList } from "@/components/site/faq";
import { CtaBand, PageHero, Section, SitePage, SiteTabs, useTx } from "@/components/site/shell";
import { type Audience, FAQ } from "@/lib/faq";

/** Resources: questions and answers, tabbed by audience. */
export default function FaqPage() {
  const tx = useTx();
  const tabs: [Audience, string][] = [
    ["general", tx("Everyone", "Всем")],
    ["importers", tx("Importers", "Импортерам")],
    ["exporters", tx("Exporters", "Экспортерам")],
    ["brokers", tx("Brokers", "Таможенным представителям")],
    ["logistics", tx("Forwarders and agents", "Экспедиторам и агентам")],
    ["banks", tx("Banks", "Банкам")],
    ["customs", tx("Customs", "Таможне")],
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Questions and answers", "Вопросы и ответы")}
        sub={tx("Answers about Sila for every party on a shipment file: what it does, what it doesn't, who sees what, and what it costs.", "Ответы о Sila для каждого участника досье поставки: что платформа делает и чего не делает, кто что видит и сколько это стоит.")} />

      <Section tone="white">
        <SiteTabs label={tx("Questions by audience", "Вопросы по категориям")} items={tabs.map(([a, label]) => {
          const items = FAQ.filter((f) => f.for.includes(a));
          return { id: a, label, count: items.length, panel: <div className="max-w-[52rem]"><FaqList items={items} /></div> };
        })} />
      </Section>

      <CtaBand title={tx("Didn't find your question?", "Не нашли свой вопрос?")} sub={tx("Ask us directly. We reply in Russian or English.", "Спросите нас напрямую. Мы отвечаем на русском или английском языке.")} />
    </SitePage>
  );
}
