"use client";
import { BellRing, Calculator, FolderOpen, History, KeyRound, ListChecks } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/** Platform: the shipment file. */
export default function ShipmentFiles() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero
        title={tx("Every document a shipment needs, in one file", "Все документы поставки в одном файле")}
        sub={tx("Open a shipment and Sila lists every document it requires, who provides each one and by when. Every party submits into the same file.", "Откройте поставку, и Sila перечислит все необходимые документы, кто предоставляет каждый из них и к какому сроку. Все участники подают документы в один и тот же файл.")}
        visual={<ScreenMini scene="documents" />} />
      <Section tone="white" title={tx("What's in a shipment file", "Что входит в файл поставки")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={ListChecks} title={tx("The checklist", "Перечень документов")}>{tx("Built from the goods' tariff lines, origin and terms; each item has an owner and a due date.", "Составляется по тарифным позициям товара, его происхождению и условиям поставки; у каждого пункта есть ответственный и срок.")}</Card>
          <Card icon={Calculator} title={tx("Duty and approvals, early", "Пошлины и разрешения заранее")}>{tx("The duty estimate and the agencies that release the goods, before they ship.", "Оценка пошлин и органы, выпускающие товар, — еще до отгрузки.")}</Card>
          <Card icon={BellRing} title={tx("Requests and reminders", "Запросы и напоминания")}>{tx("Each party gets a link to what it owes, and a reminder when it is due.", "Каждый участник получает ссылку на то, что он должен представить, и напоминание, когда подходит срок.")}</Card>
          <Card icon={KeyRound} title={tx("The importer decides who gets what", "Импортер решает, кто что получает")}>{tx("Documents reach the importer first, who sends each on to the parties that use it, by hand or automatically as it comes in.", "Документы сначала поступают импортеру, а он передает каждый тем участникам, которые с ним работают, — вручную или автоматически по мере поступления.")}</Card>
          <Card icon={FolderOpen} title={tx("Company papers from the account", "Документы компании из учетной записи")}>{tx("Given once at registration; every file reads them from there.", "Предоставляются один раз при регистрации; каждый файл берет их оттуда.")}</Card>
          <Card icon={History} title={tx("One timeline", "Единая хронология")}>{tx("Every submission, check and signature in order; nothing sent is overwritten.", "Все подачи, проверки и подписи по порядку; ничего из отправленного не перезаписывается.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Start your next import in Sila", "Начните следующий импорт в Sila")} sub={tx("We set up your first file with you.", "Мы вместе с вами настроим ваш первый файл.")}
        primary={{ href: "/contact/#importers", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
