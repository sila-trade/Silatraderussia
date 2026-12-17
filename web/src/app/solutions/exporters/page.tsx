"use client";
import { Anchor, BadgeCheck, FileCheck2, Link2, ListChecks, PenLine } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: exporters and suppliers. */
export default function Exporters() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Your documents, checked before you ship", "Ваши документы проверены до отгрузки")}
      sub={tx("Your buyer requests your documents through Sila: you see what the destination requires, submit through a secure link, and each document is checked as you send it.", "Покупатель запрашивает ваши документы через Sila: вы видите требования страны назначения, подаете документы по защищенной ссылке, и каждый документ проверяется при отправке.")}
      action={{ href: "/contact/#exporters", label: tx("Talk to us", "Связаться с нами") }}
      items={[
        { icon: Link2, title: tx("No account to start", "Учетная запись для начала не нужна"), line: tx("Your first request opens from a secure link in the e-mail.", "Первый запрос открывается по защищенной ссылке из письма.") },
        { icon: ListChecks, title: tx("What the destination requires", "Требования страны назначения"), line: tx("Each request lists the documents, what they must show and who signs or legalises them.", "В каждом запросе указаны документы, их обязательное содержание и кто их подписывает или легализует.") },
        { icon: FileCheck2, title: tx("Checked as you submit", "Проверка при подаче"), line: tx("A mismatch comes back to you before the goods ship.", "Несоответствие возвращается к вам до отгрузки товаров.") },
        { icon: PenLine, title: tx("Signed at the source", "Подпись отправителя"), line: tx("Your signatory signs each document, and buyers and banks can verify it.", "Ваш подписант подписывает каждый документ, а покупатели и банки могут проверить его подлинность.") },
        { icon: Anchor, title: tx("eBLs and bank documents", "Электронные коносаменты и документы для банка"), line: tx("Pass the eBL by signature, and give your bank one PDF it can verify.", "Передавайте электронный коносамент электронной подписью и предоставляйте банку один PDF-файл, подлинность которого он может проверить.") },
        { icon: BadgeCheck, title: tx("Verified once", "Проверка компании — один раз"), line: tx("Your company is verified once, and every document carries its verified name.", "Вашу компанию проверяют один раз, и на каждом документе стоит ее подтвержденное наименование.") },
      ]}
      end={{ title: tx("Prepare your next shipment", "Подготовьте следующую поставку"), sub: tx("Ask your buyer to request your documents through Sila.", "Попросите покупателя запросить ваши документы через Sila.") }} />
  );
}
