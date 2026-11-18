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
        title={tx("Every document a shipment needs, in one file", "كل مستند تحتاجه الشحنة، في ملف واحد", "Все документы поставки в одном файле")}
        sub={tx("Open a shipment and Sila lists every document it requires, who provides each one and by when. Every party submits into the same file.", "افتحوا شحنة فتعرض صلة كل مستند تتطلبه، ومن يقدّمه، وموعده، ويقدّم كل طرف مستنداته في الملف نفسه.", "Откройте поставку, и Sila перечислит все необходимые документы, кто предоставляет каждый из них и к какому сроку. Все участники подают документы в один и тот же файл.")}
        visual={<ScreenMini scene="documents" />} />
      <Section tone="white" title={tx("What's in a shipment file", "محتويات ملف الشحنة", "Что входит в файл поставки")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={ListChecks} title={tx("The checklist", "قائمة المستندات", "Перечень документов")}>{tx("Built from the goods' tariff lines, origin and terms; each item has an owner and a due date.", "تُبنى من بنود التعرفة والمنشأ وشروط التسليم، ولكل مستند مسؤول وموعد.", "Составляется по тарифным позициям товара, его происхождению и условиям поставки; у каждого пункта есть ответственный и срок.")}</Card>
          <Card icon={Calculator} title={tx("Duty and approvals, early", "الرسوم والموافقات مبكراً", "Пошлины и разрешения заранее")}>{tx("The duty estimate and the agencies that release the goods, before they ship.", "تقدير الرسوم والجهات التي تُفرج عن البضاعة، قبل شحنها.", "Оценка пошлин и органы, выпускающие товар, — ещё до отгрузки.")}</Card>
          <Card icon={BellRing} title={tx("Requests and reminders", "طلبات وتذكيرات", "Запросы и напоминания")}>{tx("Each party gets a link to what it owes, and a reminder when it is due.", "يتلقى كل طرف رابطاً بما هو مطلوب منه، وتذكيراً حين يحل موعده.", "Каждый участник получает ссылку на то, что он должен представить, и напоминание, когда подходит срок.")}</Card>
          <Card icon={KeyRound} title={tx("The importer decides who gets what", "المستورد يقرّر من يتسلّم كل مستند", "Импортёр решает, кто что получает")}>{tx("Documents reach the importer first, who sends each on to the parties that use it, by hand or automatically as it comes in.", "تصل المستندات إلى المستورد أولاً، فيرسل كلاً منها إلى الأطراف التي تستخدمه، يدوياً أو تلقائياً عند وصوله.", "Документы сначала поступают импортёру, а он передаёт каждый тем участникам, которые с ним работают, — вручную или автоматически по мере поступления.")}</Card>
          <Card icon={FolderOpen} title={tx("Company papers from the account", "أوراق الشركة من حسابها", "Документы компании из учётной записи")}>{tx("Given once at registration; every file reads them from there.", "تُقدَّم مرة واحدة عند التسجيل، وتستخدمها كل الملفات من الحساب.", "Предоставляются один раз при регистрации; каждый файл берёт их оттуда.")}</Card>
          <Card icon={History} title={tx("One timeline", "سجل زمني واحد", "Единая хронология")}>{tx("Every submission, check and signature in order; nothing sent is overwritten.", "كل تقديم وفحص وتوقيع بترتيبه، ولا يُستبدل ما أُرسل.", "Все подачи, проверки и подписи по порядку; ничего из отправленного не перезаписывается.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("Start your next import in Sila", "ابدأوا شحنتكم القادمة في صلة", "Начните следующий импорт в Sila")} sub={tx("We set up your first file with you.", "نجهّز معكم ملفكم الأول.", "Мы вместе с вами настроим ваш первый файл.")}
        primary={{ href: "/contact/#importers", label: tx("Talk to us", "تواصلوا معنا", "Связаться с нами") }} />
    </SitePage>
  );
}
