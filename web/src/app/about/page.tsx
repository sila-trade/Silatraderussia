"use client";
import { Compass, Globe2, Handshake, Languages, Puzzle, ShieldCheck } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";

/** Company: about Sila, and the principles behind it. */
export default function About() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero
        title={tx("About Sila", "О Sila")}
        sub={tx("Sila means connection. Companies, customs brokers, banks and customs work on each shipment on one platform, and goods clear on signed, checked documents.", "Sila означает «связь». На одной платформе компании, таможенные представители, банки и таможня работают с каждой поставкой, а товары оформляются по подписанным и проверенным документам.")} />
      <Section tone="white" title={tx("How we work", "Как мы работаем")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={Puzzle} title={tx("Alongside existing systems", "Вместе с действующими системами")}>{tx("Sila works with the systems customs and ports run, rather than replacing them.", "Sila работает вместе с системами таможни и портов, а не заменяет их.")}</Card>
          <Card icon={Compass} title={tx("A record of every action", "Запись каждого действия")}>{tx("Every action is recorded in the file's history; legally binding acts are signed.", "Каждое действие фиксируется в истории досье; юридически значимые действия подписываются.")}</Card>
          <Card icon={ShieldCheck} title={tx("Decisions stay with their owners", "Решения — за таможней и банками")}>{tx("Customs and banks decide in their own systems.", "Таможня и банки принимают решения в своих системах.")}</Card>
          <Card icon={Globe2} title={tx("Every mode, every origin", "Любой вид транспорта, любая страна происхождения")}>{tx("Sea, rail, road and air, from any origin.", "Морем, воздухом, автомобильным и железнодорожным транспортом, из любой страны.")}</Card>
          <Card icon={Handshake} title={tx("Partners", "Партнеры")}>{tx("Sila connects with carriers, eBL platforms and chambers of commerce.", "Sila работает с перевозчиками, платформами электронных коносаментов и торгово-промышленными палатами.")}</Card>
          <Card icon={Languages} title={tx("Russian and English", "Русский и английский")}>{tx("Every screen, notice and e-mail, in both.", "Все экраны, уведомления и письма — на русском и английском.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Talk to us about your shipments", "Расскажите нам о своих поставках")} sub={tx("We reply in Russian or English.", "Мы отвечаем на русском или английском языке.")} />
    </SitePage>
  );
}
