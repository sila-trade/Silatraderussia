"use client";
import { Building2, Clock, Database, FileStack, Gift, Landmark, Puzzle, ScanLine, SearchCheck, Store } from "lucide-react";
import { Card, CtaBand, IconTile, PageHero, Section, SitePage, useTx } from "@/components/site/shell";

/**
 * Company: about Sila, on the logic of the group's own about page (the name, the mission and the goal, why, what it gives
 * each side, how it works), as the owner had it on the Russian site (17 December: "About Sila is rubbish"). The mission is
 * one statement, why is the problem in four plain facts, then what Sila gives and how it works (the owner, 22 December:
 * the stack of headed paragraphs was "unprofessional"; the language of the screens is no principle). It names no market
 * and talks no market strategy.
 */
export default function About() {
  const tx = useTx();
  const gives = [
    { icon: Store, title: tx("Business", "Бизнесу"),
      line: tx("Faster release, fewer queries and additional charges, and documents customs and the banks trust.", "Быстрый выпуск, меньше запросов и доначислений и документы, которым доверяют таможня и банки.") },
    { icon: Building2, title: tx("The state", "Государству"),
      line: tx("Control before the goods arrive, the customs payments due collected, and analytics for planning and trade policy.", "Контроль до прибытия товаров, полный сбор причитающихся таможенных платежей и аналитика для планирования и торговой политики.") },
    { icon: Landmark, title: tx("Banks", "Банкам"),
      line: tx("Verified documents under credits and collections, the day they are issued.", "Проверенные документы по аккредитивам и инкассо в день их выпуска.") },
  ];
  const ways = [
    { icon: Gift, title: tx("Value first", "Сначала польза"),
      line: tx("Every party gets value from Sila before it changes anything or pays.", "Каждый участник получает пользу от Sila до того, как что-либо меняет или платит.") },
    { icon: Puzzle, title: tx("Alongside existing systems", "Вместе с действующими системами"),
      line: tx("Sila works with the systems customs, the controlling bodies and the banks run, and does not replace them.", "Sila работает вместе с информационными системами таможни, контролирующих органов и банков и не заменяет их.") },
    { icon: Database, title: tx("Verified data from every shipment", "Проверенные данные по каждой поставке"),
      line: tx("Every action is recorded in the file's history, and legally binding acts are signed.", "Каждое действие фиксируется в истории досье, а юридически значимые действия подписываются.") },
  ];
  const why = [
    { icon: FileStack, title: tx("Copies, not documents", "Копии вместо документов"),
      line: tx("Trade documents still travel as copies by email and messaging apps.", "Документы внешней торговли по-прежнему ходят копиями по почте и в мессенджерах.") },
    { icon: ScanLine, title: tx("Seen only at declaration", "Видны только при декларировании"),
      line: tx("Customs sees them only with the declaration, as copies the declarant submits.", "Таможня видит их только с декларацией, копиями от декларанта.") },
    { icon: SearchCheck, title: tx("Checked after release", "Проверка после выпуска"),
      line: tx("Value and origin are often checked in depth only after the goods are released.", "Стоимость и происхождение часто углублённо проверяют уже после выпуска товара.") },
    { icon: Clock, title: tx("Time and money lost", "Потери времени и денег"),
      line: tx("Business pays for delays, storage and repeated requests.", "Бизнес платит за простои, хранение и повторные запросы.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("About Sila", "О Sila")}
        sub={tx("Sila means connection: every party to a trade deal on one verified file.",
          "Sila означает «связь»: все участники сделки в одном проверенном досье.")} />
      {/* the mission in one statement, the goal under it */}
      <Section tone="white">
        <p className="max-w-4xl text-[24px] font-semibold leading-[1.3] tracking-[-0.015em] text-fg sm:text-[34px] sm:leading-[1.25]">
          {tx("We connect everyone on a shipment around one verified file, so goods clear on signed documents checked before they arrive.",
            "Мы объединяем всех участников поставки вокруг одного проверенного досье, чтобы товар оформлялся по подписанным документам, проверенным до прибытия.")}
        </p>
        <p className="mt-5 max-w-2xl text-body text-muted sm:mt-6">
          {tx("Our goal is one digital environment for foreign trade, where business and the state work with the same data.",
            "Наша цель: единая цифровая среда внешней торговли, в которой бизнес и государство работают с одними данными.")}
        </p>
      </Section>
      {/* why: the problem in four plain facts */}
      <Section title={tx("Why Sila", "Зачем Sila")}>
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[rgb(11_29_59/0.08)] bg-[rgb(11_29_59/0.08)] shadow-card sm:grid-cols-2 lg:grid-cols-4">
          {why.map((w) => (
            <div key={w.title} className="bg-white p-5 sm:p-6">
              <IconTile icon={w.icon} size="sm" />
              <h3 className="mt-3 text-[15.5px] font-semibold leading-snug text-fg sm:mt-4 sm:text-title">{w.title}</h3>
              <p className="mt-1 text-small text-muted">{w.line}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section tone="white" title={tx("What Sila gives", "Что даёт Sila")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {gives.map((g) => <Card key={g.title} icon={g.icon} title={g.title}>{g.line}</Card>)}
        </div>
      </Section>
      <Section title={tx("How we work", "Как мы работаем")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {ways.map((w) => <Card key={w.title} icon={w.icon} title={w.title}>{w.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("Talk to us about your shipments", "Расскажите нам о своих поставках")} sub={tx("We walk you through Sila on your own shipments.", "Покажем Sila на ваших собственных поставках.")} />
    </SitePage>
  );
}
