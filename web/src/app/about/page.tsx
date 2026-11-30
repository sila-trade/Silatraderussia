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
        sub={tx("Sila means connection. It connects the companies, brokers, banks, customs and agencies around each shipment on one platform, so goods clear on signed, checked documents.", "Sila означает «связь». Платформа связывает компании, таможенных представителей, банки, таможню и государственные органы вокруг каждой поставки, чтобы товары проходили оформление на основе подписанных и проверенных документов.")} />
      <Section tone="white" title={tx("What we hold ourselves to", "Наши принципы")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={Puzzle} title={tx("Alongside existing systems", "Вместе с действующими системами")}>{tx("Sila works with the systems customs and ports run, rather than replacing them.", "Sila работает вместе с системами таможни и портов, а не заменяет их.")}</Card>
          <Card icon={Compass} title={tx("A record of every action", "Запись каждого действия")}>{tx("Every action is recorded in the file's history; legally binding acts are signed.", "Каждое действие фиксируется в истории досье; юридически значимые действия подписываются.")}</Card>
          <Card icon={ShieldCheck} title={tx("Decisions stay with their owners", "Решения остаются за теми, кто их принимает")}>{tx("Customs, the agencies and banks decide in their own systems.", "Таможня, государственные органы и банки принимают решения в своих собственных системах.")}</Card>
          <Card icon={Globe2} title={tx("Every mode, every origin", "Любой вид транспорта, любая страна происхождения")}>{tx("Sea, air and land, from any origin.", "Морем, воздухом, автомобильным и железнодорожным транспортом, из любой страны.")}</Card>
          <Card icon={Handshake} title={tx("Partners over rivals", "Партнерство вместо соперничества")}>{tx("We connect with carriers, eBL platforms and chambers rather than compete with them.", "Мы подключаемся к перевозчикам, платформам электронных коносаментов и торгово-промышленным палатам, а не конкурируем с ними.")}</Card>
          <Card icon={Languages} title={tx("Russian and English", "Русский язык")}>{tx("Every screen and notice works in both, equally.", "Каждый экран, уведомление и письмо платформы — на русском языке.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Talk to us about your shipments", "Расскажите нам о своих поставках")} sub={tx("We reply in Russian or English.", "Мы отвечаем на русском или английском языке.")} />
    </SitePage>
  );
}
