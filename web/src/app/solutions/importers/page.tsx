"use client";
import { BellRing, FileCheck2, FileOutput, FileText, FolderLock, KeyRound } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: importers. */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="home-importer"
      title={tx("Every import's documents in one file", "Документы каждого импорта в одном досье")}
      sub={tx("Open a file for each shipment: Sila lists the documents it needs, collects them from your supplier and forwarder, and checks each one before the goods arrive.", "Откройте досье на каждую поставку: Sila перечислит нужные документы, соберет их у вашего поставщика и экспедитора и проверит каждый до прибытия товаров.")}
      action={{ href: "/contact/#importers", label: tx("Talk to us", "Связаться с нами") }}
      items={[
        { icon: FileText, title: tx("Documents from the goods", "Документы по товару"), line: tx("Pick the goods from the tariff; the documents, approvals and duty follow.", "Выберите товар по ТН ВЭД ЕАЭС — документы, разрешительные документы и пошлина определятся автоматически.") },
        { icon: BellRing, title: tx("Requests and reminders", "Запросы и напоминания"), line: tx("Each supplier and forwarder gets a link to what it owes, and a reminder when it is due.", "Каждый поставщик и экспедитор получает ссылку на то, что он должен представить, и напоминание, когда подходит срок.") },
        { icon: FileCheck2, title: tx("Checked as they arrive", "Проверка при поступлении"), line: tx("A missing document or a mismatch shows before the goods arrive, not at the port.", "Недостающий документ или несоответствие видны до прибытия товаров, а не в порту.") },
        { icon: KeyRound, title: tx("You decide who gets each document", "Вы решаете, кто получает каждый документ"), line: tx("Documents reach you first; you send each on to your broker, your bank or customs, or have each go automatically to the parties that use it.", "Документы сначала поступают вам; вы передаете каждый своему таможенному представителю, банку или таможне либо настраиваете автоматическую отправку тем, кто с ним работает.") },
        { icon: FolderLock, title: tx("Company papers given once", "Документы компании — один раз"), line: tx("Your state registration and signatory are given when you register, never per shipment.", "Сведения о государственной регистрации и подписанте указываются один раз при регистрации, а не для каждой поставки.") },
        { icon: FileOutput, title: tx("Your broker declares", "Декларирует ваш таможенный представитель"), line: tx("Your broker prepares the declaration from the same checked file.", "Ваш таможенный представитель готовит декларацию по тому же проверенному досье.") },
      ]}
      end={{ title: tx("Start with your next shipment", "Начните со следующей поставки"), sub: tx("We set up your first file with you.", "Мы вместе с вами откроем первое досье.") }} />
  );
}
