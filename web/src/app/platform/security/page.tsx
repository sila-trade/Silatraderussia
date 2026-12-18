"use client";
import { FileUp, KeyRound, Link2, Lock, PenLine, Blocks, Eye } from "lucide-react";
import { Callout, Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { HOSTING } from "@/lib/site";

/**
 * Platform: records you can rely on. How a record is kept (from its sender, signed, chained and anchored), how data is
 * protected, where it is kept and its standing in law. Only what is in place (docs/compliance/isms/soa.md), no provider
 * named and no certificate Sila doesn't hold (the owner, 15 and 17 December).
 */
export default function Security() {
  const tx = useTx();
  const record = [
    { icon: FileUp, title: tx("From its sender", "От отправителя"),
      line: tx("Uploaded by the party to the deal that answers for it.", "Документ загружает участник сделки, который за него отвечает.") },
    { icon: PenLine, title: tx("Signed", "Подпись"),
      line: tx("Every legally significant act is signed with an electronic signature, a qualified one where the law requires.", "Юридически значимые действия подписываются электронной подписью, квалифицированной там, где этого требует закон.") },
    { icon: Link2, title: tx("Chained", "Журнал"),
      line: tx("The file's events are recorded in order, each linked to the one before.", "События досье записываются по порядку, и каждая запись связана с предыдущей.") },
    { icon: Blocks, title: tx("Anchored", "Блокчейн"),
      line: tx("The records' fingerprints are anchored to a public blockchain from time to time; the documents themselves never go there.", "Цифровые отпечатки записей периодически фиксируются в публичном блокчейне; сами документы туда не попадают.") },
  ];
  const protect = [
    { icon: Lock, title: tx("Encryption", "Шифрование"),
      line: tx("TLS 1.2 or later, and data encrypted at rest.", "TLS 1.2 и выше, данные зашифрованы при хранении.") },
    { icon: KeyRound, title: tx("Secure sign-in", "Безопасный вход"),
      line: tx("Sign-in with a passkey or two-factor authentication.", "Вход по ключу доступа или с двухфакторной аутентификацией.") },
    { icon: Eye, title: tx("Access control", "Разграничение доступа"),
      line: tx("A company sees only its own files, a customs post only those sent to it.", "Компания видит только свои досье, таможенный пост только направленные ему.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Records you can rely on", "Записи, которым можно доверять")}
        sub={tx("Each document comes from its sender, is signed and is kept in the file's history. No one, Sila included, can change a record unnoticed.",
          "Каждый документ поступает от отправителя, подписывается и сохраняется в истории досье. Изменить запись незаметно не может никто, в том числе сама Sila.")}
        visual={<ScreenMini scene="history" />} />
      <Section tone="white" title={tx("How a record is kept", "Как сохраняется запись")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {record.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <Section title={tx("How data is protected", "Как защищены данные")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {protect.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Callout title={tx("Where data is kept", "Где хранятся данные")}>{tx(HOSTING.en, HOSTING.ru)}</Callout>
          <Callout title={tx("Standing in law", "Юридическая сила")}>
            {tx("Electronic documents and signatures are recognised under Federal Law No. 63-FZ on electronic signatures and Articles 160 and 434 of the Civil Code.",
              "Электронные документы и подписи признаются Федеральным законом от 06.04.2011 № 63-ФЗ «Об электронной подписи» и статьями 160 и 434 Гражданского кодекса РФ.")}
          </Callout>
        </div>
      </Section>
      <CtaBand title={tx("Questions from your security team?", "Есть вопросы у вашей службы безопасности?")}
        sub={tx("We walk them through signing, access, storage and hosting.", "Расскажем о подписи, доступе, хранении и размещении данных.")}
        primary={{ href: "/contact/#security", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
