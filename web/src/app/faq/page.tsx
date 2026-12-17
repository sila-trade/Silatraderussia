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
    ["brokers", tx("Customs brokers", "Таможенным представителям")],
    ["exporters", tx("Suppliers and carriers", "Поставщикам и перевозчикам")],
    ["banks", tx("Banks", "Банкам")],
    ["customs", tx("Customs", "Таможне")],
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Questions and answers", "Вопросы и ответы")}
        sub={tx("Short answers for every party to a deal and for customs.", "Короткие ответы для участников сделки и таможни.")} />

      <Section tone="white">
        <SiteTabs label={tx("Questions by audience", "Вопросы по категориям")} items={tabs.map(([a, label]) => {
          const items = FAQ.filter((f) => f.for.includes(a));
          return { id: a, label, count: items.length, panel: <div className="max-w-[52rem]"><FaqList items={items} /></div> };
        })} />
      </Section>

      <CtaBand title={tx("Didn't find your question?", "Не нашли свой вопрос?")} sub={tx("Ask us directly. We reply in Russian and English.", "Спросите нас напрямую. Мы отвечаем на русском и английском языках.")} />
    </SitePage>
  );
}
