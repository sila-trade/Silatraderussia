"use client";
import { FaqList } from "@/components/site/faq";
import { CtaBand, PageHero, Section, SitePage, SiteTabs, useTx } from "@/components/site/shell";
import { type Audience, FAQ } from "@/lib/faq";

/** Resources: questions and answers, tabbed by audience. */
export default function FaqPage() {
  const tx = useTx();
  const tabs: [Audience, string][] = [
    ["general", tx("Everyone", "للجميع", "Всем")],
    ["importers", tx("Importers", "المستوردون", "Импортёрам")],
    ["exporters", tx("Exporters", "المصدّرون", "Экспортёрам")],
    ["brokers", tx("Brokers", "المخلّصون", "Брокерам")],
    ["logistics", tx("Forwarders and agents", "وكلاء الشحن والوكلاء الملاحيون", "Экспедиторам и агентам")],
    ["banks", tx("Banks", "البنوك", "Банкам")],
    ["customs", tx("Customs", "الجمارك", "Таможне")],
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Questions and answers", "أسئلة وأجوبة", "Вопросы и ответы")}
        sub={tx("Answers about Sila for every party on a shipment file: what it does, what it doesn't, who sees what, and what it costs.", "أجوبة عن صلة لكل أطراف ملف الشحنة: ما تفعله وما لا تفعله، ومن يطّلع على كل مستند، وكم تكلف.", "Ответы о Sila для каждого участника файла поставки: что платформа делает и чего не делает, кто что видит и сколько это стоит.")} />

      <Section tone="white">
        <SiteTabs label={tx("Questions by audience", "الأسئلة حسب الفئة", "Вопросы по категориям")} items={tabs.map(([a, label]) => {
          const items = FAQ.filter((f) => f.for.includes(a));
          return { id: a, label, count: items.length, panel: <div className="max-w-[52rem]"><FaqList items={items} /></div> };
        })} />
      </Section>

      <CtaBand title={tx("Didn't find your question?", "لم تجد سؤالكم؟", "Не нашли свой вопрос?")} sub={tx("Ask us directly. We reply in Arabic or English.", "اسألنا مباشرة، ونرد بالعربية أو الإنجليزية.", "Спросите нас напрямую. Мы отвечаем на арабском или английском языке.")} />
    </SitePage>
  );
}
