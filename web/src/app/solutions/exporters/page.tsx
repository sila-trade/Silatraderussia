"use client";
import { Anchor, BadgeCheck, FileCheck2, Link2, ListChecks, PenLine } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: exporters and suppliers. */
export default function Exporters() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Get your documents right the first time", "أرسلوا مستنداتكم صحيحة من المرة الأولى", "Правильные документы с первого раза")}
      sub={tx("Your buyer requests your documents through Sila: you see what the destination requires, submit through a secure link, and each document is checked as you send it.",
        "يطلب مشتريكم مستنداتكم عبر صلة: ترون ما يتطلبه بلد الوصول، وتقدّمونها عبر رابط آمن، ويُفحص كل مستند فور إرساله.", "Покупатель запрашивает ваши документы через Sila: вы видите требования страны назначения, подаёте документы по защищённой ссылке, и каждый документ проверяется при отправке.")}
      action={{ href: "/contact/#exporters", label: tx("Talk to us", "تواصلوا معنا", "Связаться с нами") }}
      items={[
        { icon: Link2, title: tx("No account to start", "ابدأوا دون حساب", "Учётная запись для начала не нужна"), line: tx("Your first request opens from a secure link in the e-mail.", "يصلكم طلبكم الأول برابط آمن عبر البريد الإلكتروني.", "Первый запрос открывается по защищённой ссылке из письма.") },
        { icon: ListChecks, title: tx("What the destination requires", "ما يتطلبه بلد الوصول", "Требования страны назначения"), line: tx("Each request lists the documents, what they must show and who signs or legalises them.", "يسرد كل طلب المستندات وما يجب أن تتضمنه ومن يوقّعها أو يصدّقها.", "В каждом запросе указаны документы, их обязательное содержание и кто их подписывает или легализует.") },
        { icon: FileCheck2, title: tx("Checked as you submit", "مستندات تُفحص عند التقديم", "Проверка при подаче"), line: tx("A mismatch comes back to you before the goods ship.", "يُبلَّغ إليكم أي اختلاف قبل شحن البضاعة.", "Несоответствие возвращается к вам до отгрузки товаров.") },
        { icon: PenLine, title: tx("Signed at the source", "موقّعة من المصدر", "Подписано у источника"), line: tx("Your signatory signs each document, and buyers and banks can verify it.", "يوقّع المفوض لديكم كل مستند، ويستطيع المشترون والبنوك التحقق منه.", "Ваш подписант подписывает каждый документ, а покупатели и банки могут проверить его подлинность.") },
        { icon: Anchor, title: tx("eBLs and bank documents", "سندات الشحن الإلكترونية ومستندات البنوك", "Электронные коносаменты и документы для банка"), line: tx("Pass the eBL by signature, and give your bank one PDF it can verify.", "انقلوا سند الشحن الإلكتروني بالتوقيع، وقدّموا لبنككم ملف PDF واحداً يتحقق منه.", "Передавайте электронный коносамент подписью и предоставляйте банку один PDF-файл, подлинность которого он может проверить.") },
        { icon: BadgeCheck, title: tx("Verified once", "توثيق مرة واحدة", "Однократная верификация"), line: tx("Your company is verified once, and every document carries its verified name.", "تُوثَّق شركتكم مرة واحدة، ويحمل كل مستند اسمها الموثّق.", "Ваша компания проходит верификацию один раз, и каждый документ несёт её подтверждённое наименование.") },
      ]}
      end={{ title: tx("Prepare your next shipment", "جهّز شحنتكم القادمة", "Подготовьте следующую поставку"), sub: tx("Ask your buyer to request your documents through Sila.", "اطلبوا من مشتريكم أن يطلب مستنداتكم عبر صلة.", "Попросите покупателя запросить ваши документы через Sila.") }} />
  );
}
