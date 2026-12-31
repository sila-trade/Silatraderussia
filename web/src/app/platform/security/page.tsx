"use client";
import { BadgeCheck, Building2, Eye, FileScan, Gavel, KeyRound, Landmark, Lock, Radar, ScrollText, ShieldCheck, UserCheck } from "lucide-react";
import { Card, CtaBand, IconTile, PageHero, Section, SitePage, Stepper, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: the record no one can rewrite, said as what it is worth (the owner, 21 December: "strengthen it"): evidence of
 * every document, signature and act on a shipment that holds in an audit, a dispute or a claim; how it holds (fingerprints,
 * a hash-chained history, batches anchored to a public distributed ledger); and the controls around it in one concise grid
 * (docs/compliance/isms/soa.md: only what is in place). The record proves who sent what and when; it never says a document
 * is genuine (the owner: authenticity is not Sila's angle). Never a certificate Sila doesn't hold: the hosting's audits
 * are its providers' (Render, Neon), named as theirs. Files are kept ten years after they close (the FAQ).
 */
export default function Security() {
  const tx = useTx();
  const layers = [
    { icon: Lock, title: tx("Encrypted in transit and at rest", "Шифрование при передаче и хранении"), line: tx("TLS 1.2 or later; secrets sealed with AES-256.", "TLS 1.2 и выше; секреты защищены AES-256.") },
    { icon: KeyRound, title: tx("Secure sign-in", "Безопасный вход"), line: tx("Passkeys or a second factor; lockout and session time-outs.", "Ключи доступа или второй фактор; блокировка и тайм-ауты сеансов.") },
    { icon: FileScan, title: tx("Uploads screened", "Проверка загрузок"), line: tx("Only PDFs and images; scripts and embedded content refused.", "Только PDF и изображения; скрипты и вложения отклоняются.") },
    { icon: UserCheck, title: tx("Signed by the sender", "Подписано отправителем"), line: tx("By the sending company's authorised signatory.", "Уполномоченным подписантом компании-отправителя.") },
    { icon: BadgeCheck, title: tx("Companies verified", "Компании проверены"), line: tx("Registration and signatories checked.", "Регистрация и полномочия подписантов проверены.") },
    { icon: Radar, title: tx("Suppliers screened", "Поставщики проверены"), line: tx("Against sanctions lists every morning.", "По санкционным спискам каждое утро.") },
    { icon: Eye, title: tx("Only what is sent", "Только то, что отправлено"), line: tx("Customs sees only files sent to its post.", "Таможня видит только досье, направленные на её пост.") },
    { icon: ScrollText, title: tx("Every action logged", "Журнал всех действий"), line: tx("Who did what and when, every view included.", "Кто, что и когда сделал, включая просмотры.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Evidence no one can rewrite", "Записи, которые никто не может переписать")}
        sub={tx("Every document, signature and step kept as evidence that holds in an audit, a dispute or a claim.", "Каждый документ, подпись и шаг хранятся как доказательство для аудита, спора или претензии.")}
        visual={<ScreenMini scene="history" priority />} />
      <Section tone="white" title={tx("Where it counts", "Где это важно")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card icon={Landmark} title={tx("Control after release", "Контроль после выпуска")}>{tx("What was declared, on which documents, sent by whom and when.", "Что задекларировано, по каким документам, кем и когда отправлено.")}</Card>
          <Card icon={Gavel} title={tx("Disputes", "Споры")}>{tx("What each party sent, accepted and corrected, in order, with its time.", "Что каждая сторона отправила, приняла и исправила, по порядку и со временем.")}</Card>
          <Card icon={Building2} title={tx("Trade finance", "Торговое финансирование")}>{tx("The documents as they were issued, and who held title at each step.", "Документы в том виде, в каком выпущены, и кто держал право на груз на каждом шаге.")}</Card>
          <Card icon={ShieldCheck} title={tx("Insurance claims", "Страховые претензии")}>{tx("The shipment's documents and events, as they happened.", "Документы и события поставки так, как они происходили.")}</Card>
        </div>
      </Section>
      <Section title={tx("How the record holds", "Как сохраняется запись")}>
        <Stepper items={[
          { title: tx("Fingerprinted when signed", "Цифровой отпечаток при подписании"), body: tx("Change one character and it no longer matches.", "Измените один символ, и отпечаток перестанет совпадать.") },
          { title: tx("Chained, step by step", "Цепочка шаг за шагом"), body: tx("Each step carries the fingerprint of the one before, so none can be removed unseen.", "Каждый шаг содержит отпечаток предыдущего, поэтому ни один нельзя удалить незаметно.") },
          { title: tx("Anchored to a public distributed ledger", "Закрепление в публичном распределенном реестре"), body: tx("Only fingerprints go on the chain, never trade data.", "В распределенный реестр попадают только отпечатки, никогда не торговые данные.") },
          { title: tx("Looked up by customs", "Поиск таможней"), body: tx("Customs finds a document by its number, with who sent it and when.", "Таможня находит документ по номеру, с отправителем и временем.") },
        ]} />
      </Section>
      {/* the controls around the record, in one concise grid (the owner, 21 December: "comprehensive but concise") */}
      <Section tone="white" title={tx("Protection at every layer", "Защита на каждом уровне")}>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[rgb(11_29_59/0.08)] bg-[rgb(11_29_59/0.08)] shadow-card lg:grid-cols-4">
          {layers.map((x) => (
            <div key={x.title} className="bg-white p-4 sm:p-6">
              <IconTile icon={x.icon} size="sm" />
              <h3 className="mt-3 text-[15px] font-semibold leading-snug text-fg sm:mt-4 sm:text-title">{x.title}</h3>
              <p className="mt-1 text-[13.5px] leading-snug text-muted sm:text-small">{x.line}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="sheet rounded-2xl p-5 sm:p-6">
            <h3 className="text-title font-semibold text-fg">{tx("Independently audited hosting", "Хостинг с независимым аудитом")}</h3>
            <p className="mt-1.5 text-small text-muted">{tx("Sila runs on hosting independently audited to SOC 2 Type II and ISO/IEC 27001.", "Sila работает на хостинге, прошедшем независимый аудит по SOC 2 Type II и ISO/IEC 27001.")}</p>
          </div>
          <div className="sheet rounded-2xl p-5 sm:p-6">
            <h3 className="text-title font-semibold text-fg">{tx("Recognised in law", "Признано законом")}</h3>
            <p className="mt-1.5 text-small text-muted">{tx("Electronic documents and signatures are recognised under Federal Law No. 63-FZ on electronic signatures and Articles 160 and 434 of the Civil Code.", "Электронные документы и подписи признаются Федеральным законом от 06.04.2011 № 63-ФЗ «Об электронной подписи» и статьями 160 и 434 Гражданского кодекса РФ.")}</p>
          </div>
        </div>
      </Section>
      <CtaBand title={tx("Questions from your security team?", "Вопросы от вашей службы безопасности?")} sub={tx("We walk them through encryption, signing, access and hosting.", "Мы подробно расскажем о шифровании, подписании, доступе и хостинге.")}
        primary={{ href: "/contact/#security", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
