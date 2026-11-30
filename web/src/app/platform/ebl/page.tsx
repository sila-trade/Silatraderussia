"use client";
import { ArrowLeftRight, Ship } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, Stepper, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/** Platform: bills of lading issued in the file, passed on by signature, exchanged with other platforms. */
export default function Ebl() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero
        title={tx("Bills of lading, issued and handed over in the file", "Коносаменты выдаются и передаются в досье поставки")}
        sub={tx("The shipping line or forwarder issues the bill of lading from the shipment file, title passes by signature, and the delivery order comes back to the same file.", "Судоходная линия или экспедитор выдает коносамент из досье поставки, права на груз переходят по электронной подписи, а деливери-ордер поступает в то же досье.")}
        visual={<ScreenMini scene="ebl" />} />
      <Section tone="white" title={tx("How it works", "Как это работает")}>
        <Stepper items={[
          { title: tx("Drafted from the file", "Проект составляется по данным досье"), body: tx("The supplier approves the draft before anything is issued.", "Поставщик согласовывает проект до выдачи документа.") },
          { title: tx("Issued as the deal needs", "Выдается в форме, которую требует сделка"), body: tx("An eBL, a sea waybill or paper.", "Электронный коносамент, морская накладная или бумажный коносамент.") },
          { title: tx("Title passes by signature", "Права на груз переходят по подписи"), body: tx("The file always shows who holds it.", "Досье всегда показывает держателя.") },
          { title: tx("Surrendered for delivery", "Предъявляется для выдачи груза"), body: tx("The agent issues the delivery order into the same file.", "Агент выдает деливери-ордер в том же досье.") },
        ]} />
      </Section>
      <Section title={tx("Works with other eBL platforms", "Работает с другими платформами электронных коносаментов")}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card icon={ArrowLeftRight} title={tx("Sent and received over DCSA's standard", "Передача и получение по стандарту DCSA")}>{tx("The holder can send an eBL to another platform, or receive one from it, with title moving with it.", "Держатель может передать электронный коносамент на другую платформу или получить его оттуда, и права на груз переходят вместе с ним.")}</Card>
          <Card icon={Ship} title={tx("Issued from the carrier's own system", "Выдача из собственной системы перевозчика")}>{tx("A carrier can issue into Sila and receive the surrender over DCSA's APIs.", "Перевозчик может выдать коносамент в Sila и принять его к погашению через API DCSA.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Issue your bills of lading in the file", "Выдавайте коносаменты в досье поставки")} sub={tx("From the draft to the delivery order, in one shared file.", "От проекта до деливери-ордера — в одном общем досье.")}
        primary={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
