"use client";
import { BarChart3, Braces, FileSearch, MonitorSmartphone, Search, ShieldCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: customs and the approving agencies. Every decision stays in their own systems. */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="customs"
      title={tx("The file, ready before the goods arrive", "الملف جاهز قبل وصول البضائع", "Файл готов до прибытия товаров")}
      sub={tx("With the importer's consent, signed and checked documents reach your post and the approving agencies before arrival. Nothing to integrate; every decision stays in your own system.",
        "بموافقة المستورد تصل المستندات الموقّعة والمفحوصة إلى مركزكم الجمركي وإلى الجهات الرقابية قبل وصول البضاعة، دون أي ربط تقني، ويبقى كل قرار في نظامكم.", "С согласия импортёра подписанные и проверенные документы поступают на ваш пост и в разрешительные органы до прибытия товаров. Никакой интеграции; каждое решение остаётся в вашей собственной системе.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "اطلبوا إحاطة تعريفية", "Договориться о презентации") }}
      compare={[
        [tx("Supporting documents arrive as scans attached to the declaration, at the last moment.", "تصل المستندات المؤيدة صوراً مرفقة بالبيان في اللحظة الأخيرة.", "Подтверждающие документы приходят сканами, приложенными к декларации, в последний момент."),
          tx("Signed documents reach the post as they are submitted, often weeks before arrival.", "تصل المستندات الموقّعة إلى المركز الجمركي فور تقديمها، وكثيراً ما يكون ذلك قبل وصول البضاعة بأسابيع.", "Подписанные документы поступают на пост по мере подачи, нередко за несколько недель до прибытия.")],
        [tx("A scan can't be verified: a forged or altered invoice looks like any other.", "لا يمكن التحقق من الصورة: الفاتورة المزوّرة أو المعدّلة تبدو كأي فاتورة.", "Скан невозможно проверить: поддельный или изменённый инвойс выглядит как любой другой."),
          tx("Every document is signed by its sender, fingerprinted and verifiable by its number or the copy received.", "كل مستند موقّع من مرسله ويحمل بصمة رقمية، ويُتحقق منه برقمه أو بالنسخة المستلمة.", "Каждый документ подписан отправителем, имеет цифровой отпечаток и проверяется по номеру или по полученной копии.")],
        [tx("Problems surface at the port, during inspection.", "تظهر المشكلات في الميناء أثناء المعاينة.", "Проблемы обнаруживаются в порту, во время досмотра."),
          tx("The checks have already run; each file is ranked by what they found and the duty at stake.", "تكون الفحوصات قد أُجريت، ويُرتَّب كل ملف بحسب ما كشفته الفحوصات وقيمة الرسوم المعرّضة للضياع.", "Проверки уже выполнены; каждый файл ранжирован по их результатам и по сумме пошлин под риском.")],
        [tx("Undervaluation is hard to prove.", "يصعب إثبات تخفيض القيمة.", "Занижение таможенной стоимости трудно доказать."),
          tx("Declared values are set against Kuwait's imports of the same goods and the exporter's own export declaration.", "تُقارن القيم المصرّح بها بواردات الكويت من السلع نفسها وببيان التصدير الخاص بالمصدّر.", "Заявленная стоимость сопоставляется с импортом тех же товаров в Кувейт и с экспортной декларацией самого экспортёра.")],
        [tx("Approving agencies meet regulated goods when they arrive.", "لا تعلم الجهات الرقابية بالبضائع الخاضعة لها إلا عند وصولها.", "Разрешительные органы встречают подконтрольные товары только по их прибытии."),
          tx("PAFN and PAI see them before arrival and plan sampling and inspection.", "تراها الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة قبل وصولها، وتخطط كل منهما لسحب العينات والمعاينة.", "Управление по продовольствию и питанию (PAFN) и Управление промышленности (PAI) видят их до прибытия и планируют отбор проб и досмотр.")],
        [tx("Questions go back and forth by phone and paper.", "تتنقل الأسئلة بالهاتف والورق.", "Вопросы и ответы передаются по телефону и на бумаге."),
          tx("Questions and answers stay on the file's record.", "تبقى الأسئلة والأجوبة في سجل الملف.", "Вопросы и ответы сохраняются в истории файла.")],
      ]}
      items={[
        { icon: MonitorSmartphone, title: tx("Nothing to integrate", "دون ربط تقني", "Никакой интеграции"), line: tx("Officers use Sila in the browser, beside the clearance system.", "يستخدم الموظفون صلة من المتصفح، إلى جانب نظام التخليص.", "Инспекторы работают в Sila через браузер, рядом с системой таможенного оформления.") },
        { icon: Search, title: tx("Look up a shipment", "البحث عن شحنة", "Поиск поставки"), line: tx("By declaration, bill of lading, container or truck plate.", "برقم البيان أو سند الشحن أو الحاوية أو لوحة الشاحنة.", "По декларации, коносаменту, контейнеру или номеру грузовика.") },
        { icon: ShieldCheck, title: tx("Verify any paper", "التحقق من أي مستند", "Проверка любого документа"), line: tx("By its number or the copy received: who sent it, when, and whether it has changed.", "برقمه أو بالنسخة المستلمة: من أرسله ومتى، وما إذا كان قد تغيّر.", "По номеру или по полученной копии: кто отправил, когда и изменялся ли документ.") },
        { icon: FileSearch, title: tx("A filing package with the declaration", "ملف تقديم مع البيان", "Пакет для подачи вместе с декларацией"), line: tx("The check report and every document in one PDF the officer can verify.", "تقرير الفحص وكل المستندات في ملف PDF واحد يتحقق منه الموظف.", "Отчёт о проверке и все документы одним PDF-файлом, подлинность которого инспектор может проверить.") },
        { icon: BarChart3, title: tx("Monthly integrity brief", "تقرير النزاهة الشهري", "Ежемесячная сводка о добросовестности"), line: tx("For the head of each post: problems caught before filing, in aggregate.", "لرئيس كل مركز جمركي: المشكلات المكتشفة قبل البيان، بأرقام مجمّعة.", "Для начальника каждого поста: проблемы, выявленные до подачи деклараций, в обобщённом виде.") },
        { icon: Braces, title: tx("Data in the WCO structure", "بيانات وفق نموذج منظمة الجمارك العالمية", "Данные в структуре ВТамО"), line: tx("Each file downloads on the WCO Data Model, ready for a clearance system.", "يُنزَّل كل ملف وفق نموذج بيانات منظمة الجمارك العالمية، جاهزاً لنظام التخليص.", "Каждый файл выгружается по Модели данных Всемирной таможенной организации (ВТамО) и готов для системы таможенного оформления.") },
      ]}
      end={{ title: tx("Arrange a briefing for your post", "اطلبوا إحاطة لمركزكم الجمركي", "Договоритесь о презентации для вашего поста"), sub: tx("We walk your officers through a shipment file and its checks.", "نعرض على موظفيكم ملف شحنة وفحوصاته.", "Мы покажем вашим инспекторам файл поставки и его проверки.") }} />
  );
}
