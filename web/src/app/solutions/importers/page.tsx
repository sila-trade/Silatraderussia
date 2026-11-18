"use client";
import { BellRing, FileCheck2, FileOutput, FileText, FolderLock, KeyRound } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: importers. */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="home-importer"
      title={tx("Every import's documents in one file", "مستندات كل شحنة واردة في ملف واحد", "Документы каждого импорта в одном файле")}
      sub={tx("Open a file for each shipment: Sila lists the documents it needs, collects them from your supplier and forwarder, and checks each one before the goods arrive.",
        "افتحوا ملفاً لكل شحنة: تحدد صلة المستندات التي تحتاجها، وتجمعها من موردكم ووكيل الشحن، وتفحص كلاً منها قبل وصول البضاعة.", "Откройте файл на каждую поставку: Sila перечислит нужные документы, соберёт их у вашего поставщика и экспедитора и проверит каждый до прибытия товаров.")}
      action={{ href: "/contact/#importers", label: tx("Talk to us", "تواصلوا معنا", "Связаться с нами") }}
      items={[
        { icon: FileText, title: tx("Documents from the goods", "المستندات بحسب البضاعة", "Документы по товару"), line: tx("Pick the goods from the tariff; the documents, approvals and duty follow.", "اختاروا البضاعة من التعرفة، فتُحدَّد تبعاً لها المستندات والموافقات والرسوم.", "Выберите товар из тарифа — документы, разрешения и пошлина определятся автоматически.") },
        { icon: BellRing, title: tx("Requests and reminders", "طلبات وتذكيرات", "Запросы и напоминания"), line: tx("Each supplier and forwarder gets a link to what it owes, and a reminder when it is due.", "يتلقى كل مورد ووكيل شحن رابطاً بما هو مطلوب منه، وتذكيراً حين يحل موعده.", "Каждый поставщик и экспедитор получает ссылку на то, что он должен представить, и напоминание, когда подходит срок.") },
        { icon: FileCheck2, title: tx("Checked as they arrive", "مستندات تُفحص فور وصولها", "Проверка при поступлении"), line: tx("A missing document or a mismatch shows before the goods arrive, not at the port.", "يظهر المستند الناقص أو غير المطابق قبل وصول البضاعة، لا في الميناء.", "Недостающий документ или несоответствие видны до прибытия товаров, а не в порту.") },
        { icon: KeyRound, title: tx("You decide who gets each document", "أنتم تقرّرون من يتسلّم كل مستند", "Вы решаете, кто получает каждый документ"), line: tx("Documents reach you first; you send each on to your broker, your bank or customs, or have each go automatically to the parties that use it.", "تصلكم المستندات أولاً، فترسلون كلاً منها إلى مخلّصكم أو بنككم أو الجمارك، أو تختارون وصوله تلقائياً إلى الأطراف التي تستخدمه.", "Документы сначала поступают вам; вы передаёте каждый своему брокеру, банку или таможне либо настраиваете автоматическую отправку тем, кто с ним работает.") },
        { icon: FolderLock, title: tx("Company papers given once", "أوراق الشركة مرة واحدة", "Документы компании — один раз"), line: tx("Your registration, licence and signatory are given when you register, never per shipment.", "تُقدّم سجلكم التجاري ورخصتكم واعتماد المفوض بالتوقيع عند التسجيل، لا مع كل شحنة.", "Регистрация, лицензия и подписант указываются при регистрации, а не для каждой поставки.") },
        { icon: FileOutput, title: tx("Your broker declares", "مخلّصكم يُعدّ البيان", "Декларирует ваш брокер"), line: tx("Your broker prepares the declaration from the same checked file.", "يُعدّ مخلّصكم البيان من الملف المفحوص نفسه.", "Ваш брокер готовит декларацию по тому же проверенному файлу.") },
      ]}
      end={{ title: tx("Start with your next shipment", "ابدأوا بشحنتكم القادمة", "Начните со следующей поставки"), sub: tx("We set up your first file with you.", "نجهّز معكم ملفكم الأول.", "Мы вместе с вами настроим ваш первый файл.") }} />
  );
}
