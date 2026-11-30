"use client";
import { BadgeCheck, Eye, FileScan, KeyRound, Lock, Radar, ScrollText, Server, UserCheck } from "lucide-react";
import { Callout, Card, CtaBand, PageHero, Section, SitePage, Stepper, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: security and trust. The record no one can rewrite (fingerprints, a hash-chained history, batches anchored to
 * a public blockchain), and the controls around it (docs/compliance/isms/soa.md: only what is in place). Never a
 * certificate Sila doesn't hold: the hosting's audits are its providers' (Render, Neon), named as theirs.
 */
export default function Security() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero
        title={tx("Trade records no one can rewrite", "Торговые записи, которые никто не может переписать")}
        sub={tx("Every document and every step on a shipment is permanent and provable: no one, Sila included, can alter or remove it without it showing.", "Каждый документ и каждый шаг поставки сохраняются навсегда, и их подлинность можно доказать: никто, включая саму Sila, не может изменить или удалить их незаметно.")}
        visual={<ScreenMini scene="history" />} />
      <Section tone="white" title={tx("How the record holds", "Как сохраняется запись")}>
        <Stepper items={[
          { title: tx("Fingerprinted when signed", "Цифровой отпечаток при подписании"), body: tx("Change one character and it no longer matches.", "Измените один символ — и отпечаток перестанет совпадать.") },
          { title: tx("Chained, step by step", "Цепочка шаг за шагом"), body: tx("Each step carries the fingerprint of the one before, so none can be removed unseen.", "Каждый шаг содержит отпечаток предыдущего, поэтому ни один нельзя удалить незаметно.") },
          { title: tx("Anchored to a public blockchain", "Закрепление в публичном блокчейне"), body: tx("Only fingerprints go on the chain, never trade data.", "В блокчейн попадают только отпечатки, никогда не торговые данные.") },
          { title: tx("Provable by anyone", "Проверить может любой"), body: tx("On Sila Verify, without taking Sila's word for it.", "В сервисе проверки Sila, не полагаясь на слово самой Sila.") },
        ]} />
      </Section>
      <Section title={tx("Protection at every layer", "Защита на каждом уровне")}>
        <div className="mb-4">
          <Callout title={tx("Audited hosting", "Хостинг с аудитом")}>
            {tx("Sila runs on hosting independently audited to SOC 2 Type II and ISO/IEC 27001: Render for the application, Neon for the database. Sila's own ISO 27001 certification is in progress; its certificate will be published once held.", "Sila работает на хостинге, прошедшем независимый аудит по SOC 2 Type II и ISO/IEC 27001: Render для приложения и Neon для базы данных. Собственная сертификация Sila по ISO 27001 в процессе; сертификат будет опубликован после получения.")}
          </Callout>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={Lock} title={tx("Encrypted in transit and at rest", "Шифрование при передаче и хранении")}>{tx("TLS 1.2 or later on every connection, data encrypted where it is stored, and secrets sealed with AES-256.", "TLS 1.2 или выше на каждом соединении, шифрование данных в местах хранения и защита секретов по AES-256.")}</Card>
          <Card icon={KeyRound} title={tx("Secure sign-in", "Безопасный вход")}>{tx("Passkeys or a second factor, password policy, lockout after repeated failures, and sessions that time out.", "Ключи доступа (passkeys) или второй фактор, политика паролей, блокировка после повторных неудачных попыток и ограничение времени сеанса.")}</Card>
          <Card icon={FileScan} title={tx("Uploads screened", "Проверка загружаемых файлов")}>{tx("Only PDFs and images; files that carry scripts or embedded content are refused.", "Принимаются только PDF и изображения; файлы со скриптами или встроенным содержимым отклоняются.")}</Card>
          <Card icon={UserCheck} title={tx("Signed by the sender", "Подписано отправителем")}>{tx("Each document is signed by the sending company's authorised signatory.", "Каждый документ подписывает уполномоченный подписант компании-отправителя.")}</Card>
          <Card icon={BadgeCheck} title={tx("Companies verified", "Компании верифицированы")}>{tx("Registration, register entries and signatories checked before a company shows as verified.", "Регистрация, записи в реестрах и подписанты проверяются до того, как компания отмечается как верифицированная.")}</Card>
          <Card icon={Radar} title={tx("Suppliers screened", "Поставщики проходят проверку")}>{tx("Against sanctions lists every morning.", "По санкционным спискам каждое утро.")}</Card>
          <Card icon={Eye} title={tx("Only what is sent", "Только то, что отправлено")}>{tx("Each company sees its own shipments; customs sees only files sent to its post.", "Каждая компания видит свои поставки; таможня видит только досье, направленные на ее пост.")}</Card>
          <Card icon={ScrollText} title={tx("Every action logged", "Журнал всех действий")}>{tx("Who did what and when, including every time a file is opened.", "Кто, что и когда сделал, включая каждое открытие досье.")}</Card>
          <Card icon={Server} title={tx("Data residency", "Место хранения данных")}>{tx("Data is stored in accordance with regional data residency requirements.", "Данные хранятся в соответствии с региональными требованиями к месту хранения данных.")}</Card>
        </div>
        <div className="mt-4">
          <Callout title={tx("Recognised in law", "Юридическая сила")}>
            {tx("Electronic documents and signatures are recognised under Federal Law No. 63-FZ of 6 April 2011 on electronic signatures.", "Электронные документы и подписи признаются Федеральным законом от 06.04.2011 № 63-ФЗ «Об электронной подписи» и статьями 160 и 434 Гражданского кодекса РФ.")}
          </Callout>
        </div>
      </Section>
      <CtaBand title={tx("Questions from your security team?", "Вопросы от вашей службы безопасности?")} sub={tx("We walk them through encryption, signing, access and hosting.", "Мы подробно расскажем о шифровании, подписании, доступе и хостинге.")}
        primary={{ href: "/contact/#security", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
