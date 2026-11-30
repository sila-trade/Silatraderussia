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
        title={tx("Bills of lading, issued and handed over in the file", "Коносаменты выпускаются и передаются в файле поставки")}
        sub={tx("The shipping line or forwarder issues the bill of lading from the shipment file, title passes by signature, and the delivery order comes back to the same file.", "Судоходная линия или экспедитор выпускает коносамент из файла поставки, право собственности переходит по подписи, а деливери-ордер возвращается в тот же файл.")}
        visual={<ScreenMini scene="ebl" />} />
      <Section tone="white" title={tx("How it works", "Как это работает")}>
        <Stepper items={[
          { title: tx("Drafted from the file", "Проект составляется по данным файла"), body: tx("The supplier approves the draft before anything is issued.", "Поставщик утверждает проект до выпуска документа.") },
          { title: tx("Issued as the deal needs", "Выпускается так, как требует сделка"), body: tx("An eBL, a sea waybill or paper.", "Электронный коносамент, морская накладная или бумажный коносамент.") },
          { title: tx("Title passes by signature", "Право собственности переходит по подписи"), body: tx("The file always shows who holds it.", "Файл всегда показывает, кто держатель.") },
          { title: tx("Surrendered for delivery", "Сдается для выдачи груза"), body: tx("The agent issues the delivery order into the same file.", "Агент выпускает деливери-ордер в тот же файл.") },
        ]} />
      </Section>
      <Section title={tx("Works with other eBL platforms", "Работает с другими платформами электронных коносаментов")}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card icon={ArrowLeftRight} title={tx("Sent and received over DCSA's standard", "Передача и получение по стандарту DCSA")}>{tx("The holder can send an eBL to another platform, or receive one from it, with title moving with it.", "Держатель может передать электронный коносамент на другую платформу или получить его оттуда, и право собственности переходит вместе с ним.")}</Card>
          <Card icon={Ship} title={tx("Issued from the carrier's own system", "Выпуск из собственной системы перевозчика")}>{tx("A carrier can issue into Sila and receive the surrender over DCSA's APIs.", "Перевозчик может выпустить коносамент в Sila и получить его погашение через API DCSA.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Issue your bills of lading in the file", "Выпускайте коносаменты в файле поставки")} sub={tx("From the draft to the delivery order, in one shared file.", "От проекта до деливери-ордера — в одном общем файле.")}
        primary={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
