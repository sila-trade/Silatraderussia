import type { Bi } from "../i18n";
import { type Cite, cite } from "./law";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * The rule each of Sila's document checks applies, in one line, and the law it rests on (docs/build/MVP-PLAN.md Step 3):
 * shown with the check, so whoever reads it sees where it comes from. A check that applies a decision of practice rather
 * than a text (the transfer against the proforma, decided 20 October: PRACTICE-REVIEW.md) says so in `practice`. A
 * check whose law varies with the goods (a body's ban, a certificate's own regime) cites the general rule here and each
 * text in its own detail.
 */
export const CHECK_LAW: Record<string, { rule: Bi; cite: Cite[]; practice?: Bi }> = {
  weights: { rule: b("Packages equal, and gross weights under 1 kg apart, on the invoice, the packing list where the file has one, and the transport document.", "عدد الطرود متطابق، والفرق في الوزن القائم أقل من كيلوغرام واحد، في الفاتورة وقائمة التعبئة إن كانت في الملف ومستند النقل.", "Число мест совпадает, а вес брутто расходится менее чем на 1 кг в инвойсе, упаковочном листе (если он есть в досье) и транспортном документе."),
    cite: cite("eaeu-customs-code", "106", "108") },
  hs: { rule: b("A 12-digit line of Kuwait's tariff on every invoice line, for goods that are not prohibited.", "بند من 12 رقماً في التعرفة الكويتية لكل بند في الفاتورة، لبضائع غير ممنوعة.", "Каждая позиция инвойса имеет 10-значный код ТН ВЭД ЕАЭС, для товаров, которые не запрещены."),
    cite: [...cite("eaeu-customs-code", "20", "106"), ...cite("eaeu-tariff")] },
  math: { rule: b("Quantity × unit price on every line, and the lines add up to the total.", "الكمية × سعر الوحدة في كل بند، ومجموع البنود يساوي الإجمالي.", "Количество × цена за единицу в каждой позиции, и позиции в сумме дают итог."),
    cite: cite("eaeu-customs-code", "108") },
  "vehicle-age": { rule: b("Each vehicle no more than ten years past its year of manufacture, counted to the year it arrives, unless the Ministry of Commerce and Industry exempts it.", "ألا يمضي على سنة صنع المركبة أكثر من عشر سنوات حتى سنة وصولها، ما لم تستثنها وزارة التجارة والصناعة.", "Каждое транспортное средство не старше десяти лет от года выпуска на год прибытия, если Министерство торговли и промышленности не освобождает его."),
    cite: cite("moci-59-2010") },
  measures: { rule: b("No ban the deciding body put on the goods, in its own system or its circular, covers them from where they come.", "لا يشمل البضاعة من منشئها حظر أصدرته الجهة المختصة في نظامها أو تعميمها.", "Ни один запрет, установленный решающим органом на эти товары в его системе или циркуляре, не распространяется на них из места их происхождения."),
    cite: [...cite("eaeu-treaty", "46"), ...cite("eaeu-customs-code", "7")] },
  conditions: { rule: b("The bars the law sets on these goods that turn on what the file doesn't show; the body that applies each one decides.", "أوجه الحظر التي يفرضها القانون على هذه البضاعة ويتوقف تطبيقها على ما لا يظهر في الملف؛ وتقرر كل جهة فيما يخصها.", "Ограничения закона на эти товары, зависящие от того, чего не видно в досье; решение по каждому принимает применяющий его орган."),
    cite: [...cite("eaeu-treaty", "46"), ...cite("eaeu-customs-code", "7")] },
  consignee: { rule: b("The consignee is the importer, the declarant, or the transport document reaches it by endorsement.", "المرسل إليه هو المستورد المصرِّح، أو يصل إليه مستند النقل بالتظهير.", "Грузополучатель — импортер (декларант), либо транспортный документ переходит к нему по индоссаменту."),
    cite: cite("eaeu-customs-code", "83") },
  licence: { rule: b("The importer's import licence is in force on the day the goods arrive.", "رخصة استيراد المستورد سارية يوم وصول البضاعة.", "Лицензия импортера на импорт действует в день прибытия товаров."),
    cite: cite("eec-30-2015") },
  duplicate: { rule: b("Each consignment's own invoice, transport document and the other documents it carries, on no other file.", "لكل شحنة فاتورتها ومستند نقلها وسائر مستنداتها، ولا تُستخدم في ملف آخر.", "У каждой партии свой инвойс, транспортный документ и прочие документы, не используемые в другом досье."),
    cite: cite("eaeu-customs-code", "108") },
  issuer: { rule: b("Each document sent in Sila by its sender and unchanged since; the importer and its broker verified.", "كل مستند أرسله مرسله في صلة ولم يتغير منذ ذلك، والمستورد ومخلّصه موثّقان.", "Каждый документ отправлен в Sila его отправителем и с тех пор не изменялся; импортер и его брокер проверены."),
    cite: [...cite("ru-fz-63-2011", "6"), ...cite("eaeu-customs-code", "108")] },
  export: { rule: b("The invoice against the export declaration: the same goods and quantities, and values in one currency on the same Incoterms basis.", "الفاتورة مقابل بيان التصدير: البضاعة والكميات نفسها، والقيم بعملة واحدة وعلى أساس إنكوترمز نفسه.", "Инвойс в сравнении с экспортной декларацией: те же товары и количества, стоимость в одной валюте на одном базисе Инкотермс."),
    cite: cite("eaeu-customs-code", "39", "40") },
  declared: { rule: b("The invoice, and the packing list and certificate of origin where the file has them, list the goods the file declares.", "تذكر الفاتورة، وقائمة التعبئة وشهادة المنشأ إن كانتا في الملف، البضاعة التي يصرّح بها الملف.", "Инвойс, а также упаковочный лист и сертификат о происхождении, если они есть в досье, перечисляют товары, заявленные в досье."),
    cite: cite("eaeu-customs-code", "106", "108") },
  terms: { rule: b("The invoice states the Incoterms rule the file is opened on.", "تذكر الفاتورة قاعدة إنكوترمز التي فُتح عليها الملف.", "В инвойсе указано правило Инкотермс, на котором открыто досье."),
    cite: [...cite("eaeu-customs-code", "108"), ...cite("icc-incoterms-2020")] },
  // (the manifest names the port the goods are discharged at, and goods are brought to the customs office there: by sea
  // and by land, the first customs office they reach; manual run 8, M122)
  place: { rule: b("The transport document brings the goods in at the file's port of entry, whose customs office sees the file.", "يُدخل مستند النقل البضاعة من منفذ الدخول المذكور في الملف، الذي يطّلع مكتبه الجمركي على الملف.", "Транспортный документ доставляет товары в пункт ввоза, указанный в досье, таможня которого видит досье."),
    cite: cite("eaeu-customs-code", "88", "89") },
  references: { rule: b("Container and transport document numbers in their standard form.", "أرقام الحاويات ومستندات النقل بصيغتها القياسية.", "Номера контейнеров и транспортных документов в стандартном формате."),
    cite: cite("eaeu-customs-code", "89") },
  origin: { rule: b("The invoice states the goods' origin, certified by the exporter, or a certificate of origin stands for it; a duty-free origin claim rests on a certificate of origin in the agreement's form, from the body the agreement names.", "تذكر الفاتورة منشأ البضاعة مصدّقاً من المصدِّر، أو تقوم مقامها شهادة منشأ؛ ويستند طلب الإعفاء بحكم المنشأ إلى شهادة منشأ بنموذج الاتفاقية صادرة من الجهة التي تحددها الاتفاقية.", "В инвойсе указано происхождение товаров, заверенное экспортером, или его заменяет сертификат о происхождении; заявление о беспошлинном происхождении основано на сертификате о происхождении по форме соглашения, выданном названным в соглашении органом."),
    cite: [...cite("eaeu-customs-code", "28", "29"), ...cite("eec-60-2018")] },
  credit: { rule: b("The documents comply with the credit's terms and with each other.", "المستندات مطابقة لشروط الاعتماد ومتسقة فيما بينها.", "Документы соответствуют условиям аккредитива и согласуются между собой."),
    cite: cite("icc-ucp600", "14") },
  transfer: { rule: b("The importer's transfer matches the proforma: the amount and currency it asks before shipment, to the account it names.", "تحويل المستورد مطابق للفاتورة المبدئية: المبلغ والعملة المطلوبان قبل الشحن، إلى الحساب المذكور فيها.", "Перевод импортера соответствует проформе: сумма и валюта, которые она требует до отгрузки, на указанный в ней счет."),
    cite: [], practice: b("A seller ships on funds received; a changed beneficiary account is the mark of payment fraud.", "يشحن البائع عند وصول الأموال؛ وتغيّر حساب المستفيد علامة احتيال في الدفع.", "Продавец отгружает при поступлении средств; изменение счета получателя — признак платежного мошенничества.") },
  proforma: { rule: b("The invoice bills each line at the unit price, in the currency, of the seller's proforma for it, unless the importer confirms the change was agreed.", "تحتسب الفاتورة كل بند بسعر الوحدة وبعملة الفاتورة المبدئية للبائع، ما لم يؤكد المستورد أن التغيير متفق عليه.", "Инвойс выставляет каждую позицию по цене за единицу и в валюте проформы продавца, если импортер не подтвердит, что изменение согласовано."),
    cite: [], practice: b("The commercial invoice bills the goods at the prices of the proforma the buyer accepted; a change of price is agreed between them first.", "تصدر الفاتورة التجارية بأسعار الفاتورة المبدئية التي قبلها المشتري، ويُتفق على أي تغيير في السعر بينهما أولاً.", "Коммерческий инвойс выставляет товары по ценам проформы, принятой покупателем; изменение цены сначала согласуется между ними.") },
  account: { rule: b("The seller's account on the proforma, on the invoice on open account, and on the importer's transfers is the one the seller verified on Sila with its bank's letter.", "حساب البائع في الفاتورة المبدئية، وفي الفاتورة التجارية بالحساب المفتوح، وفي تحويلات المستورد هو الحساب الذي وثّقه البائع في صلة بخطاب من بنكه.", "Счет продавца в проформе, в инвойсе по открытому счету и в переводах импортера — тот, который продавец подтвердил в Sila письмом своего банка."),
    cite: [], practice: b("The importer pays into the seller's account, checked as the seller's (TRADE-FLOWS P1.1); a changed beneficiary account is the mark of payment fraud.", "يدفع المستورد إلى حساب البائع بعد التحقق من أنه حسابه (TRADE-FLOWS P1.1)؛ وتغيّر حساب المستفيد علامة احتيال في الدفع.", "Импортер платит на счет продавца, проверенный как счет продавца (TRADE-FLOWS P1.1); изменение счета получателя — признак платежного мошенничества.") },
  validity: { rule: b("Each certificate is in force on the day the goods arrive.", "كل شهادة سارية يوم وصول البضاعة.", "Каждый сертификат действует в день прибытия товаров."),
    cite: cite("eaeu-customs-code", "108") },
  "certificate-goods": { rule: b("The health certificate is for the goods on the invoice.", "الشهادة الصحية صادرة للبضاعة الواردة في الفاتورة.", "Санитарный сертификат выдан на товары, указанные в инвойсе."),
    cite: cite("cu-317-2010") },
  "shelf-life": { rule: b("Each food item's expiry date on the packing list falls after it arrives.", "يقع تاريخ انتهاء صلاحية كل صنف غذائي في قائمة التعبئة بعد وصوله.", "Срок годности каждого продукта в упаковочном листе наступает после его прибытия."),
    cite: cite("eaeu-customs-code", "108") },
  "invoice-maker": { rule: b("The invoice names the maker, each batch and its dates.", "تذكر الفاتورة الشركة المصنّعة وكل تشغيلة وتواريخها.", "В инвойсе названы производитель, каждая партия и ее даты."),
    cite: cite("ru-fz-61-2010") },
  "analysis-batches": { rule: b("A certificate of analysis for each batch on the packing list, and none for a batch not shipped.", "شهادة تحليل لكل تشغيلة في قائمة التعبئة، ولا شهادة لتشغيلة لم تُشحن.", "Сертификат анализа на каждую партию из упаковочного листа и ни одного на неотгруженную партию."),
    cite: cite("ru-fz-61-2010") },
  "inspection-report": { rule: b("For regulated products, an inspection report on the consignment from a body PAI approves, before it ships.", "للمنتجات الخاضعة للرقابة، تقرير فحص للإرسالية من جهة تعتمدها الهيئة العامة للصناعة، قبل شحنها.", "Для подконтрольной продукции — документ об оценке соответствия от аккредитованного органа до ее отгрузки."),
    cite: cite("ru-fz-184-2002") },
  gmark: { rule: b("For low-voltage appliances on the Gulf list, a GSO notified body's type-examination certificate for the models, in force on arrival.", "للأجهزة ذات الجهد المنخفض في القائمة الخليجية، شهادة فحص النوع من جهة مُخطَرة لدى هيئة التقييس الخليجية للطرازات، سارية عند الوصول.", "Для низковольтного оборудования — сертификат соответствия ТР ТС 004/2011 на модели, действующий на момент прибытия."),
    cite: cite("ru-fz-184-2002") },
  "type-approval": { rule: b("Telecommunications equipment carries CITRA's type approval for its models.", "تحمل أجهزة الاتصالات اعتماد النوع من هيئة الاتصالات وتقنية المعلومات لطرازاتها.", "Радиоэлектронные средства ввозятся с документом Роскомнадзора или ФСБ (нотификацией) на их модели."),
    cite: cite("eec-30-2015") },
  entry: { rule: b("Live animals enter only at a post with a veterinary quarantine.", "لا تدخل الحيوانات الحية إلا من منفذ فيه محجر بيطري.", "Живые животные ввозятся только через пост с ветеринарным карантином."),
    cite: cite("cu-317-2010") },
};
