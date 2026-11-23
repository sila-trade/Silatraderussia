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
        title={tx("Trade records no one can rewrite", "سجلات تجارية لا يمكن لأحد إعادة كتابتها", "Торговые записи, которые никто не может переписать")}
        sub={tx("Every document and every step on a shipment is permanent and provable: no one, Sila included, can alter or remove it without it showing.",
          "كل مستند وكل خطوة في الشحنة ثابتة وقابلة للإثبات: لا يستطيع أحد، ولا صلة نفسها، تعديلها أو حذفها دون أن يظهر ذلك.", "Каждый документ и каждый шаг поставки сохраняются навсегда и могут быть доказаны: никто, включая саму Sila, не может изменить или удалить их незаметно.")}
        visual={<ScreenMini scene="history" />} />
      <Section tone="white" title={tx("How the record holds", "كيف يبقى السجل ثابتاً", "Как сохраняется запись")}>
        <Stepper items={[
          { title: tx("Fingerprinted when signed", "بصمة تُؤخذ عند التوقيع", "Цифровой отпечаток при подписании"), body: tx("Change one character and it no longer matches.", "إن تغيّر حرف واحد لم تعد تطابقه.", "Измените один символ — и отпечаток перестанет совпадать.") },
          { title: tx("Chained, step by step", "متسلسل خطوة بخطوة", "Цепочка шаг за шагом"), body: tx("Each step carries the fingerprint of the one before, so none can be removed unseen.", "تحمل كل خطوة بصمة ما قبلها، فلا تُحذف خطوة دون أن يظهر ذلك.", "Каждый шаг содержит отпечаток предыдущего, поэтому ни один нельзя удалить незаметно.") },
          { title: tx("Anchored to a public blockchain", "مثبّت على سلسلة كتل عامة", "Закрепление в публичном блокчейне"), body: tx("Only fingerprints go on the chain, never trade data.", "لا يُكتب على السلسلة إلا البصمات، لا بيانات التجارة.", "В блокчейн попадают только отпечатки, никогда не торговые данные.") },
          { title: tx("Provable by anyone", "يستطيع أي شخص إثباته", "Проверить может любой"), body: tx("On Sila Verify, without taking Sila's word for it.", "عبر صفحة التحقق، دون الحاجة إلى الوثوق بكلام صلة.", "В сервисе проверки Sila, не полагаясь на слово самой Sila.") },
        ]} />
      </Section>
      <Section title={tx("Protection at every layer", "حماية في كل طبقة", "Защита на каждом уровне")}>
        <div className="mb-4">
          <Callout title={tx("Audited hosting", "استضافة خاضعة للتدقيق", "Хостинг с аудитом")}>
            {tx("Sila runs on hosting independently audited to SOC 2 Type II and ISO/IEC 27001: Render for the application, Neon for the database. Sila's own ISO 27001 certification is in progress; its certificate will be published once held.",
              "تعمل صلة على استضافة خضعت لتدقيق مستقل وفق SOC 2 Type II وISO/IEC 27001: ‏Render للتطبيق وNeon لقاعدة البيانات. وشهادة ISO 27001 الخاصة بصلة قيد الإعداد، وستُنشر عند الحصول عليها.", "Sila работает на хостинге, прошедшем независимый аудит по SOC 2 Type II и ISO/IEC 27001: Render для приложения и Neon для базы данных. Собственная сертификация Sila по ISO 27001 в процессе; сертификат будет опубликован после получения.")}
          </Callout>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={Lock} title={tx("Encrypted in transit and at rest", "مشفّرة أثناء النقل وفي التخزين", "Шифрование при передаче и хранении")}>{tx("TLS 1.2 or later on every connection, data encrypted where it is stored, and secrets sealed with AES-256.", "TLS 1.2 أو أحدث في كل اتصال، والبيانات مشفّرة حيث تُخزَّن، والأسرار مختومة بتشفير AES-256.", "TLS 1.2 или выше на каждом соединении, шифрование данных в местах хранения и защита секретов по AES-256.")}</Card>
          <Card icon={KeyRound} title={tx("Secure sign-in", "دخول آمن", "Безопасный вход")}>{tx("Passkeys or a second factor, password policy, lockout after repeated failures, and sessions that time out.", "مفاتيح المرور أو عامل تحقق ثانٍ، وسياسة كلمات مرور، وقفل بعد المحاولات الفاشلة، وجلسات تنتهي تلقائياً.", "Ключи доступа (passkeys) или второй фактор, политика паролей, блокировка после повторных неудачных попыток и ограничение времени сеанса.")}</Card>
          <Card icon={FileScan} title={tx("Uploads screened", "فحص الملفات المرفوعة", "Проверка загружаемых файлов")}>{tx("Only PDFs and images; files that carry scripts or embedded content are refused.", "ملفات PDF والصور فقط، ويُرفض أي ملف يحمل نصوصاً برمجية أو محتوى مضمّناً.", "Принимаются только PDF и изображения; файлы со скриптами или встроенным содержимым отклоняются.")}</Card>
          <Card icon={UserCheck} title={tx("Signed by the sender", "موقّع من المرسل", "Подписано отправителем")}>{tx("Each document is signed by the sending company's authorised signatory.", "يوقّع كل مستند المفوضُ بالتوقيع لدى الشركة المرسلة.", "Каждый документ подписывает уполномоченный подписант компании-отправителя.")}</Card>
          <Card icon={BadgeCheck} title={tx("Companies verified", "شركات موثّقة", "Компании верифицированы")}>{tx("Registration, licences and signatories checked before a company shows as verified.", "يُتحقق من السجل التجاري والتراخيص والمفوضين بالتوقيع قبل أن تظهر الشركة موثّقة.", "Регистрация, лицензии и подписанты проверяются до того, как компания отмечается как верифицированная.")}</Card>
          <Card icon={Radar} title={tx("Suppliers screened", "موردون مفحوصون", "Поставщики проходят проверку")}>{tx("Against sanctions lists every morning.", "يُفحصون مقابل قوائم العقوبات كل صباح.", "По санкционным спискам каждое утро.")}</Card>
          <Card icon={Eye} title={tx("Only what is sent", "لكل جهة ما يُرسل إليها فقط", "Только то, что отправлено")}>{tx("Each company sees its own shipments; customs sees only files sent to its post.", "ترى كل شركة شحناتها، ولا ترى الجمارك إلا الملفات المرسلة إلى مركزها الجمركي.", "Каждая компания видит свои поставки; таможня видит только файлы, направленные на её пост.")}</Card>
          <Card icon={ScrollText} title={tx("Every action logged", "كل إجراء مسجّل", "Журнал всех действий")}>{tx("Who did what and when, including every time a file is opened.", "من قام بكل إجراء ومتى، بما في ذلك كل مرة يُفتح فيها الملف.", "Кто, что и когда сделал, включая каждое открытие файла.")}</Card>
          <Card icon={Server} title={tx("Data residency", "إقامة البيانات", "Место хранения данных")}>{tx("Data is stored in accordance with regional data residency requirements.", "تُحفظ البيانات وفقاً لمتطلبات إقامة البيانات المعمول بها في المنطقة.", "Данные хранятся в соответствии с региональными требованиями к месту хранения данных.")}</Card>
        </div>
        <div className="mt-4">
          <Callout title={tx("Recognised in law", "معترف بها قانوناً", "Признано законом")}>
            {tx("Electronic documents and signatures are recognised under Federal Law No. 63-FZ of 6 April 2011 on electronic signatures.",
              "تعترف روسيا بالمستندات والتوقيعات الإلكترونية بموجب القانون الاتحادي رقم 63-FZ الصادر في 6 أبريل 2011 بشأن التوقيع الإلكتروني.", "Электронные документы и подписи признаются Федеральным законом от 06.04.2011 № 63-ФЗ «Об электронной подписи» и статьями 160 и 434 Гражданского кодекса РФ.")}
          </Callout>
        </div>
      </Section>
      <CtaBand title={tx("Questions from your security team?", "أسئلة من فريق الأمان لديكم؟", "Вопросы от вашей службы безопасности?")} sub={tx("We walk them through encryption, signing, access and hosting.", "نشرح لهم التشفير والتوقيع والصلاحيات والاستضافة.", "Мы подробно расскажем о шифровании, подписании, доступе и хостинге.")}
        primary={{ href: "/contact/#security", label: tx("Talk to us", "تواصلوا معنا", "Связаться с нами") }} />
    </SitePage>
  );
}
