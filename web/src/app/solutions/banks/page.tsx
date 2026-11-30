"use client";
import { Anchor, FileStack, Landmark, Link2, MessageSquareText, Upload } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: banks. A bank has no workspace: the importer shares the file with it through a link. */
export default function Banks() {
  const tx = useTx();
  return (
    <SolutionPage scene="credit"
      title={tx("Trade documents you can trust before you pay", "Торговые документы, которым можно доверять до оплаты")}
      sub={tx("The importer sends you a credit's or a collection's documents as soon as they are signed: each from a verified sender, checked against the credit's terms, and impossible to alter unseen. Examination and payment stay with you.", "Импортер направляет вам документы по аккредитиву или инкассо сразу после их подписания: каждый — от верифицированного отправителя, сверенный с условиями аккредитива и защищенный от незаметных изменений. Проверка документов и платеж остаются за вами.")}
      action={{ href: "/contact/#banks", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents arrive by courier or as scans, days after shipment.", "Документы приходят курьером или в виде сканов через несколько дней после отгрузки."),
          tx("The importer sends them through a secure link as soon as they are signed.", "Импортер направляет их по защищенной ссылке сразу после подписания.")],
        [tx("A forged or altered document can look like any other.", "Поддельный или измененный документ может выглядеть как любой другой."),
          tx("Each document is signed by its sender and fingerprinted; a changed copy no longer matches.", "Каждый документ подписан отправителем и имеет цифровой отпечаток; измененная копия с ним уже не совпадает.")],
        [tx("The same invoice can be presented more than once.", "Один и тот же инвойс может быть представлен несколько раз."),
          tx("Sila flags an invoice number already used on another shipment file.", "Sila отмечает номер инвойса, уже использованный в другом файле поставки.")],
        [tx("Checks on the beneficiary rest on what the applicant provides.", "Проверка бенефициара опирается на то, что предоставляет приказодатель."),
          tx("Each supplier is verified at its registry, signatory and bank account, and screened against sanctions lists every day.", "Каждый поставщик верифицируется по торговому реестру, подписанту и банковскому счету и ежедневно проверяется по санкционным спискам.")],
        [tx("Discrepancies are found at examination.", "Расхождения обнаруживаются при проверке документов."),
          tx("Each document is checked against the credit's terms as it arrives, before presentation.", "Каждый документ при поступлении сверяется с условиями аккредитива, еще до представления.")],
      ]}
      items={[
        { icon: Link2, title: tx("Nothing to install", "Ничего не нужно устанавливать"), line: tx("A secure link to one shipment, open while the credit or collection runs.", "Защищенная ссылка на одну поставку, действующая, пока длится аккредитив или инкассо.") },
        { icon: Upload, title: tx("Upload what you issue", "Загружайте то, что выпускаете"), line: tx("The importer can ask you to upload the letter of credit through the same link.", "Импортер может попросить вас загрузить аккредитив по той же ссылке.") },
        { icon: FileStack, title: tx("One PDF to verify", "Один PDF для проверки"), line: tx("A document set with each document's fingerprint, verifiable by its reference.", "Комплект документов с цифровым отпечатком каждого, который можно проверить по его номеру.") },
        { icon: MessageSquareText, title: tx("Questions to the importer", "Вопросы импортеру"), line: tx("Through the same link, kept with the file.", "По той же ссылке, с сохранением в файле.") },
        { icon: Anchor, title: tx("Title in step with payment", "Право собственности синхронно с оплатой"), line: tx("The file shows who holds the eBL, or where the paper originals are.", "Файл показывает, кто держатель электронного коносамента или где находятся бумажные оригиналы.") },
        { icon: Landmark, title: tx("The examination stays yours", "Проверка документов остается за вами"), line: tx("Sila's check is for reference; you examine and pay in your own systems.", "Сверка Sila носит справочный характер; проверку и платеж вы проводите в своих системах.") },
      ]}
      end={{ title: tx("Receive your next shipment's documents through Sila", "Получайте документы по следующей поставке через Sila"), sub: tx("We show your trade finance team a shipment file.", "Мы покажем файл поставки вашему подразделению торгового финансирования.") }} />
  );
}
