"use client";
import { CtaBand, PageHero, Section, SitePage, Stepper, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/** Platform: bills of lading issued in the file and passed on by signature. */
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
      <CtaBand title={tx("Issue your bills of lading in the file", "Выдавайте коносаменты в досье поставки")} sub={tx("From the draft to the delivery order, in one shared file.", "От проекта до деливери-ордера — в одном общем досье.")}
        primary={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
