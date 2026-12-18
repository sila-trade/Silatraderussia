"use client";
import { Building2, Database, Gift, Landmark, Puzzle, ServerCog, Store } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";

/**
 * Company: about Sila, on the logic of the group's own about page (the name, the mission and the goal, why, what it
 * gives each side, how it works), in the business plan's words (deck/build_plan_ru.py: the summary's problem, value and
 * goal; the import figure is the FTS's, Kommersant, 11 February 2026). The owner, 17 December: "About Sila is rubbish".
 */
export default function About() {
  const tx = useTx();
  const gives = [
    { icon: Store, title: tx("Business", "Бизнесу"),
      line: tx("Fast release, fewer requests and extra payments, and documents customs and the banks trust.", "Быстрый выпуск, меньше запросов и доначислений и документы, которым доверяют таможня и банки.") },
    { icon: Building2, title: tx("The state", "Государству"),
      line: tx("More payments to the budget, control before the goods arrive and analytics for planning and trade policy, at no cost to the budget.", "Больше платежей в бюджет, контроль до прибытия товаров и аналитика для планирования и торговой политики, без расходов бюджета.") },
    { icon: Landmark, title: tx("Banks", "Банкам"),
      line: tx("Verified documents under credits and collections, and every import payment matched with the import.", "Проверенные документы по аккредитивам и инкассо и оплата за импорт, подтвержденная ввозом.") },
  ];
  const ways = [
    { icon: Gift, title: tx("Value first", "Сначала польза"),
      line: tx("Every party gets value from Sila before it changes anything or pays.", "Каждый участник получает пользу от Sila до того, как что-либо меняет или платит.") },
    { icon: Puzzle, title: tx("Alongside existing systems", "Вместе с действующими системами"),
      line: tx("Sila passes verified documents and data to the systems of customs, the agencies and the banks, and does not replace them.", "Sila передает проверенные документы и данные системам таможни, ведомств и банков и не заменяет их.") },
    { icon: Database, title: tx("Verified data from every shipment", "Проверенные данные по каждой поставке"),
      line: tx("Every action is recorded in the file's history, and the data stays for analytics.", "Каждое действие фиксируется в истории досье, а данные остаются для аналитики.") },
    { icon: ServerCog, title: tx("Data in Russia", "Данные в России"),
      line: tx("Personal data is stored on servers in Russia, as Federal Law No. 152-FZ requires.", "Персональные данные хранятся на серверах в России, как требует Федеральный закон № 152-ФЗ.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("About Sila", "О Sila")}
        sub={tx("Sila means connection. We are building the digital ecosystem of foreign trade, where business, banks and the state work with the same verified data.",
          "Sila означает «связь». Мы строим цифровую экосистему внешней торговли, в которой бизнес, банки и государство работают с одними проверенными данными.")} />
      <Section tone="white">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-14">
          <div>
            <h2 className="hx-2 text-fg">{tx("Mission", "Миссия")}</h2>
            <p className="mt-3 text-body text-muted">{tx("To connect companies, customs brokers, banks and customs around every shipment, so that goods are cleared on signed and verified documents.",
              "Связать компании, таможенных представителей, банки и таможню вокруг каждой поставки, чтобы товары проходили оформление по подписанным и проверенным документам.")}</p>
          </div>
          <div>
            <h2 className="hx-2 text-fg">{tx("Goal", "Цель")}</h2>
            <p className="mt-3 text-body text-muted">{tx("One digital environment for foreign trade, where business and the state work with the same data.",
              "Единая цифровая среда внешней торговли, в которой бизнес и государство работают с одними данными.")}</p>
          </div>
        </div>
      </Section>
      <Section title={tx("Why", "Зачем")}>
        <p className="max-w-3xl text-body text-muted">{tx("Russia imports about 23.2 trillion roubles of goods a year, and the documents for them travel as copies by email and messenger. Customs sees them only at the declaration, an in-depth check of value and origin often comes only after release, and business loses time and money on delays and repeated requests.",
          "Импорт России составляет около 23,2 трлн рублей в год, а документы к нему ходят копиями по почте и в мессенджерах. Таможня видит их только при декларировании, углубленная проверка стоимости и происхождения часто проходит уже после выпуска, а бизнес теряет время и деньги на простоях и повторных запросах.")}</p>
      </Section>
      <Section tone="white" title={tx("What Sila gives", "Что дает Sila")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {gives.map((g) => <Card key={g.title} icon={g.icon} title={g.title}>{g.line}</Card>)}
        </div>
      </Section>
      <Section title={tx("How we work", "Как мы работаем")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ways.map((w) => <Card key={w.title} icon={w.icon} title={w.title}>{w.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("Tell us about your shipments", "Расскажите о ваших поставках")} sub={tx("We reply in Russian and English.", "Мы отвечаем на русском и английском языках.")} />
    </SitePage>
  );
}
