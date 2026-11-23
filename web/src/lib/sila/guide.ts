import { msg, renderBi } from "./msg";
import { spellOut, spelled } from "./spell";
import { type Cite, citeText } from "./law";
import type { Bi } from "../i18n";
import { billForm, COUNTRY, DOC_GROUPS, originGroup, RULES } from "./catalog";
import { askedHere, creditBank, factsOf } from "./engine";
import { fileMeets } from "./regulation/trigger";
import { tariffLines } from "./tariff";
import { CHARTER_BILL_ISSUER } from "./mode-words";
import type { DocType, Shipment, State } from "./types";
import { telexRelease } from "./bills";
import { ruOf } from "../i18n";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

/**
 * What each document on an import into Russia is, what it must show, who provides it, where it comes from and when.
 * Shown when someone taps a document, so nobody has to know the procedure to follow it. Sources: the EAEU Customs Code
 * (ст. 108), the EAEU's and Russia's lists of goods under control (Решения КТС № 299, 317, 318, Решение Коллегии ЕЭК
 * № 30), the technical regulations' forms of conformity (Решение Коллегии ЕЭК № 130), the bodies' own procedures.
 */
export type Sheet = { what: Bi; shows?: Bi[]; who: Bi; where?: Bi; when: Bi; tip?: Bi;
  /** who issues it, as said to the party asked for it: theirs to issue, obtain or apply for (whoTo) */
  you?: Bi };

/** A requirement's explainer with the registry's citation for it, so the law it names is the one the rule applies. */
const citing = (x: Bi, c: Cite[]): Bi => (c.length ? { en: `${x.en.replace(/\.$/, "")} (${citeText(c).en}).`, ar: `${x.ar.replace(/\.$/, "")} (${citeText(c).ar}).`, ru: `${ruOf(x).replace(/\.$/, "")} (${ruOf(citeText(c))}).` } : x);

const PAAF_GOODS = b("The goods, their quantity and the country they come from", "البضاعة وكميتها وبلد مصدرها", "Товары, их количество и страна, из которой они поступают");

/**
 * A document several requirements ask for different goods, as it reads where one of them asks it (askedHere): the
 * permit for a pesticide sets no conditions for an exporting country's certificate, a plant permit does.
 */
const BY_REQUIREMENT: Partial<Record<DocType, Record<string, Partial<Sheet>>>> = {
  PAAF: {
    "vet-permit": {
      shows: [PAAF_GOODS, b("The conditions the exporting country's veterinary certificate must meet", "The conditions the exporting country's veterinary certificate must meet", "Условия, которым должен отвечать ветеринарный сертификат страны-экспортера")],
    },
  },
};

export const SHEET: Partial<Record<DocType, Sheet>> = {
  INV: {
    what: b("The seller's bill for the goods. Customs values the shipment from it, and the broker keys every line into the declaration.", "فاتورة البائع للبضاعة. تحدد الجمارك قيمة الشحنة منها، ويُدخل المخلّص كل بند منها في البيان.", "Счет продавца за товары. По нему таможня определяет стоимость поставки, а таможенный представитель вносит каждую строку в декларацию."),
    shows: [
      b("Seller and buyer, with the Kuwaiti importer as buyer", "البائع والمشتري، والمستورد الكويتي هو المشتري", "Продавец и покупатель; покупатель — российский импортер"),
      b("Each line: description, 10-digit TN VED code, quantity, unit price and value", "كل بند: الوصف ورمز النظام المنسق من 12 رقماً والكمية وسعر الوحدة والقيمة", "Каждая строка: описание, 10-значный код ТН ВЭД ЕАЭС, количество, цена за единицу и стоимость"),
      b("Currency, Incoterm, invoice number and date", "العملة وشرط التسليم ورقم الفاتورة وتاريخها", "Валюта, Инкотермс, номер и дата инвойса"),
      b("The country of origin, with the exporter's certification of it (\"we certify that the goods are of the origin shown\"): then no certificate of origin is needed", "بلد المنشأ مع تصديق المصدِّر عليه (\"نشهد بأن البضاعة من المنشأ المذكور\"): فلا تلزم شهادة منشأ", "Страна происхождения с удостоверением экспортера («удостоверяем, что товары имеют указанное происхождение»): тогда сертификат о происхождении не нужен"),
      b("Each line's packages and net and gross weight: then no packing list is needed", "طرود كل بند ووزنه الصافي والقائم: فلا تلزم قائمة تعبئة", "Места, вес нетто и брутто по каждой строке: тогда упаковочный лист не нужен"),
    ],
    who: b("The exporter issues and signs it, certifying the goods' origin.", "يصدرها المصدّر ويوقّعها، مصدّقاً منشأ البضاعة.", "Его выставляет и подписывает экспортер, указывая страну происхождения товаров."),
    you: b("You issue and sign it, certifying the goods' origin.", "تصدرونها وتوقّعونها، مصدّقين منشأ البضاعة.", "Вы выставляете и подписываете его, указывая страну происхождения товаров."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
    tip: b("One invoice covers one shipment. Sila flags an invoice number already used on another file.", "الفاتورة الواحدة لشحنة واحدة، وتنبّه صلة إلى رقم فاتورة استُخدم في ملف آخر.", "Один инвойс охватывает одну поставку. Sila отмечает номер инвойса, уже использованный в другом досье."),
  },
  PL: {
    what: b("What is in each package, so customs and the warehouse can match it to the goods.", "محتوى كل طرد، لتطابقه الجمارك والمستودع مع البضاعة.", "Что находится в каждом месте, чтобы таможня и склад могли сопоставить его с товарами."),
    shows: [
      b("Number and type of packages, with their marks", "عدد الطرود ونوعها وعلاماتها", "Количество и вид мест, с маркировкой"),
      b("Net and gross weight per line and in total", "الوزن الصافي والقائم لكل بند وإجمالاً", "Вес нетто и брутто по строкам и итого"),
      b("Container numbers, once known", "أرقام الحاويات عند معرفتها", "Номера контейнеров, когда они известны"),
    ],
    who: b("The exporter, stamped.", "المصدّر، مختومة.", "Экспортер, с печатью."),
    you: b("You issue and stamp it.", "تصدرونها وتختمونها.", "Вы выставляете его и ставите печать."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
    tip: b("Not needed once the invoice gives each line's packages and gross and net weight (EAEU Customs Code, Art. 108), but for food, an invoice shipped in parts or a credit that calls for it. Weights and package counts must agree with the invoice and the bill of lading; Sila compares them as they arrive.", "لا تلزم إذا ذكرت الفاتورة طرود كل بند ووزنه القائم والصافي (مدونة الجمارك للاتحاد، المادة 108)، إلا للأغذية أو لفاتورة تُشحن على أجزاء أو لاعتماد يطلبها. ويجب أن تتطابق الأوزان وعدد الطرود مع الفاتورة وسند الشحن، وتقارنها صلة فور وصولها.", "Не нужен, если в инвойсе указаны места, вес брутто и нетто по каждой строке (ТК ЕАЭС, ст. 108), кроме продовольствия, инвойса, отгружаемого частями, или аккредитива, который его требует. Вес и количество мест должны совпадать с инвойсом и коносаментом; Sila сравнивает их по мере поступления."),
  },
  COO: {
    what: b("Proof of where the goods were made. For the EAEU's tariff preference on goods of a developing or least developed country, a certificate on form A from that country's authorised body, or for a consignment of no more than EUR 5,000 the exporter's declaration of origin. For other goods the invoice states the origin, and a certificate is needed only where customs, an agency, a credit or a party asks for one.", "إثبات مكان صنع البضاعة. للأفضلية التعريفية للاتحاد على بضائع دولة نامية أو أقل نمواً، شهادة على النموذج A من الجهة المخولة في تلك الدولة، أو لشحنة لا تتجاوز 5,000 يورو إقرار المصدّر بالمنشأ. ولغيرها تذكر الفاتورة المنشأ، ولا تلزم الشهادة إلا إذا طلبتها الجمارك أو جهة رقابية أو اعتماد أو أحد الأطراف.", "Подтверждение места производства товаров. Для тарифной преференции ЕАЭС на товары развивающейся или наименее развитой страны — сертификат формы «А» уполномоченного органа этой страны, а для партии стоимостью не более 5 000 евро — декларация о происхождении товара экспортера. Для других товаров происхождение указывается в инвойсе, а сертификат нужен, только если его требует таможня, контролирующий орган, аккредитив или сторона."),
    shows: [
      b("Exporter and consignee, matching the invoice", "المصدّر والمرسل إليه، مطابقين للفاتورة", "Экспортер и грузополучатель, как в инвойсе"),
      b("The goods and their country of origin", "البضاعة وبلد منشئها", "Товары и страна их происхождения"),
      b("The issuing chamber's stamp and signature", "ختم الغرفة المصدِرة وتوقيعها", "Печать и подпись выдавшей палаты"),
    ],
    who: b("A chamber of commerce in the exporting country issues it. For animals and their products, Kuwait's embassy there attests it too.", "تصدرها غرفة تجارة في بلد التصدير، وتعتمدها سفارة الكويت هناك أيضاً للحيوانات ومنتجاتها.", "Его выдает торговая палата страны-экспортера."),
    you: b("A chamber of commerce in your country issues it. For animals and their products, Kuwait's embassy in your country attests it too.", "تصدرها غرفة تجارة في بلدكم، وتعتمدها سفارة الكويت لديكم أيضاً للحيوانات ومنتجاتها.", "Его выдает торговая палата вашей страны."),
    when: b("Before the goods ship; it must be in before the declaration.", "قبل الشحن، ويجب أن تكون متاحة قبل البيان.", "До отгрузки товаров; он должен поступить до декларации."),
  },
  BL: {
    what: b("The shipping line's receipt for the goods and the document of title: whoever holds the original collects the goods.", "إيصال الخط الملاحي بالبضاعة وسند ملكيتها، فمن يحمل الأصل يستلم البضاعة.", "Расписка судоходной линии в получении товаров и товарораспорядительный документ: товары получает держатель оригинала."),
    shows: [
      b("Ports, vessel and voyage, containers and seals", "الموانئ والسفينة والرحلة والحاويات والأختام", "Порты, судно и рейс, контейнеры и пломбы"),
      b("Packages and gross weight matching the invoice or packing list", "الطرود والوزن القائم مطابقين للفاتورة أو قائمة التعبئة", "Места и вес брутто, как в инвойсе или упаковочном листе"),
      b("The number of originals and the on-board date", "عدد النسخ الأصلية وتاريخ الشحن على متن السفينة", "Количество оригиналов и дата погрузки на борт"),
    ],
    who: b("The shipping line issues it. When a forwarder consolidates the cargo, it issues a house bill under the line's master bill, and at arrival the delivery order.", "يصدره الخط الملاحي. وعندما يجمّع وكيل الشحن البضاعة يصدر سند شحن فرعياً تحت سند الشحن الرئيسي للخط، ويصدر عند الوصول إذن التسليم.", "Его выдает судоходная линия. Если экспедитор консолидирует груз, он выдает домовой коносамент под мастер-коносаментом линии, а по прибытии — деливери-ордер."),
    when: b("When the goods are loaded. The originals then travel to the buyer by courier or through the bank, unless it is electronic.", "عند تحميل البضاعة، ثم تُرسل الأصول إلى المشتري بالبريد السريع أو عبر البنك، ما لم تكن إلكترونية.", "При погрузке товаров. Затем оригиналы идут покупателю курьером или через банк, если коносамент не электронный."),
    tip: b("Under advance payment, a sea waybill needs no originals at all.", "إذا دُفعت البضاعة مقدماً فلا يحتاج مستند الشحن البحري غير القابل للتداول إلى أصول.", "При авансовом платеже морской накладной оригиналы вообще не нужны."),
  },
  SWB: {
    what: b("The shipping line's receipt and contract for the goods. It is not a document of title: the line delivers to the consignee it names, with no originals to present.", "إيصال الخط الملاحي وعقده للبضاعة، وليست سند ملكية: يسلّم الخط البضاعة إلى المرسل إليه المسمّى فيها دون أصول تُقدَّم.", "Расписка и договор судоходной линии на перевозку товаров. Это не товарораспорядительный документ: линия выдает груз названному в ней грузополучателю без предъявления оригиналов."),
    shows: [
      b("Ports, vessel and voyage, containers and seals", "الموانئ والسفينة والرحلة والحاويات والأختام", "Порты, судно и рейс, контейнеры и пломбы"),
      b("Packages and gross weight matching the invoice or packing list", "الطرود والوزن القائم مطابقين للفاتورة أو قائمة التعبئة", "Места и вес брутто, как в инвойсе или упаковочном листе"),
      b("The on-board date", "تاريخ الشحن على متن السفينة", "Дата погрузки на борт"),
    ],
    who: b("The shipping line issues it, or the forwarder for its own house waybill.", "يصدره الخط الملاحي، أو وكيل الشحن لمستند الشحن الفرعي الخاص به.", "Ее выдает судоходная линия или экспедитор — для собственной домовой накладной."),
    when: b("When the goods are loaded.", "عند تحميل البضاعة.", "При погрузке товаров."),
  },
  EBL: {
    what: b("An electronic bill of lading: the document of title, issued and passed on in Sila instead of by courier.", "سند شحن إلكتروني: سند الملكية يصدر ويُنقل في صلة بدل البريد.", "Электронный коносамент: товарораспорядительный документ, выдаваемый и передаваемый в Sila вместо курьера."),
    who: b("The shipping line, or the forwarder for a house bill, issues it in Sila.", "يصدره الخط الملاحي، أو وكيل الشحن لسند الشحن الفرعي، في صلة.", "Его выдает в Sila судоходная линия или экспедитор — для домового коносамента."),
    when: b("When the goods are loaded. The exporter passes it to the importer, who surrenders it to the shipping agent to collect the goods.", "عند تحميل البضاعة، ينقلها المصدّر إلى المستورد، فيسلّمها إلى الوكيل الملاحي لاستلام البضاعة.", "При погрузке товаров. Экспортер передает его импортеру, который сдает его морскому агенту для получения товаров."),
  },
  AWB: {
    what: b("The airline's receipt and contract for the goods. It is not a document of title, so there are no originals to wait for.", "إيصال شركة الطيران وعقدها للبضاعة، وليست سند ملكية فلا أصول تُنتظر.", "Расписка и договор авиакомпании на перевозку товаров. Это не товарораспорядительный документ, поэтому ждать оригиналов не нужно."),
    shows: [b("Shipper and consignee, the airports and flight", "الشاحن والمرسل إليه والمطارات والرحلة", "Грузоотправитель и грузополучатель, аэропорты и рейс"), b("Pieces and weight matching the invoice or packing list", "القطع والوزن مطابقين للفاتورة أو قائمة التعبئة", "Места и вес, как в инвойсе или упаковочном листе")],
    who: b("The airline, or the forwarder for a house air waybill.", "شركة الطيران، أو وكيل الشحن لوثيقة شحن جوي فرعية.", "Авиакомпания или экспедитор — для домовой авианакладной."),
    when: b("When the goods fly.", "عند إقلاع الشحنة.", "При отправке товаров рейсом."),
  },
  CMR: {
    what: b("The road consignment note that travels with the truck.", "سند النقل البري الذي يرافق الشاحنة.", "Автотранспортная накладная, которая следует с грузовиком."),
    shows: [b("Sender, consignee and truck plate", "المرسل والمرسل إليه ولوحة الشاحنة", "Отправитель, грузополучатель и госномер грузовика"), b("Goods, packages and weight", "البضاعة والطرود والوزن", "Товары, места и вес")],
    who: b("The road carrier issues it, filled in with the exporter.", "يصدره الناقل البري بالتعاون مع المصدّر.", "Ее выдает автоперевозчик, заполняя вместе с экспортером."),
    when: b("When the truck leaves.", "عند انطلاق الشاحنة.", "При выезде грузовика."),
  },
  PRE: {
    what: b("The preliminary information on the goods, sent before the truck reaches the border so customs assesses its risks in advance (EAEU Customs Code, Art. 11; EEC Board Decision No. 56 of 2018).", "المعلومات المسبقة عن البضاعة، تُرسل قبل وصول الشاحنة إلى الحدود لتقيّم الجمارك مخاطرها مسبقاً (مدونة الجمارك للاتحاد، المادة 11؛ قرار مجلس اللجنة 56 لسنة 2018).", "Предварительная информация о товарах, направляемая до прибытия грузовика на границу, чтобы таможня заранее оценила риски (ТК ЕАЭС, ст. 11; Решение Коллегии ЕЭК № 56)."),
    who: b("The carrier, or the broker for it, in the customs system.", "الناقل، أو المخلّص عنه، في النظام الجمركي.", "Перевозчик или таможенный представитель по его поручению, в таможенной системе."),
    you: b("You send it in the customs system.", "ترسلونها في النظام الجمركي.", "Вы направляете ее в таможенной системе."),
    when: b("Before the truck reaches the border.", "قبل وصول الشاحنة إلى الحدود.", "До прибытия грузовика на границу."),
  },

  ARRIVAL: {
    what: b("The shipping agent's notice that the ship is due: what it charges before it releases the goods, and how long the goods and the container stay free.", "إشعار الوكيل الملاحي بقرب وصول السفينة: رسومه قبل الإفراج عن البضاعة، والمدة المجانية للبضاعة والحاوية.", "Уведомление морского агента о скором прибытии судна: какие сборы он взимает до выдачи товаров и сколько товары и контейнер остаются бесплатными."),
    shows: [
      b("The vessel, voyage and bill of lading number", "السفينة والرحلة ورقم سند الشحن", "Судно, рейс и номер коносамента"),
      b("The charges to pay before the delivery order: delivery order fee, port charges, and freight if it wasn't prepaid", "الرسوم المستحقة قبل إذن التسليم: رسم الإذن ورسوم الميناء وأجرة الشحن إن لم تُدفع مسبقاً", "Сборы, оплачиваемые до деливери-ордера: сбор за деливери-ордер, портовые сборы и фрахт, если он не оплачен заранее"),
      b("The last free day at the port, and the day the empty container must be back", "آخر يوم مجاني في الميناء، وموعد إعادة الحاوية فارغة", "Последний бесплатный день в порту и день, к которому порожний контейнер должен быть возвращен"),
    ],
    who: b("The carrier's agent at the arrival port.", "وكيل الناقل في ميناء الوصول.", "Агент перевозчика в порту прибытия."),
    when: b("A few days before the ship arrives.", "قبل وصول السفينة بأيام.", "За несколько дней до прибытия судна."),
    tip: b("Storage starts after the free days at the port, and the shipping line charges for the container until it comes back empty. The file counts down both.", "تبدأ رسوم التخزين بعد الأيام المجانية في الميناء، ويحتسب الخط الملاحي أجرة الحاوية حتى تعود فارغة، ويعدّ الملف المدتين تنازلياً.", "Хранение начинается после бесплатных дней в порту, а судоходная линия начисляет плату за контейнер, пока он не вернется порожним. Досье ведет обратный отсчет обоих сроков."),
  },
  DO: {
    what: b("The shipping agent's release to collect the goods from the port. The declaration is made against it.", "إذن الوكيل الملاحي لاستلام البضاعة من الميناء، ويُقدَّم البيان مقابله.", "Распоряжение морского агента о выдаче товаров из порта. Декларация подается на его основании."),
    who: b("The shipping agent, once the freight and local charges are paid: against the endorsed original bill of lading with a Civil ID copy, or the electronic bill of lading surrendered in Sila; with a sea waybill or a telex release, to the consignee named, with no original.", "الوكيل الملاحي، بعد دفع أجور الشحن والرسوم المحلية: مقابل أصل سند الشحن المظهّر مع صورة البطاقة المدنية، أو سند الشحن الإلكتروني المسلّم في صلة؛ ومع مستند الشحن البحري غير القابل للتداول أو الإفراج البرقي، إلى المرسل إليه المذكور دون أصل.", "Морской агент после оплаты фрахта и местных сборов: по индоссированному оригиналу коносамента с копией гражданского удостоверения личности или по электронному коносаменту, сданному в Sila; при морской накладной или телекс-релизе — названному грузополучателю, без оригинала."),
    you: b("You issue it once the freight and local charges are paid: against the endorsed original bill of lading with a Civil ID copy, or the electronic bill of lading surrendered in Sila; with a sea waybill or a telex release, to the consignee named, with no original.", "تصدرونه بعد دفع أجور الشحن والرسوم المحلية: مقابل أصل سند الشحن المظهّر مع صورة البطاقة المدنية، أو سند الشحن الإلكتروني المسلّم في صلة؛ ومع مستند الشحن البحري غير القابل للتداول أو الإفراج البرقي، إلى المرسل إليه المذكور دون أصل.", "Вы выдаете его после оплаты фрахта и местных сборов: по индоссированному оригиналу коносамента с копией гражданского удостоверения личности или по электронному коносаменту, сданному в Sila; при морской накладной или телекс-релизе — названному грузополучателю, без оригинала."),
    when: b("When the goods arrive.", "عند وصول البضاعة.", "По прибытии товаров."),
  },
  INSCERT: {
    what: b("Proof the goods are insured while they travel. On CIF and CIP terms the seller arranges it for the buyer.", "إثبات تأمين البضاعة أثناء نقلها، ويرتّبه البائع للمشتري في شرطي CIF وCIP.", "Подтверждение того, что товары застрахованы в пути. При условиях CIF и CIP страхование организует продавец для покупателя."),
    shows: [b("The goods, voyage and the insured value (at least 110% of the invoice)", "البضاعة والرحلة والقيمة المؤمَّنة (110% من الفاتورة على الأقل)", "Товары, рейс и страховая стоимость (не менее 110% инвойса)"), b("The buyer, or its order, as the party to be paid in a claim", "المشتري أو من يحدده مستفيداً من التعويض", "Покупатель или его приказу — как сторона, получающая выплату по претензии")],
    who: b("The supplier's insurer, through the supplier.", "شركة التأمين لدى المورد، عبر المورد.", "Страховщик поставщика, через поставщика."),
    you: b("Your insurer issues it, and you send it on.", "تصدرها شركة التأمين لديكم، وترسلونها أنتم.", "Его выдает ваш страховщик, а вы его пересылаете."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  IL: {
    what: b("The importer's licence from the Ministry of Commerce and Industry. Valid one year and covers many shipments.", "رخصة المستورد من وزارة التجارة والصناعة، صالحة سنة وتغطي شحنات كثيرة.", "Лицензия импортера, выданная Министерством торговли и промышленности. Действует один год и охватывает много поставок."),
    who: b("The Ministry of Commerce and Industry.", "وزارة التجارة والصناعة.", "Министерство торговли и промышленности."),
    when: b("Kept in your company papers and added to every file.", "محفوظة في أوراق شركتكم وتُضاف إلى كل ملف.", "Хранится в документах вашей компании и добавляется в каждое досье."),
    tip: b("The licence holder must be named as consignee on the bill of lading.", "يجب ذكر صاحب الرخصة مرسلاً إليه في سند الشحن.", "Владелец лицензии должен быть указан грузополучателем в коносаменте."),
  },
  CR: {
    what: b("The company's commercial registration.", "السجل التجاري للشركة.", "Коммерческая регистрация компании."),
    who: b("The Ministry of Commerce and Industry.", "وزارة التجارة والصناعة.", "Министерство торговли и промышленности."),
    when: b("Kept in your company papers and added to every file.", "محفوظ في أوراق شركتكم ويُضاف إلى كل ملف.", "Хранится в документах вашей компании и добавляется в каждое досье."),
  },
  SIG: {
    what: b("The Chamber of Commerce's record of who may sign for the company. Customs asks for it on every declaration.", "سجل غرفة التجارة لمن يحق له التوقيع عن الشركة، وتطلبه الجمارك في كل بيان.", "Запись торговой палаты о том, кто вправе подписывать от имени компании. Таможня требует ее для каждой декларации."),
    who: b("The Kuwait Chamber of Commerce and Industry.", "غرفة تجارة وصناعة الكويت.", "Торгово-промышленная палата Российской Федерации."),
    when: b("Kept in your company papers. Sila warns you before it expires.", "محفوظ في أوراق شركتكم، وتنبّهكم صلة قبل انتهائه.", "Хранится в документах вашей компании. Sila предупредит вас до истечения срока."),
  },
  MANDATE: {
    what: b("Your appointment of the customs broker, in place of the paper letter of representation. It covers every shipment you give that broker, until either of you ends it.", "تفويضكم للمخلّص الجمركي بدلاً من خطاب التمثيل الورقي، ويغطّي كل شحنة تسلّمونها لذلك المخلّص حتى تنهوه أنتم أو هو.", "Ваше назначение таможенного представителя вместо бумажного письма о представительстве. Оно охватывает каждую поставку, которую вы поручаете этому представителю, пока один из вас его не прекратит."),
    who: b("The importer signs it in Sila once per broker. Each shipment it gives that broker carries a copy of it. Nothing is uploaded.", "يوقّعه المستورد في صلة مرة واحدة لكل مخلّص، وتحمل كل شحنة يسلّمها له نسخة منه، دون رفع أي مستند.", "Импортер подписывает его в Sila один раз для каждого таможенного представителя. Каждая поставка, поручаемая этому представителю, содержит его копию. Ничего не загружается."),
    you: b("You sign it in Sila once per broker. Each shipment you give that broker carries a copy of it. Nothing is uploaded.", "توقّعونه في صلة مرة واحدة لكل مخلّص، وتحمل كل شحنة تسلّمونها له نسخة منه، دون رفع أي مستند.", "Вы подписываете его в Sila один раз для каждого таможенного представителя. Каждая поставка, которую вы поручаете этому представителю, содержит его копию. Ничего не загружается."),
    when: b("Before the declaration: the customs representative declares under it (EAEU Customs Code Arts. 401, 405).", "Before the declaration: the customs representative declares under it (EAEU Customs Code Arts. 401, 405).", "До подачи декларации: таможенный представитель декларирует на его основании (ст. 401, 405 ТК ЕАЭС)."),
  },
  COC: {
    what: b("The certificate of conformity under the EAEU's technical regulations, issued by an accredited certification body and entered in Rosaccreditation's register. Customs releases the goods against its number in the declaration.", "The certificate of conformity under the EAEU's technical regulations, issued by an accredited certification body and entered in Rosaccreditation's register. Customs releases the goods against its number in the declaration.", "Сертификат соответствия техническим регламентам ЕАЭС, выданный аккредитованным органом по сертификации и внесенный в реестр Росаккредитации. Таможня выпускает товары по его номеру в декларации."),
    shows: [b("The goods and their models, matching the invoice", "The goods and their models, matching the invoice", "Товары и их модели, как в инвойсе"), b("The technical regulations they conform to", "The technical regulations they conform to", "Технические регламенты, которым они соответствуют"), b("Its registration number and validity", "Its registration number and validity", "Регистрационный номер и срок действия")],
    who: b("An accredited certification body, to an applicant registered in the EAEU: the manufacturer's representative or the importer.", "An accredited certification body, to an applicant registered in the EAEU: the manufacturer's representative or the importer.", "Аккредитованный орган по сертификации — заявителю, зарегистрированному в ЕАЭС: представителю изготовителя или импортеру."),
    you: b("You, as the applicant, or the manufacturer's representative in the EAEU: the certification body tests samples and assesses the production.", "You, as the applicant, or the manufacturer's representative in the EAEU: the certification body tests samples and assesses the production.", "Вы как заявитель или представитель изготовителя в ЕАЭС: орган по сертификации испытывает образцы и оценивает производство."),
    when: b("Before the declaration.", "Before the declaration.", "До подачи декларации."),
  },
  TYPE: {
    what: b("The vehicle type approval (ОТТС), issued to the manufacturer, or the safety certificate of one vehicle's design (СБКТС), under ТР ТС 018/2011.", "The vehicle type approval (ОТТС), issued to the manufacturer, or the safety certificate of one vehicle's design (СБКТС), under ТР ТС 018/2011.", "Одобрение типа транспортного средства (ОТТС), выданное изготовителю, или свидетельство о безопасности конструкции транспортного средства (СБКТС) по ТР ТС 018/2011."),
    who: b("The manufacturer holds the type approval; an accredited testing laboratory issues the vehicle's safety certificate.", "The manufacturer holds the type approval; an accredited testing laboratory issues the vehicle's safety certificate.", "ОТТС оформляется на изготовителя; СБКТС выдает аккредитованная испытательная лаборатория."),
    you: b("You give a copy of the manufacturer's type approval, or obtain the vehicle's safety certificate.", "You give a copy of the manufacturer's type approval, or obtain the vehicle's safety certificate.", "Вы представляете копию ОТТС изготовителя или оформляете СБКТС на транспортное средство."),
    when: b("Before the declaration.", "Before the declaration.", "До подачи декларации."),
  },
  DOCONF: {
    what: b("The declaration of conformity under the EAEU's technical regulations: the applicant declares the goods conform, on test reports, and registers it in Rosaccreditation's register. Customs releases the goods against its number in the declaration.", "The declaration of conformity under the EAEU's technical regulations: the applicant declares the goods conform, on test reports, and registers it in Rosaccreditation's register. Customs releases the goods against its number in the declaration.", "Декларация о соответствии техническим регламентам ЕАЭС: заявитель декларирует соответствие на основании протоколов испытаний и регистрирует ее в реестре Росаккредитации. Таможня выпускает товары по ее номеру в декларации."),
    shows: [b("The goods, matching the invoice", "The goods, matching the invoice", "Товары, как в инвойсе"), b("The technical regulations they conform to, and the test reports behind it", "The technical regulations they conform to, and the test reports behind it", "Технические регламенты, которым они соответствуют, и протоколы испытаний"), b("Its registration number and validity", "Its registration number and validity", "Регистрационный номер и срок действия")],
    who: b("An applicant registered in the EAEU: the manufacturer's representative or the importer.", "An applicant registered in the EAEU: the manufacturer's representative or the importer.", "Заявитель, зарегистрированный в ЕАЭС: представитель изготовителя или импортер."),
    you: b("You, as the applicant, on test reports from an accredited laboratory.", "You, as the applicant, on test reports from an accredited laboratory.", "Вы как заявитель — на основании протоколов испытаний аккредитованной лаборатории."),
    when: b("Before the declaration.", "Before the declaration.", "До подачи декларации."),
  },
  PHYTO: {
    what: b("The exporting country's phytosanitary certificate that the plants or plant products are free of the EAEU's quarantine pests. Rosselkhoznadzor checks it at the point of entry.", "The exporting country's phytosanitary certificate that the plants or plant products are free of the EAEU's quarantine pests. Rosselkhoznadzor checks it at the point of entry.", "Фитосанитарный сертификат страны-экспортера о том, что растения или растительная продукция свободны от карантинных объектов ЕАЭС. Россельхознадзор проверяет его в пункте пропуска."),
    who: b("The national plant protection organisation of the exporting country, through the exporter.", "The national plant protection organisation of the exporting country, through the exporter.", "Национальная организация по карантину и защите растений страны-экспортера, через экспортера."),
    you: b("You obtain it from the plant protection organisation of your country.", "You obtain it from the plant protection organisation of your country.", "Вы получаете его в организации по карантину и защите растений вашей страны."),
    when: b("Before the goods ship.", "Before the goods ship.", "До отгрузки товаров."),
  },
  VET: {
    what: b("The exporting country's veterinary certificate for the consignment, in the form agreed for the EAEU: the animals or animal products, their origin, and the veterinary requirements they meet. Rosselkhoznadzor checks it at the point of entry.", "The exporting country's veterinary certificate for the consignment, in the form agreed for the EAEU: the animals or animal products, their origin, and the veterinary requirements they meet. Rosselkhoznadzor checks it at the point of entry.", "Ветеринарный сертификат страны-экспортера на партию по форме, согласованной для ЕАЭС: животные или продукция животного происхождения, их происхождение и выполнение ветеринарных требований. Россельхознадзор проверяет его в пункте пропуска."),
    who: b("The veterinary service of the exporting country, through the exporter.", "The veterinary service of the exporting country, through the exporter.", "Ветеринарная служба страны-экспортера, через экспортера."),
    you: b("You obtain it from the veterinary service of your country.", "You obtain it from the veterinary service of your country.", "Вы получаете его в ветеринарной службе вашей страны."),
    when: b("Before the goods ship.", "Before the goods ship.", "До отгрузки товаров."),
  },
  CITES: {
    what: b("The exporting country's permit under the Convention on International Trade in Endangered Species (CITES); Rosprirodnadzor issues the import permit for the species.", "The exporting country's permit under the Convention on International Trade in Endangered Species (CITES); Rosprirodnadzor issues the import permit for the species.", "Разрешение страны-экспортера по Конвенции о международной торговле видами дикой фауны и флоры (СИТЕС); разрешение на ввоз вида выдает Росприроднадзор."),
    who: b("The CITES authority of the exporting country, through the exporter.", "The CITES authority of the exporting country, through the exporter.", "Административный орган СИТЕС страны-экспортера, через экспортера."),
    you: b("You obtain it from your country's CITES authority.", "You obtain it from your country's CITES authority.", "Вы получаете его в административном органе СИТЕС вашей страны."),
    when: b("Before the goods ship.", "Before the goods ship.", "До отгрузки товаров."),
  },
  AGENCY: {
    what: b("A licence, permit or conclusion another body issues before these goods are imported, as the EAEU's single list of goods under bans or restrictions sets: the Ministry of Industry and Trade's licence, the FSB's notification for encryption, Roskomnadzor's conclusion for radio equipment.", "A licence, permit or conclusion another body issues before these goods are imported, as the EAEU's single list of goods under bans or restrictions sets: the Ministry of Industry and Trade's licence, the FSB's notification for encryption, Roskomnadzor's conclusion for radio equipment.", "Лицензия, разрешение или заключение, которое другой орган выдает до ввоза этих товаров, как устанавливает Единый перечень товаров, к которым применяются запреты или ограничения: лицензия Минпромторга, нотификация ФСБ на шифровальные средства, заключение Роскомнадзора на радиоэлектронные средства."),
    who: b("Applied for by the importer at the body the item names.", "Applied for by the importer at the body the item names.", "Импортер обращается в орган, указанный в позиции."),
    you: b("You apply at the body the item names, and put its document on the file.", "You apply at the body the item names, and put its document on the file.", "Вы обращаетесь в указанный орган и прикладываете его документ к досье."),
    when: b("Before the declaration.", "Before the declaration.", "До подачи декларации."),
  },
  PAAF: {
    what: b("Rosselkhoznadzor's permit to import live animals, their genetic material or feed, applied for in FGIS Argus. It sets the conditions the exporting country's veterinary certificate must meet.", "Rosselkhoznadzor's permit to import live animals, their genetic material or feed, applied for in FGIS Argus. It sets the conditions the exporting country's veterinary certificate must meet.", "Разрешение Россельхознадзора на ввоз живых животных, генетического материала или кормов, оформляемое во ФГИС «Аргус». Оно устанавливает условия, которым должен отвечать ветеринарный сертификат страны-экспортера."),
    shows: [PAAF_GOODS, b("The conditions the exporting country's veterinary certificate must meet", "The conditions the exporting country's veterinary certificate must meet", "Условия, которым должен отвечать ветеринарный сертификат страны-экспортера")],
    who: b("The importer applies to Rosselkhoznadzor in FGIS Argus, and sends the permit to the supplier.", "The importer applies to Rosselkhoznadzor in FGIS Argus, and sends the permit to the supplier.", "Импортер подает заявление в Россельхознадзор во ФГИС «Аргус» и направляет разрешение поставщику."),
    you: b("You apply to Rosselkhoznadzor in FGIS Argus, and send the permit to your supplier.", "You apply to Rosselkhoznadzor in FGIS Argus, and send the permit to your supplier.", "Вы подаете заявление в Россельхознадзор во ФГИС «Аргус» и направляете разрешение поставщику."),
    when: b("Before the goods ship.", "Before the goods ship.", "До отгрузки товаров."),
  },
  MOH: {
    what: b("The registration certificate of a medicine (the Ministry of Health) or of a medical device (Roszdravnadzor): only registered medicines and devices are imported for circulation.", "The registration certificate of a medicine (the Ministry of Health) or of a medical device (Roszdravnadzor): only registered medicines and devices are imported for circulation.", "Регистрационное удостоверение лекарственного препарата (Минздрав России) или медицинского изделия (Росздравнадзор): для обращения ввозятся только зарегистрированные."),
    who: b("The holder of the registration: the manufacturer or its representative; the importer has a copy.", "The holder of the registration: the manufacturer or its representative; the importer has a copy.", "Держатель регистрационного удостоверения — изготовитель или его представитель; у импортера есть копия."),
    you: b("You give a copy from the holder of the registration, its number as the state register shows it.", "You give a copy from the holder of the registration, its number as the state register shows it.", "Вы представляете копию от держателя удостоверения с номером, как он указан в государственном реестре."),
    when: b("Before the goods ship.", "Before the goods ship.", "До отгрузки товаров."),
  },
  SGR: {
    what: b("The certificate of state registration of a product the EAEU's single sanitary requirements name: it shows the product meets them, and stands in the EEC's single register.", "The certificate of state registration of a product the EAEU's single sanitary requirements name: it shows the product meets them, and stands in the EEC's single register.", "Свидетельство о государственной регистрации продукции, названной в Едином перечне: подтверждает соответствие единым санитарным требованиям и внесено в Единый реестр ЕЭК."),
    who: b("Rospotrebnadzor issues it to the manufacturer or the importer.", "Rospotrebnadzor issues it to the manufacturer or the importer.", "Выдает Роспотребнадзор изготовителю или импортеру."),
    you: b("You apply to Rospotrebnadzor, or give the number of the manufacturer's registration.", "You apply to Rospotrebnadzor, or give the number of the manufacturer's registration.", "Вы обращаетесь в Роспотребнадзор или указываете номер СГР изготовителя."),
    when: b("Before the declaration.", "Before the declaration.", "До подачи декларации."),
  },
};

/** By air the delivery order comes from the airline's cargo agent at the airport, against the air waybill. */
const BY_MODE: Partial<Record<string, Partial<Record<DocType, Partial<Sheet>>>>> = {
  air: {
    DO: {
      what: b("The airline's release to collect the goods from the airport cargo terminal. The declaration is made against it.", "إذن شركة الطيران لاستلام البضاعة من مبنى الشحن الجوي، ويُقدَّم البيان مقابله.", "Распоряжение авиакомпании о выдаче товаров из грузового терминала аэропорта. Декларация подается на его основании."),
      who: b("The airline's cargo agent at the airport, once its charges are paid and the air waybill is presented.", "وكيل الشحن الجوي لشركة الطيران في المطار، بعد دفع رسومه وتقديم وثيقة الشحن الجوي.", "Грузовой агент авиакомпании в аэропорту после оплаты его сборов и предъявления авианакладной."),
      you: b("You issue it once your charges are paid and the air waybill is presented.", "تصدرونه بعد دفع رسومكم وتقديم وثيقة الشحن الجوي.", "Вы выдаете его после оплаты ваших сборов и предъявления авианакладной."),
      when: b("When the flight lands.", "عند هبوط الرحلة.", "При посадке рейса."),
    },
  },
};
/** What a document is, who issues it and when, for this file's transport. */
export function sheetFor(type: DocType, mode: string): Sheet | undefined {
  const g = SHEET[type];
  const o = BY_MODE[mode]?.[type];
  return g && o ? { ...g, ...o } : g;
}

/**
 * What the bill's issuer is asked for: the form the file records. A file opened before the form was recorded is advised
 * by how the goods are paid for: with the goods already paid for, a sea waybill (no originals at all); through the
 * banks, paper; otherwise an electronic bill of lading, transferred in the file.
 */
export function blPreference(s: { mode: string; payment?: string; billKind?: string }): Bi | undefined {
  if (s.mode !== "sea") return undefined;
  // the form the buyer and seller agreed, as the importer recorded it
  if (s.billKind === "ebl") return b("Agreed as an eBL, issued in Sila: title passes in the file, with nothing to courier.", "اتُّفق على سند شحن إلكتروني يصدر في صلة: تنتقل الملكية في الملف دون بريد.", "Согласовано как электронный коносамент, выданный в Sila: право собственности переходит в досье, без курьера.");
  if (s.billKind === "paper") return b("Agreed as a paper bill of lading: the originals follow by courier or through the banks.", "اتُّفق على سند شحن ورقي: تتبعه الأصول بالبريد السريع أو عبر البنوك.", "Согласовано как бумажный коносамент: оригиналы следуют курьером или через банки.");
  if (s.billKind === "swb") return b("Agreed as a sea waybill: no originals to send.", "اتُّفق على مستند شحن بحري غير قابل للتداول: لا أصول تُرسل.", "Согласовано как морская накладная: оригиналы отправлять не нужно.");
  return s.payment === "advance"
    ? b("As the goods are paid in advance, a sea waybill is enough: no originals to courier.", "بما أن البضاعة مدفوعة مقدماً تكفي مستند شحن بحري غير قابل للتداول: لا أصول تُرسل بالبريد.", "Поскольку товары оплачены авансом, достаточно морской накладной: оригиналы курьером не отправляются.")
    : s.payment === "cad" || s.payment === "lc"
      ? b("Paid through the banks: the line or forwarder issues a paper bill of lading, and the originals go through the banks.", "الدفع عبر البنوك: يصدر الخط أو وكيل الشحن سند شحن ورقي، وتمر الأصول عبر البنوك.", "Оплата через банки: линия или экспедитор выдает бумажный коносамент, и оригиналы идут через банки.")
      : b("On open account, ask the line or forwarder to issue an eBL in Sila: you hold title until paid, then transfer it to the buyer, with nothing to courier.", "بالحساب المفتوح اطلبوا من الخط أو وكيل الشحن إصدار سند شحن إلكتروني في صلة: تحتفظون بالملكية حتى الدفع ثم تنقلونها إلى المشتري دون بريد.", "При открытом счете попросите линию или экспедитора выдать электронный коносамент в Sila: право собственности остается у вас до оплаты, затем вы передаете его покупателю, без курьера.");
}

const CARRIAGE: readonly DocType[] = [...DOC_GROUPS.sea, ...DOC_GROUPS.air, ...DOC_GROUPS.road];

/**
 * Whom the file's transport document is consigned to, as its payment terms make it (TRADE-FLOWS §5): under a credit, to
 * the order of the issuing bank, or consigned to it by air and road (the credit says which); under a collection, a bill
 * to the shipper's order endorsed in blank, and by air or road the importer, or the collecting bank only where it
 * agreed (URC 522, Art. 10(a)); otherwise the importer, the licence holder (a bill may also be made out to order).
 */
export function consigneeLine(st: Pick<State, "docs" | "orgs">, s: Shipment): Bi {
  const imp = st.orgs[s.importer]?.short ?? b("the importer", "المستورد", "импортер");
  const bank = creditBank(st, s), bn = bank ? st.orgs[bank]?.short : undefined;
  const bill = s.mode === "sea" && s.billKind !== "swb";
  if (s.payment === "lc") return bill
    ? b(`Consignee: to the order of ${bn?.en ?? "the issuing bank"}, as the letter of credit says`, `المرسل إليه: لأمر ${bn?.ar ?? "البنك المصدِر"}، كما ينص الاعتماد`, `Грузополучатель: приказу ${bn ? ruOf(bn) : "банка-эмитента"}, как указано в аккредитиве`)
    : b(`Consignee: ${bn?.en ?? "the issuing bank"}, as the letter of credit says, with ${imp.en} to be notified`, `المرسل إليه: ${bn?.ar ?? "البنك المصدِر"}، كما ينص الاعتماد، مع إخطار ${imp.ar}`, `Грузополучатель: ${bn ? ruOf(bn) : "банк-эмитент"}, как указано в аккредитиве; уведомляемая сторона — ${ruOf(imp)}`);
  if (s.payment === "cad") return bill
    ? b("Consignee: to the shipper's order, endorsed in blank, so the bill passes through the banks", "المرسل إليه: لأمر الشاحن، مظهّرة على بياض، لتمر سند الشحن عبر البنوك", "Грузополучатель: приказу грузоотправителя, с бланковым индоссаментом, чтобы коносамент прошел через банки")
    : spelled(renderBi(msg("guideRules.consigneeLine.1", { imp: { text: imp } })));
  return bill
    ? spelled(renderBi(msg("guideRules.consigneeLine.2", { imp: { text: imp } })))
    : spelled(renderBi(msg("guideRules.consigneeLine.3", { imp: { text: imp } })));
}

/** Who issues a transport document, as the file books the transport: a forwarder's house bill only where one carries. */
const ISSUER: Partial<Record<DocType, Bi>> = {
  BL: b("The shipping line issues it.", "يصدره الخط الملاحي.", "Его выдает судоходная линия."),
  SWB: b("The shipping line issues it.", "يصدره الخط الملاحي.", "Его выдает судоходная линия."),
  EBL: b("The shipping line issues it in Sila.", "يصدره الخط الملاحي في صلة.", "Его выдает судоходная линия в Sila."),
  AWB: b("The airline issues it.", "تصدرها شركة الطيران.", "Ее выдает авиакомпания."),
};
/** By sea, how the shipping agent releases the goods, by the bill the file has. */
const RELEASE: Record<"paper" | "telex" | "swb" | "ebl", { who: Bi; you: Bi }> = {
  paper: { who: b("The shipping agent, once the freight and local charges are paid: against an original bill of lading, endorsed where it is made out to order, with a Civil ID copy.", "الوكيل الملاحي، بعد دفع أجور الشحن والرسوم المحلية: مقابل أصل سند الشحن، مظهّراً إن كان لأمر، مع صورة البطاقة المدنية.", "Морской агент после оплаты фрахта и местных сборов: по оригиналу коносамента, индоссированному, если он выписан приказу, с копией гражданского удостоверения личности."),
    you: b("You issue it once the freight and local charges are paid: against an original bill of lading, endorsed where it is made out to order, with a Civil ID copy.", "تصدرونه بعد دفع أجور الشحن والرسوم المحلية: مقابل أصل سند الشحن، مظهّراً إن كان لأمر، مع صورة البطاقة المدنية.", "Вы выдаете его после оплаты фрахта и местных сборов: по оригиналу коносамента, индоссированному, если он выписан приказу, с копией гражданского удостоверения личности.") },
  telex: { who: b("The shipping agent, once the freight and local charges are paid, to the consignee named: the bill was surrendered at origin (telex release), so no original is handed over.", "الوكيل الملاحي، بعد دفع أجور الشحن والرسوم المحلية، إلى المرسل إليه المذكور: سُلّم سند الشحن في بلد الشحن (إفراج برقي)، فلا أصل يُسلَّم.", "Морской агент после оплаты фрахта и местных сборов, названному грузополучателю: коносамент сдан в месте отправления (телекс-релиз), поэтому оригинал не передается."),
    you: b("You issue it once the freight and local charges are paid, to the consignee named: the bill was surrendered at origin (telex release), so no original is handed over.", "تصدرونه بعد دفع أجور الشحن والرسوم المحلية، إلى المرسل إليه المذكور: سُلّم سند الشحن في بلد الشحن (إفراج برقي)، فلا أصل يُسلَّم.", "Вы выдаете его после оплаты фрахта и местных сборов названному грузополучателю: коносамент сдан в месте отправления (телекс-релиз), поэтому оригинал не передается.") },
  swb: { who: b("The shipping agent, once the freight and local charges are paid, to the consignee the sea waybill names, with no original.", "الوكيل الملاحي، بعد دفع أجور الشحن والرسوم المحلية، إلى المرسل إليه المسمّى في مستند الشحن البحري غير القابل للتداول، دون أصل.", "Морской агент после оплаты фрахта и местных сборов, грузополучателю, названному в морской накладной, без оригинала."),
    you: b("You issue it once the freight and local charges are paid, to the consignee the sea waybill names, with no original.", "تصدرونه بعد دفع أجور الشحن والرسوم المحلية، إلى المرسل إليه المسمّى في مستند الشحن البحري غير القابل للتداول، دون أصل.", "Вы выдаете его после оплаты фрахта и местных сборов грузополучателю, названному в морской накладной, без оригинала.") },
  ebl: { who: b("The shipping agent, once the freight and local charges are paid, against the eBL surrendered for delivery.", "الوكيل الملاحي، بعد دفع أجور الشحن والرسوم المحلية، مقابل تسليم سند الشحن الإلكتروني لاستلام البضاعة.", "Морской агент после оплаты фрахта и местных сборов, по электронному коносаменту, сданному для выдачи груза."),
    you: b("You issue it once the freight and local charges are paid, against the eBL surrendered for delivery.", "تصدرونه بعد دفع أجور الشحن والرسوم المحلية، مقابل تسليم سند الشحن الإلكتروني لاستلام البضاعة.", "Вы выдаете его после оплаты фрахта и местных сборов по электронному коносаменту, сданному для выдачи груза.") },
};
/** The transport document a file's consignee is named on, by its mode and bill. */
const carriedOn = (s: Pick<Shipment, "mode" | "billKind">): Bi =>
  s.mode === "air" ? b("air waybill", "وثيقة الشحن الجوي", "авианакладная") : s.mode === "land" ? b("road consignment note", "سند النقل البري", "автотранспортная накладная") : s.billKind === "swb" ? b("sea waybill", "مستند الشحن البحري غير القابل للتداول", "морская накладная") : b("bill of lading", "سند الشحن", "коносамент");

/**
 * A document's sheet as it reads on one file: the transport document the parties agreed (a sea waybill's own sheet, an
 * eBL's), its issuer as the file books the transport, how the goods are released against it, and no advice on forms the
 * file didn't choose. Without a file, the general sheet.
 */
export function sheetAs(s: (Pick<Shipment, "mode" | "billKind" | "originals" | "forwarder"> & Partial<Pick<Shipment, "lines" | "origin" | "bulk">>) | undefined, type: DocType): Sheet | undefined {
  if (!s) return SHEET[type];
  const sea = s.mode === "sea";
  // the bill by the form the parties agreed for it (catalog.ts billForm)
  const kind = billForm(s, type);
  // (a sea waybill has its own sheet; an eBL's adds to the bill's, showing what a waybill shows)
  const g0 = kind === type ? sheetFor(type, s.mode)
    : kind === "SWB" ? sheetFor(kind, s.mode)
    : SHEET[type] && SHEET[kind] ? { ...SHEET[type], ...SHEET[kind], shows: SHEET.SWB?.shows } : sheetFor(type, s.mode);
  if (!g0) return g0;
  const g: Sheet = { ...g0 };
  if (!s.forwarder && ISSUER[kind]) g.who = ISSUER[kind]!;
  // a charter party bill for bulk: the vessel's owners, or their agent for the master, as its row says (link-words.ts
  // issuerWords; UCP 600 Art. 22), never the shipping line (manual run M10, F105)
  if (sea && s.bulk && kind === "BL") g.who = CHARTER_BILL_ISSUER;
  if (type === "BL" && sea && s.billKind) {
    // the form is agreed: no advice on the others
    g.tip = undefined;
    if (s.billKind === "paper") g.when = telexRelease(s)
      ? b("When the goods are loaded. It is surrendered at origin (telex release): no originals travel.", "عند تحميل البضاعة، وتُسلَّم في بلد الشحن (إفراج برقي) فلا أصول تُرسل.", "При погрузке товаров. Он сдается в месте отправления (телекс-релиз): оригиналы не отправляются.")
      : b("When the goods are loaded. The originals then travel to the buyer by courier or through the banks.", "عند تحميل البضاعة، ثم تُرسل الأصول إلى المشتري بالبريد السريع أو عبر البنوك.", "При погрузке товаров. Затем оригиналы идут покупателю курьером или через банки.");
  }
  if (type === "DO" && sea && s.billKind) Object.assign(g, RELEASE[s.billKind === "paper" && telexRelease(s) ? "telex" : s.billKind]);
  const variants = BY_REQUIREMENT[type];
  if (variants && s.lines && s.origin) {
    const rule = RULES.find((r) => r.layer === "goods" && r.type === type && r.law && r.law.length > 1);
    const here = rule ? askedHere(rule, { lines: s.lines, origin: s.origin, mode: s.mode }).flatMap((q) => (variants[q.id] ? [{ q, v: variants[q.id]! }] : [])) : [];
    // one requirement asks it here: as that one says, citing what the registry cites for it; several: what each must show
    if (here.length === 1) { const { q, v } = here[0]; Object.assign(g, v, v.what ? { what: citing(v.what, q.cite) } : {}); }
    else if (here.length > 1) g.shows = [...new Map(here.flatMap(({ v }) => v.shows ?? g.shows ?? []).map((x) => [x.en, x])).values()];
  }
  // who issues the certificate of origin: one answer (cooIssuer)
  if (type === "COO") { const i = cooIssuer(s); if (i) Object.assign(g, { who: i.who, you: i.you }, i.ministry ? { shows: (g.shows ?? []).map((x) => (/chamber/i.test(x.en) ? b("The issuing ministry's stamp and signature", "ختم الوزارة المصدِرة وتوقيعها", "Печать и подпись выдавшего министерства") : x)) } : {}); }
  if (type === "IL" && g.tip) { const on = carriedOn(s); g.tip = spelled(renderBi(msg("guideRules.sheetAs.1", { on: { text: on } }))); }
  return g;
}

/**
 * Who issues the certificate of origin on a file, as the supplier reads it ("you") and as everyone else does ("who"):
 * for the EAEU's tariff preference, the authorised body of the country the goods are of, on form A; otherwise a chamber
 * of commerce, in the country the goods were made in where they ship from another (Egyptian goods sold from a free zone
 * in the UAE: never the seller's country; manual run 2, 15 November), and Kuwait's embassy there attests it too only
 * where the veterinary quarantine asks it (G-COO-VET; antibiotic tablets read only who issues it, F17). Undefined: the
 * general sheet's words (SHEET.COO), for a file whose goods aren't known yet.
 */
function cooIssuer(s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "lines" | "origin">>): { who: Bi; you: Bi; ministry?: true } | undefined {
  const made = s.origin?.country;
  // goods of a country using the EAEU's tariff preferences, on its list: the certificate on form A, from that country's
  // authorised body (Решение Совета ЕЭК № 60, п. 27)
  const group = made ? originGroup(made) : "other", listed = group !== "other" && !!s.lines && !!tariffLines(s.lines)?.some((l) => l.pref?.[group]);
  if (listed) return { ministry: true,
    who: b("The exporting country's authorised body issues the certificate on form A, for goods made there.", "تصدر الجهة المخولة في بلد التصدير الشهادة على النموذج A للبضائع المصنوعة فيه.", "Сертификат формы «А» выдает уполномоченный орган страны-экспортера на товары, произведенные в ней."),
    you: b("Your country's authorised body issues the certificate on form A, for goods made there.", "تصدر الجهة المخولة في بلدكم الشهادة على النموذج A للبضائع المصنوعة فيه.", "Сертификат формы «А» выдает уполномоченный орган вашей страны на товары, произведенные в ней.") };
  if (!s.lines || !s.origin) return undefined;
  const trigger = RULES.find((r) => r.id === "G-COO-VET")?.when.trigger, kw = tariffLines(s.lines);
  if (!kw) return undefined;
  const vet = !!trigger && fileMeets(trigger, kw, factsOf({ mode: s.mode, origin: s.origin })) === true;
  const where = made && s.origin.from && s.origin.from !== made ? COUNTRY[made] ?? b(made, made) : undefined;
  if (!where) return vet ? undefined : { who: b("A chamber of commerce in the exporting country issues it.", "تصدرها غرفة تجارة في بلد التصدير.", "Его выдает торговая палата страны-экспортера."), you: b("A chamber of commerce in your country issues it.", "تصدرها غرفة تجارة في بلدكم.", "Его выдает торговая палата вашей страны.") };
  const said = vet ? spelled(renderBi(msg("guideRules.cooIssuer.1", { where: { text: where } })))
    : spelled(renderBi(msg("guideRules.cooIssuer.2", { where: { text: where } })));
  return { who: said, you: said };
}

/** The sheet for a document on this file, as it reads on it (sheetAs), with a transport document's consignee as the terms make it. */
export function sheetOn(st: Pick<State, "docs" | "orgs">, s: Shipment, type: DocType): Sheet | undefined {
  const g = sheetAs(s, type);
  return g && CARRIAGE.includes(type) ? { ...g, shows: [consigneeLine(st, s), ...(g.shows ?? [])] } : g;
}

/** A forwarder asked for the transport document: the line's or airline's, or its own house bill where it consolidates. */
const BY_FORWARDER: Record<"sea" | "air", Bi> = {
  sea: b("The shipping line issues it, or you do, as a house bill under its master bill where you consolidate the cargo.", "يصدره الخط الملاحي، أو تصدرونه أنتم سند شحن فرعياً تحت سند الشحن الرئيسي الصادر عنه حيث تجمّعون البضاعة.", "Его выдает судоходная линия или вы — как домовой коносамент под ее мастер-коносаментом, если вы консолидируете груз."),
  air: b("The airline issues it, or you do, as a house air waybill where you consolidate the cargo.", "تصدرها شركة الطيران، أو تصدرونها أنتم وثيقة شحن جوي فرعية حيث تجمّعون البضاعة.", "Ее выдает авиакомпания или вы — как домовую авианакладную, если вы консолидируете груз."),
};

/**
 * Who issues a document, as said to the party asked for it: in the second person where it is theirs to issue, obtain
 * or apply for. A transport document is the line's or the forwarder's to issue: a shipper uploading it is told who does.
 */
export function whoTo(g: Sheet, type: DocType, to?: { kind?: string; profile?: string }): Bi {
  if (!CARRIAGE.includes(type)) return g.you ?? g.who;
  const road = (DOC_GROUPS.road as readonly DocType[]).includes(type);
  if (to?.kind === "carrier") return road ? b("You issue it, filled in with the exporter.", "تصدرونه مع المصدّر.", "Вы выдаете ее, заполняя вместе с экспортером.") : b("You issue it.", "تصدرونها أنتم.", "Вы выдаете его.");
  if (to?.profile === "forwarder" && !road) return BY_FORWARDER[(DOC_GROUPS.air as readonly DocType[]).includes(type) ? "air" : "sea"];
  if (road && to?.profile === "exporter") return b("The road carrier issues it, filled in with you.", "يصدره الناقل البري بالتعاون معكم.", "Ее выдает автоперевозчик, заполняя вместе с вами.");
  return g.who;
}

/** The sheet for a document on this file as it reads to the party asked for it (sheetOn, with whoTo). */
export function sheetTo(st: Pick<State, "docs" | "orgs">, s: Shipment, type: DocType, org: string | undefined): Sheet | undefined {
  const g = sheetOn(st, s, type);
  return g && org ? { ...g, who: whoTo(g, type, st.orgs[org]) } : g;
}
