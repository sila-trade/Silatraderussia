import { msg, renderBi } from "./msg";
import { spellOut, spelled } from "./spell";
import { BODY, type Cite, citeText } from "./law";
import type { Bi } from "../i18n";
import { billForm, COUNTRY, DOC_GROUPS, GCC, RULES } from "./catalog";
import { askedHere, creditBank, factsOf } from "./engine";
import { fileMeets } from "./regulation/trigger";
import { tariffLines } from "./tariff";
import { CHARTER_BILL_ISSUER } from "./mode-words";
import type { DocType, Shipment, State } from "./types";
import { telexRelease } from "./bills";
import { ruOf } from "../i18n";
/** where PAI's standards and conformity services are, as the corpus records it */
const KSM_SITE = (BODY["pai-ksm"].site ?? "").replace(/^https?:\/\//, "");

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

/**
 * What each document on a Kuwaiti import is, what it must show, who provides it, where it comes from and when.
 * Shown when someone taps a document, so nobody has to know the procedure to follow it. Sources: KGAC's document
 * list and import workflow, the US trade guide, the KPA delivery-order process
 *, PAI, PAFN, CITRA and MOCI, Customs Instruction 24/2026.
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
    "plant-permit": {
      what: b("The Public Authority for Agriculture Affairs and Fish Resources' import permit for the plants or plant products, from its plant resources sector. No consignment enters without it and the exporting country's phytosanitary certificate meeting its conditions.", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية للنباتات أو منتجاتها، من قطاع الثروة النباتية. ولا تدخل شحنة إلا به وبشهادة صحة نباتية من بلد التصدير تستوفي شروطه.", "Разрешение Государственного управления по делам сельского хозяйства и рыбных ресурсов на ввоз растений или растительной продукции, выдаваемое его сектором растительных ресурсов. Ни одна партия не ввозится без него и без фитосанитарного сертификата страны-экспортера, отвечающего его условиям."),
      shows: [PAAF_GOODS, b("The conditions the exporting country's phytosanitary certificate must meet", "الشروط التي يجب أن تستوفيها شهادة الصحة النباتية من بلد التصدير", "Условия, которым должен отвечать фитосанитарный сертификат страны-экспортера")],
    },
    "vet-permit": {
      what: b("The Public Authority for Agriculture Affairs and Fish Resources' import permit for the animals or animal products, from its animal health department, applied for on its form before the goods are imported. The exporting country's veterinary health certificate must meet its conditions.", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية للحيوانات أو منتجاتها، من إدارة الصحة الحيوانية، يُطلب على نموذجها قبل الاستيراد. ويجب أن تستوفي الشهادة الصحية البيطرية من بلد التصدير شروطه.", "Разрешение Государственного управления по делам сельского хозяйства и рыбных ресурсов на ввоз животных или продукции животного происхождения, выдаваемое его департаментом здоровья животных по заявлению на его форме до ввоза товаров. Ветеринарный сертификат страны-экспортера должен отвечать его условиям."),
      shows: [PAAF_GOODS, b("The conditions the exporting country's veterinary health certificate must meet", "الشروط التي يجب أن تستوفيها الشهادة الصحية البيطرية من بلد التصدير", "Условия, которым должен отвечать ветеринарный сертификат страны-экспортера")],
    },
    "plant-bees-permit": {
      what: b("The Public Authority for Agriculture Affairs and Fish Resources' licence to import the bees.", "ترخيص الهيئة العامة لشؤون الزراعة والثروة السمكية باستيراد النحل.", "Лицензия Государственного управления по делам сельского хозяйства и рыбных ресурсов на ввоз пчел."),
    },
    "pafn-fish-permit": {
      what: b("The Public Authority for Agriculture Affairs and Fish Resources' import permit for the fish or shrimp, which the Public Authority for Food and Nutrition releases against it.", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية للأسماك أو الروبيان، التي تفرج عنها الهيئة العامة للغذاء والتغذية بموجبه.", "Разрешение Государственного управления по делам сельского хозяйства и рыбных ресурсов на ввоз рыбы или креветок, по которому Государственное управление по продовольствию и питанию выпускает товары."),
    },
    "paaf-pesticides": {
      what: b("The Public Authority for Agriculture Affairs and Fish Resources' import permit for the pesticide. A pesticide may be imported only once registered and licensed.", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية للمبيد. ولا يجوز استيراد أي مبيد إلا بعد تسجيله وترخيصه.", "Разрешение Государственного управления по делам сельского хозяйства и рыбных ресурсов на ввоз пестицида. Пестицид можно ввозить только после регистрации и лицензирования."),
    },
  },
  VET: {
    "vet-certificate": {
      what: b("The exporting country's official veterinary health certificate, against which PAAF's animal health department releases the goods: the animals or animal products, their marks and origin, examined just before shipment and free of the diseases PAAF sets.", "الشهادة الصحية البيطرية الرسمية من بلد التصدير، التي تُفرج بموجبها إدارة الصحة الحيوانية في الهيئة العامة للزراعة عن البضاعة: الحيوانات أو المنتجات الحيوانية وعلاماتها ومنشؤها، فُحصت قبل الشحن مباشرة وخالية من الأمراض التي تحددها الهيئة.", "Официальный ветеринарный сертификат страны-экспортера, по которому департамент здоровья животных PAAF выпускает товары: животные или продукция животного происхождения, их маркировка и происхождение, осмотр непосредственно перед отгрузкой и отсутствие болезней, установленных PAAF."),
    },
    "vet-feed": {
      what: b("The exporting country's veterinary health certificate that the feed is free of every epidemic and infectious disease, of toxins (mycotoxins above all) and of forbidden matter such as shed blood and pork; PAAF's animal health department releases the feed against it.", "الشهادة الصحية البيطرية من بلد التصدير بخلو الأعلاف من جميع الأمراض الوبائية والمعدية ومن السموم خاصة الفطرية ومن المواد المحرمة مثل الدم المسفوح ولحم الخنزير، وتُفرج عنها إدارة الصحة الحيوانية في الهيئة العامة للزراعة بموجبها.", "Ветеринарный сертификат страны-экспортера о том, что корм свободен от всех эпизоотических и инфекционных болезней, токсинов (прежде всего микотоксинов) и запрещенных веществ, таких как кровь и свинина; департамент здоровья животных PAAF выпускает корм по нему."),
    },
    "plant-bees": {
      what: b("A health certificate attested by the competent authorities of the bees' original supplier that they are free of every bee pest.", "شهادة صحية مصدقة من الجهات المختصة بالمورد الأصلي للإرسالية تثبت خلو نحل العسل من جميع آفات النحل.", "Ветеринарный сертификат, заверенный компетентными органами первоначального поставщика пчел, о том, что они свободны от всех вредителей пчел."),
    },
  },
  COA: {
    "pafn-sudan": {
      what: b("An original certificate from the country of origin that the ground red pepper is free of Sudan I and Para red.", "شهادة أصلية من بلد المنشأ تثبت خلو الفلفل الأحمر المطحون من صبغتي السودان والبارا ريد.", "Оригинал сертификата страны происхождения о том, что молотый красный перец не содержит Судана I и пара-красного."),
      you: b("You give the original certificate from the country of origin.", "تقدّمون الشهادة الأصلية من بلد المنشأ.", "Вы представляете оригинал сертификата страны происхождения."),
    },
    "moh-analysis": {
      what: b("The finished product's analysis for a medicine, or the batch's quality conformity certificate for a medical device, showing it meets the specifications the Ministry of Health approved.", "تحليل المنتج في شكله النهائي للدواء، أو شهادة مطابقة جودة التشغيلة للجهاز الطبي، تفيد بمطابقته للمواصفات المعتمدة من وزارة الصحة.", "Анализ готового продукта для лекарства или сертификат соответствия качества партии для медицинского изделия, подтверждающий соответствие спецификациям, утвержденным Министерством здравоохранения."),
    },
  },
};

export const SHEET: Partial<Record<DocType, Sheet>> = {
  INV: {
    what: b("The seller's bill for the goods. Customs values the shipment from it, and the broker keys every line into the declaration.", "فاتورة البائع للبضاعة. تحدد الجمارك قيمة الشحنة منها، ويُدخل المخلّص كل بند منها في البيان.", "Счет продавца за товары. По нему таможня определяет стоимость поставки, а таможенный представитель вносит каждую строку в декларацию."),
    shows: [
      b("Seller and buyer, with the Kuwaiti importer as buyer", "البائع والمشتري، والمستورد الكويتي هو المشتري", "Продавец и покупатель; покупатель — кувейтский импортер"),
      b("Each line: description, 12-digit HS code, quantity, unit price and value", "كل بند: الوصف ورمز النظام المنسق من 12 رقماً والكمية وسعر الوحدة والقيمة", "Каждая строка: описание, 12-значный код ТН ВЭД, количество, цена за единицу и стоимость"),
      b("Currency, Incoterm, invoice number and date", "العملة وشرط التسليم ورقم الفاتورة وتاريخها", "Валюта, Инкотермс, номер и дата инвойса"),
      b("The country of origin, with the exporter's certification of it (\"we certify that the goods are of the origin shown\"): then no certificate of origin is needed", "بلد المنشأ مع تصديق المصدِّر عليه (\"نشهد بأن البضاعة من المنشأ المذكور\"): فلا تلزم شهادة منشأ", "Страна происхождения с удостоверением экспортера («удостоверяем, что товары имеют указанное происхождение»): тогда сертификат о происхождении не нужен"),
      b("Each line's packages and net and gross weight: then no packing list is needed", "طرود كل بند ووزنه الصافي والقائم: فلا تلزم قائمة تعبئة", "Места, вес нетто и брутто по каждой строке: тогда упаковочный лист не нужен"),
    ],
    who: b("The exporter issues and signs it, certifying the goods' origin.", "يصدرها المصدّر ويوقّعها، مصدّقاً منشأ البضاعة.", "Его выставляет и подписывает экспортер, удостоверяя происхождение товаров."),
    you: b("You issue and sign it, certifying the goods' origin.", "تصدرونها وتوقّعونها، مصدّقين منشأ البضاعة.", "Вы выставляете и подписываете его, удостоверяя происхождение товаров."),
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
    tip: b("Not needed once the invoice gives each line's packages and gross and net weight (Customs Instruction 43/2024), but for food, an invoice shipped in parts or a credit that calls for it. Weights and package counts must agree with the invoice and the bill of lading; Sila compares them as they arrive.", "لا تلزم إذا ذكرت الفاتورة طرود كل بند ووزنه القائم والصافي (التعليمات الجمركية 43/2024)، إلا للأغذية أو لفاتورة تُشحن على أجزاء أو لاعتماد يطلبها. ويجب أن تتطابق الأوزان وعدد الطرود مع الفاتورة وسند الشحن، وتقارنها صلة فور وصولها.", "Не нужен, если в инвойсе указаны места, вес брутто и нетто по каждой строке (Таможенная инструкция 43/2024), кроме продовольствия, инвойса, отгружаемого частями, или аккредитива, который его требует. Вес и количество мест должны совпадать с инвойсом и коносаментом; Sila сравнивает их по мере поступления."),
  },
  COO: {
    what: b("Proof of where the goods were made, for duty-free entry: the GCC certificate for goods made in the GCC, the Arab certificate for Arab goods. For other goods the invoice states the origin, and a certificate is needed only where the invoice doesn't certify it, or where an agency, a credit or a party asks for one.", "إثبات مكان صنع البضاعة للإعفاء من الرسوم: الشهادة الخليجية للبضاعة المصنوعة في دول الخليج، والشهادة العربية للبضاعة العربية. ولغيرها تذكر الفاتورة المنشأ، ولا تلزم الشهادة إلا إذا لم تصدّقه الفاتورة، أو إذا طلبتها جهة رقابية أو اعتماد أو أحد الأطراف.", "Подтверждение места производства товаров для беспошлинного ввоза: сертификат ССАГПЗ для товаров, произведенных в ССАГПЗ, арабский сертификат для арабских товаров. Для других товаров происхождение указывается в инвойсе, а сертификат нужен, только если инвойс его не удостоверяет или если его требует орган, аккредитив или сторона."),
    shows: [
      b("Exporter and consignee, matching the invoice", "المصدّر والمرسل إليه، مطابقين للفاتورة", "Экспортер и грузополучатель, как в инвойсе"),
      b("The goods and their country of origin", "البضاعة وبلد منشئها", "Товары и страна их происхождения"),
      b("The issuing chamber's stamp and signature", "ختم الغرفة المصدِرة وتوقيعها", "Печать и подпись выдавшей палаты"),
    ],
    who: b("A chamber of commerce in the exporting country issues it. For animals and their products, Kuwait's embassy there attests it too.", "تصدرها غرفة تجارة في بلد التصدير، وتعتمدها سفارة الكويت هناك أيضاً للحيوانات ومنتجاتها.", "Его выдает торговая палата страны-экспортера. Для животных и продукции животного происхождения его также заверяет посольство Кувейта в этой стране."),
    you: b("A chamber of commerce in your country issues it. For animals and their products, Kuwait's embassy in your country attests it too.", "تصدرها غرفة تجارة في بلدكم، وتعتمدها سفارة الكويت لديكم أيضاً للحيوانات ومنتجاتها.", "Его выдает торговая палата вашей страны. Для животных и продукции животного происхождения его также заверяет посольство Кувейта в вашей стране."),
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
    what: b("Filing the declaration before the truck reaches the border, so it is not held at the land post (Customs Instruction 24/2026).", "تقديم البيان قبل وصول الشاحنة إلى الحدود كي لا تُحتجز في المنفذ البري (التعليمات الجمركية 24/2026).", "Подача декларации до прибытия грузовика на границу, чтобы его не задерживали на сухопутном посту (Таможенная инструкция 24/2026)."),
    who: b("The broker, in the customs system.", "المخلّص، في النظام الجمركي.", "Таможенный представитель, в таможенной системе."),
    you: b("You file it in the customs system.", "تقدّمونه في النظام الجمركي.", "Вы подаете ее в таможенной системе."),
    when: b("Before the truck arrives. It lapses if the goods don't arrive within 30 days.", "قبل وصول الشاحنة، ويسقط إن لم تصل البضاعة خلال 30 يوماً.", "До прибытия грузовика. Она утрачивает силу, если товары не прибудут в течение 30 дней."),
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
    who: b("The Kuwait Chamber of Commerce and Industry.", "غرفة تجارة وصناعة الكويت.", "Торгово-промышленная палата Кувейта."),
    when: b("Kept in your company papers. Sila warns you before it expires.", "محفوظ في أوراق شركتكم، وتنبّهكم صلة قبل انتهائه.", "Хранится в документах вашей компании. Sila предупредит вас до истечения срока."),
  },
  MANDATE: {
    what: b("Your appointment of the customs broker, in place of the paper letter of representation. It covers every shipment you give that broker, until either of you ends it.", "تفويضكم للمخلّص الجمركي بدلاً من خطاب التمثيل الورقي، ويغطّي كل شحنة تسلّمونها لذلك المخلّص حتى تنهوه أنتم أو هو.", "Ваше назначение таможенного представителя вместо бумажного письма о представительстве. Оно охватывает каждую поставку, которую вы поручаете этому представителю, пока один из вас его не прекратит."),
    who: b("The importer signs it in Sila once per broker. Each shipment it gives that broker carries a copy of it. Nothing is uploaded.", "يوقّعه المستورد في صلة مرة واحدة لكل مخلّص، وتحمل كل شحنة يسلّمها له نسخة منه، دون رفع أي مستند.", "Импортер подписывает его в Sila один раз для каждого таможенного представителя. Каждая поставка, поручаемая этому представителю, содержит его копию. Ничего не загружается."),
    you: b("You sign it in Sila once per broker. Each shipment you give that broker carries a copy of it. Nothing is uploaded.", "توقّعونه في صلة مرة واحدة لكل مخلّص، وتحمل كل شحنة تسلّمونها له نسخة منه، دون رفع أي مستند.", "Вы подписываете его в Sila один раз для каждого таможенного представителя. Каждая поставка, которую вы поручаете этому представителю, содержит его копию. Ничего не загружается."),
    when: b("Before the declaration: the broker declares under it (GCC Common Customs Law Arts. 110–111).", "قبل البيان: يقدّم المخلّص البيان بموجبه (قانون الجمارك الموحد لدول مجلس التعاون، المادتان 110–111).", "До декларации: таможенный представитель декларирует на его основании (Единый таможенный закон ССАГПЗ, ст. 110–111)."),
  },
  KTIR: {
    what: b("A PAI-approved inspection body's report that this shipment conforms to Kuwait's standards. PAI issues the certificate of conformity on it.", "تقرير جهة فحص معتمدة لدى الهيئة العامة للصناعة بمطابقة هذه الشحنة للمواصفات الكويتية، وتصدر هيئة الصناعة شهادة المطابقة بناءً عليه.", "Отчет одобренного PAI инспекционного органа о соответствии этой поставки стандартам Кувейта. На его основании PAI выдает сертификат соответствия."),
    shows: [
      b("The exporter, the importer and the goods, matching the invoice", "المصدّر والمستورد والبضاعة، مطابقين للفاتورة", "Экспортер, импортер и товары, как в инвойсе"),
      b("The product's registration with the inspection body", "تسجيل المنتج لدى جهة الفحص", "Регистрация продукции в инспекционном органе"),
      b("The inspection date and the inspection body's PAI approval", "تاريخ الفحص واعتماد جهة الفحص لدى هيئة الصناعة", "Дата инспекции и одобрение инспекционного органа PAI"),
    ],
    who: b("The exporter books a PAI-approved inspection body (SGS, Bureau Veritas, Intertek or TÜV): the product is tested and registered once, then each shipment is inspected before it leaves.", "يحجز المصدّر جهة فحص معتمدة لدى هيئة الصناعة (SGS أو بيرو فيريتاس أو إنترتك أو TÜV): يُختبر المنتج ويُسجّل مرة واحدة، ثم تُفحص كل شحنة قبل مغادرتها.", "Экспортер заказывает одобренный PAI инспекционный орган (SGS, Bureau Veritas, Intertek или TÜV): продукция испытывается и регистрируется один раз, затем каждая поставка проходит инспекцию перед отправкой."),
    you: b("You book a PAI-approved inspection body (SGS, Bureau Veritas, Intertek or TÜV): the product is tested and registered once, then each shipment is inspected before it leaves.", "تحجزون جهة فحص معتمدة لدى هيئة الصناعة (SGS أو بيرو فيريتاس أو إنترتك أو TÜV): يُختبر المنتج ويُسجّل مرة واحدة، ثم تُفحص كل شحنة قبل مغادرتها.", "Вы заказываете одобренный PAI инспекционный орган (SGS, Bureau Veritas, Intertek или TÜV): продукция испытывается и регистрируется один раз, затем каждая поставка проходит инспекцию перед отправкой."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
    tip: b("Without it, PAI inspects and samples the goods at the Kuwaiti port, and they wait there for the lab results.", "من دونه تفحص هيئة الصناعة البضاعة وتأخذ عينات في الميناء الكويتي، وتنتظر البضاعة نتائج المختبر.", "Без него PAI проводит инспекцию и отбирает пробы в кувейтском порту, и товары ждут там результатов лаборатории."),
  },
  COC: {
    what: b("The Public Authority for Industry's certificate that releases regulated goods at the port: electrical goods, tyres, steel, tiles and more, each under a ministerial decree. Digital since December 2024.", "شهادة الهيئة العامة للصناعة التي تُفرج عن السلع الخاضعة في الميناء: الأجهزة الكهربائية والإطارات والحديد والبلاط وغيرها، كلٌّ بقرار وزاري. رقمية منذ ديسمبر 2024.", "Сертификат Государственного управления промышленности, по которому в порту выпускаются регулируемые товары: электротовары, шины, сталь, плитка и другие, каждый по министерскому указу. В электронном виде с декабря 2024 г."),
    who: b("The importer, or its broker, applies to the Public Authority for Industry with the exporter's technical inspection report.", "يتقدّم المستورد أو مخلّصه إلى الهيئة العامة للصناعة بتقرير الفحص الفني من المصدّر.", "Импортер или его таможенный представитель обращается в Государственное управление промышленности с отчетом экспортера о технической инспекции."),
    you: b("You or your broker apply to the Public Authority for Industry with the exporter's technical inspection report.", "تتقدّمون أنتم أو مخلّصكم إلى الهيئة العامة للصناعة بتقرير الفحص الفني من المصدّر.", "Вы или ваш таможенный представитель обращаетесь в Государственное управление промышленности с отчетом экспортера о технической инспекции."),
    where: spelled(renderBi(msg("guideRules.SHEET.1", { kSMSITE: { code: `${KSM_SITE}` } }))),
    when: b("Once the inspection report is in, before the declaration.", "بعد وصول تقرير الفحص، وقبل البيان.", "После поступления отчета об инспекции, до декларации."),
  },
  TYPE: {
    what: b("CITRA's approval for telecom and radio equipment to be used in Kuwait: phones, routers, transmitters and the other lines Kuwait's tariff lists under CITRA.", "اعتماد هيئة الاتصالات وتقنية المعلومات للأجهزة اللاسلكية وأجهزة الاتصالات للاستخدام في الكويت: الهواتف وأجهزة التوجيه والمرسلات وغيرها مما تدرجه التعرفة الكويتية تحت الهيئة.", "Одобрение CITRA на использование телекоммуникационного и радиооборудования в Кувейте: телефоны, маршрутизаторы, передатчики и другие позиции, которые тариф Кувейта относит к CITRA."),
    who: b("The importer applies to CITRA with the manufacturer's test reports.", "يتقدّم المستورد إلى هيئة الاتصالات وتقنية المعلومات مع تقارير اختبار المصنّع.", "Импортер обращается в CITRA с протоколами испытаний изготовителя."),
    you: b("You apply to CITRA with the manufacturer's test reports: ask your supplier for them.", "تتقدّمون إلى هيئة الاتصالات وتقنية المعلومات مع تقارير اختبار المصنّع: اطلبوها من مورّدكم.", "Вы обращаетесь в CITRA с протоколами испытаний изготовителя: запросите их у поставщика."),
    when: b("Before the declaration.", "قبل البيان.", "До декларации."),
  },
  DOCONF: {
    what: b("The manufacturer's declaration that the equipment meets its standards (ISO/IEC 17050-1), with the proof behind it.", "إقرار المصنّع بمطابقة الجهاز لمعاييره (ISO/IEC 17050-1)، مع ما يثبته.", "Декларация изготовителя о соответствии оборудования его стандартам (ISO/IEC 17050-1) с подтверждающими доказательствами."),
    shows: [
      b("CE-marked equipment: the EU declaration of conformity (Art. 6)", "الأجهزة التي تحمل علامة CE: إعلان المطابقة الأوروبي (المادة 6)", "Оборудование с маркировкой CE: декларация ЕС о соответствии (ст. 6)"),
      b("Or test reports from an ISO/IEC 17025 laboratory that is an ILAC member (Art. 7.2)", "أو تقارير فحص من مختبر ISO/IEC 17025 عضو في ILAC (المادة 7.2)", "Или протоколы испытаний лаборатории по ISO/IEC 17025, участника ILAC (ст. 7.2)"),
      b("Or a certificate from an ISO/IEC 17065 body under a mutual recognition agreement (Art. 7.3)", "أو شهادة من جهة ISO/IEC 17065 بموجب اتفاقية اعتراف متبادل (المادة 7.3)", "Или сертификат органа по ISO/IEC 17065 в рамках соглашения о взаимном признании (ст. 7.3)"),
      b("The models, the manufacturer's signature and the declaration's reference number (Art. 7.4, 8.12)", "الطرازات وتوقيع المصنّع والرقم المرجعي للإعلان (المادتان 7.4 و8.12)", "Модели, подпись изготовителя и регистрационный номер декларации (ст. 7.4, 8.12)"),
    ],
    who: b("The manufacturer signs it; the importer keeps it.", "يوقّعه المصنّع، ويحتفظ به المستورد.", "Ее подписывает изготовитель; импортер хранит ее."),
    you: b("You, from the manufacturer: the declaration it signed, with the CE declaration, the test reports or the certificate behind it.", "أنتم، من المصنّع: الإعلان الذي وقّعه، مع إعلان CE أو تقارير الفحص أو الشهادة التي يستند إليها.", "Вы, от изготовителя: подписанная им декларация вместе с декларацией CE, протоколами испытаний или сертификатом, на которых она основана."),
    when: b("When CITRA or another authority asks for it.", "عندما تطلبه هيئة الاتصالات أو جهة أخرى.", "Когда ее требует CITRA или другой орган."),
  },
  CHEM: {
    what: b("The Environment Public Authority's approval to import the goods Kuwait's tariff lists under it: chemicals, ozone-depleting substances and the devices that contain them, and wastes (Environment Protection Law 42/2014, Arts. 21, 23, 58, 59).", "موافقة الهيئة العامة للبيئة على استيراد البضائع التي تدرجها التعرفة الكويتية تحتها: المواد الكيميائية، والمواد المستنفدة للأوزون والأجهزة المحتوية عليها، والنفايات (قانون حماية البيئة 42/2014، المواد 21 و23 و58 و59).", "Одобрение Государственного управления по охране окружающей среды на ввоз товаров, которые тариф Кувейта относит к нему: химические вещества, озоноразрушающие вещества и содержащие их устройства, а также отходы (Закон об охране окружающей среды 42/2014, ст. 21, 23, 58, 59)."),
    who: b("The importer applies to the Environment Public Authority, with the safety data sheets.", "يتقدّم المستورد إلى الهيئة العامة للبيئة، مع صحائف بيانات السلامة.", "Импортер обращается в Государственное управление по охране окружающей среды с паспортами безопасности."),
    you: b("You apply to the Environment Public Authority, with the safety data sheets.", "تتقدّمون إلى الهيئة العامة للبيئة، مع صحائف بيانات السلامة.", "Вы обращаетесь в Государственное управление по охране окружающей среды с паспортами безопасности."),
    when: b("Before the declaration.", "قبل البيان.", "До декларации."),
  },
  SDS: {
    what: b("The safety data sheet for each chemical product.", "صحيفة بيانات السلامة لكل منتج كيميائي.", "Паспорт безопасности на каждый химический продукт."),
    who: b("The exporter or manufacturer.", "المصدّر أو المصنّع.", "Экспортер или изготовитель."),
    you: b("You, or the manufacturer.", "أنتم أو المصنّع.", "Вы или изготовитель."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  HEALTH: {
    what: b("The exporting country's certificate that the food is fit for people to eat.", "شهادة الدولة المصدّرة بصلاحية الغذاء للاستهلاك البشري.", "Сертификат страны-экспортера о пригодности продовольствия для употребления в пищу."),
    who: b("The food or veterinary authority in the exporting country, through the exporter.", "جهة الغذاء أو البيطرة في بلد التصدير، عبر المصدّر.", "Продовольственный или ветеринарный орган страны-экспортера, через экспортера."),
    you: b("You obtain it from the food or veterinary authority in your country.", "تستخرجونها من جهة الغذاء أو البيطرة في بلدكم.", "Вы получаете его в продовольственном или ветеринарном органе вашей страны."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  HALAL: {
    what: b("Proof that meat and poultry were slaughtered and processed to halal requirements.", "إثبات ذبح اللحوم والدواجن وتصنيعها وفق اشتراطات الحلال.", "Подтверждение того, что мясо и птица забиты и переработаны по требованиям халяль."),
    who: b("A halal certifier the Public Authority for Food and Nutrition accepts.", "جهة حلال تعتمدها الهيئة العامة للغذاء والتغذية.", "Орган по сертификации халяль, признаваемый Государственным управлением по продовольствию и питанию."),
    you: b("You obtain it from a halal certifier the Public Authority for Food and Nutrition accepts.", "تستخرجونها من جهة حلال تعتمدها الهيئة العامة للغذاء والتغذية.", "Вы получаете его в органе по сертификации халяль, признаваемом Государственным управлением по продовольствию и питанию."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  PHYTO: {
    what: b("The exporting country's certificate that plants and plant products are free of pests. PAAF's plant resources sector releases them against it.", "شهادة بلد التصدير بخلو النباتات ومنتجاتها من الآفات، ويُفرج عنها قطاع الثروة النباتية في الهيئة العامة للزراعة بموجبها.", "Сертификат страны-экспортера о том, что растения и растительная продукция свободны от вредителей. Сектор растительных ресурсов PAAF выпускает их по нему."),
    who: b("The plant protection authority in the exporting country, through the exporter.", "جهة وقاية النبات في بلد التصدير، عبر المصدّر.", "Орган по защите растений страны-экспортера, через экспортера."),
    you: b("You obtain it from the plant protection authority in your country.", "تستخرجونها من جهة وقاية النبات في بلدكم.", "Вы получаете его в органе по защите растений вашей страны."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  VET: {
    what: b("The exporting country's official veterinary health certificate: the animals or animal products, their marks and origin, examined just before shipment and free of the diseases PAAF sets (GCC Veterinary Quarantine Law, Art. 5); for animal feed, free of disease, toxins and forbidden matter (Art. 22). PAAF's animal health department releases them against it.", "الشهادة الصحية البيطرية الرسمية من بلد التصدير: الحيوانات أو المنتجات الحيوانية وعلاماتها ومنشؤها، فُحصت قبل الشحن مباشرة وخالية من الأمراض التي تحددها الهيئة (قانون الحجر البيطري الخليجي، المادة 5)؛ وللأعلاف خلوها من الأمراض والسموم والمواد المحرمة (المادة 22). وتُفرج عنها إدارة الصحة الحيوانية في الهيئة العامة للزراعة بموجبها.", "Официальный ветеринарный сертификат страны-экспортера: животные или продукция животного происхождения, их маркировка и происхождение, осмотр непосредственно перед отгрузкой и отсутствие болезней, установленных PAAF (Закон ССАГПЗ о ветеринарном карантине, ст. 5); для кормов — отсутствие болезней, токсинов и запрещенных веществ (ст. 22). Департамент здоровья животных PAAF выпускает товары по нему."),
    who: b("The veterinary authority in the exporting country, through the exporter.", "الجهة البيطرية في بلد التصدير، عبر المصدّر.", "Ветеринарный орган страны-экспортера, через экспортера."),
    you: b("You obtain it from the veterinary authority in your country.", "تستخرجونها من الجهة البيطرية في بلدكم.", "Вы получаете его в ветеринарном органе вашей страны."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  TEMP: {
    what: b("The record of the temperature chilled or frozen food travelled at, for the whole journey, from the container's or the hold's logger (PAFN Resolution 6/2023, Art. 1, 18).", "سجل درجات الحرارة التي نُقلت بها الأغذية المبردة أو المجمدة طيلة الرحلة، من جهاز التسجيل في الحاوية أو العنبر (قرار الهيئة العامة للغذاء والتغذية 6/2023، المادتان 1 و18).", "Запись температуры, при которой охлажденное или замороженное продовольствие перевозилось на всем пути, по регистратору контейнера или трюма (Постановление PAFN 6/2023, ст. 1, 18)."),
    who: b("The carrier, through its agent in Kuwait.", "الناقل، عبر وكيله في الكويت.", "Перевозчик, через своего агента в Кувейте."),
    you: b("You give the logger's record for the journey.", "تقدّمون سجل جهاز التسجيل للرحلة.", "Вы представляете запись регистратора за весь путь."),
    when: b("When the goods arrive.", "عند وصول البضاعة.", "По прибытии товаров."),
  },
  MASTER: {
    what: b("The ship's master's or the aircraft captain's report on any deaths among live animals on the voyage, and that they met no diseased animals and called at no infected area (GCC Veterinary Quarantine Law, Art. 5).", "تقرير ربان السفينة أو قائد الطائرة عن أي نفوق بين الحيوانات الحية أثناء الرحلة، وأنها لم تخالط حيوانات مصابة ولم تمر بمناطق موبوءة (قانون الحجر البيطري الخليجي، المادة 5).", "Отчет капитана судна или командира воздушного судна о падеже живых животных в пути, а также о том, что они не встречали больных животных и не заходили в зараженные районы (Закон ССАГПЗ о ветеринарном карантине, ст. 5)."),
    who: b("The master or captain, through the carrier's agent in Kuwait.", "الربان أو قائد الطائرة، عبر وكيل الناقل في الكويت.", "Капитан или командир, через агента перевозчика в Кувейте."),
    you: b("You give the master's or captain's report.", "تقدّمون تقرير الربان أو قائد الطائرة.", "Вы представляете отчет капитана или командира."),
    when: b("On arrival, before the animals are unloaded.", "عند الوصول، قبل تفريغ الحيوانات.", "По прибытии, до выгрузки животных."),
  },
  CITES: {
    what: b("The exporting country's permit under the Convention on International Trade in Endangered Species (CITES). For caviar, PAFN asks for the country of origin's approval of its export (PAFN arrival documents, item 17).", "تصريح بلد التصدير بموجب اتفاقية الاتجار الدولي بالأنواع المهددة بالانقراض (سايتس). وللكافيار تطلب الهيئة العامة للغذاء والتغذية موافقة بلد المنشأ على تصديره (مستندات الوصول، البند 17).", "Разрешение страны-экспортера по Конвенции о международной торговле видами дикой фауны и флоры, находящимися под угрозой исчезновения (СИТЕС). Для икры PAFN требует одобрения ее вывоза страной происхождения (документы PAFN при прибытии, п. 17)."),
    who: b("The CITES authority of the exporting country, through the exporter.", "سلطة سايتس في بلد التصدير، عبر المصدّر.", "Административный орган СИТЕС страны-экспортера, через экспортера."),
    you: b("You obtain it from your country's CITES authority.", "تستخرجونه من سلطة سايتس في بلدكم.", "Вы получаете его в административном органе СИТЕС вашей страны."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  COA: {
    what: b("A laboratory's analysis of the batch. For ground red pepper, an original certificate from the country of origin that it is free of Sudan I and Para red (PAFN arrival documents, item 16); for medical products, the finished product's analysis, or for medical devices the batch's quality conformity certificate (MOH Resolution 340/2025, Art. 3).", "تحليل مختبري للتشغيلة. وللفلفل الأحمر المطحون شهادة أصلية من بلد المنشأ بخلوه من صبغتي السودان والبارا ريد (مستندات الوصول، البند 16)؛ وللمنتجات الطبية تحليل المنتج في شكله النهائي، أو شهادة مطابقة جودة التشغيلة للأجهزة الطبية (قرار وزارة الصحة 340/2025، المادة 3).", "Лабораторный анализ партии. Для молотого красного перца — оригинал сертификата страны происхождения о том, что он не содержит Судана I и пара-красного (документы PAFN при прибытии, п. 16); для медицинской продукции — анализ готового продукта, для медицинских изделий — сертификат соответствия качества партии (Постановление Минздрава 340/2025, ст. 3)."),
    who: b("The manufacturer or its laboratory, through the exporter.", "الشركة المصنعة أو مختبرها، عبر المصدّر.", "Изготовитель или его лаборатория, через экспортера."),
    you: b("You give the laboratory's analysis for the batch.", "تقدّمون تحليل المختبر للتشغيلة.", "Вы представляете лабораторный анализ партии."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  AGENCY: {
    what: b("An approval, licence or permit Kuwait's tariff or law requires from another agency before these goods are imported, such as Kuwait Petroleum Corporation's approval for fuels or the Ministry of Interior's licence for weapons. The agency decides in its own system; the file carries its approval.", "موافقة أو ترخيص أو تصريح تشترطه التعرفة الكويتية أو القانون من جهة أخرى قبل استيراد هذه البضاعة، مثل موافقة مؤسسة البترول الكويتية للوقود أو ترخيص وزارة الداخلية للأسلحة. تقرر الجهة في نظامها، ويحمل الملف موافقتها.", "Одобрение, лицензия или разрешение другого органа, которые тариф или закон Кувейта требует до ввоза этих товаров, например одобрение Kuwait Petroleum Corporation для топлива или лицензия Министерства внутренних дел для оружия. Орган принимает решение в своей системе; досье содержит его одобрение."),
    who: b("Applied for by the importer or its broker at the agency the item names.", "يتقدم بطلبه المستورد أو مخلّصه لدى الجهة المذكورة في البند.", "Запрашивается импортером или его таможенным представителем в органе, указанном в пункте."),
    you: b("You or your broker apply at the agency the item names, and put its approval on the file.", "تتقدّمون أنتم أو مخلّصكم بطلبه لدى الجهة المذكورة في البند، وتضعون موافقتها في الملف.", "Вы или ваш таможенный представитель обращаетесь в орган, указанный в пункте, и прикладываете его одобрение к досье."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  FOOD: {
    what: b("The Public Authority for Food and Nutrition's release for food. Samples may be taken for testing before release.", "إفراج الهيئة العامة للغذاء والتغذية عن الأغذية، وقد تُسحب عينات للفحص قبل الإفراج.", "Выпуск продовольствия Государственным управлением по продовольствию и питанию. До выпуска могут быть отобраны пробы для испытаний."),
    who: b("Applied for by the importer or its broker at the Public Authority for Food and Nutrition.", "يتقدم بطلبه المستورد أو مخلّصه لدى الهيئة العامة للغذاء والتغذية.", "Запрашивается импортером или его таможенным представителем в Государственном управлении по продовольствию и питанию."),
    you: b("You or your broker apply at the Public Authority for Food and Nutrition.", "تتقدّمون أنتم أو مخلّصكم بطلبه لدى الهيئة العامة للغذاء والتغذية.", "Вы или ваш таможенный представитель обращаетесь в Государственное управление по продовольствию и питанию."),
    when: b("Before the declaration is released.", "قبل الإفراج عن البيان.", "До выпуска по декларации."),
  },
  PAAF: {
    what: b("The Public Authority for Agriculture Affairs and Fish Resources' import permit: plants and produce from its plant resources sector, animals and animal products from its animal health department, pesticides once registered, and fish and shrimp PAFN releases (GCC Agricultural Quarantine Law, Art. 15; GCC Veterinary Quarantine Law, Art. 3; GCC Pesticides Law, Art. 4).", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية: من قطاع الثروة النباتية للنباتات والمنتجات الزراعية، ومن إدارة الصحة الحيوانية للحيوانات ومنتجاتها، وللمبيدات بعد تسجيلها، وللأسماك والروبيان التي تفرج عنها الهيئة العامة للغذاء والتغذية (قانون الحجر الزراعي الخليجي، المادة 15؛ قانون الحجر البيطري الخليجي، المادة 3؛ قانون المبيدات الخليجي، المادة 4).", "Разрешение на ввоз Государственного управления по делам сельского хозяйства и рыбных ресурсов: растения и растительная продукция — от его сектора растительных ресурсов, животные и продукция животного происхождения — от департамента здоровья животных, пестициды — после регистрации, а рыба и креветки — для выпуска PAFN (Закон ССАГПЗ о сельскохозяйственном карантине, ст. 15; Закон ССАГПЗ о ветеринарном карантине, ст. 3; Закон ССАГПЗ о пестицидах, ст. 4)."),
    shows: [PAAF_GOODS],
    who: b("The importer applies to the Public Authority for Agriculture Affairs and Fish Resources with the supplier's proforma invoice, and sends the permit to the supplier.", "يتقدّم المستورد إلى الهيئة العامة لشؤون الزراعة والثروة السمكية بالفاتورة المبدئية من المورد، ويرسل الإذن إلى المورد.", "Импортер обращается в Государственное управление по делам сельского хозяйства и рыбных ресурсов с проформой-инвойсом поставщика и направляет разрешение поставщику."),
    you: b("You apply to the Public Authority for Agriculture Affairs and Fish Resources with the supplier's proforma invoice, and send the permit to your supplier.", "تتقدّمون إلى الهيئة العامة لشؤون الزراعة والثروة السمكية بالفاتورة المبدئية من المورد، وترسلون الإذن إلى مورّدكم.", "Вы обращаетесь в Государственное управление по делам сельского хозяйства и рыбных ресурсов с проформой-инвойсом поставщика и направляете разрешение поставщику."),
    when: b("Before the goods ship.", "قبل شحن البضاعة.", "До отгрузки товаров."),
  },
  MOH: {
    what: b("The Ministry of Health's clearance: medicines and herbal products, medical devices, tobacco, pest control products and radiation sources, as Kuwait's tariff lists them.", "تخليص وزارة الصحة: الأدوية والمنتجات العشبية والأجهزة الطبية والتبغ ومبيدات الآفات والمصادر المشعة، كما تدرجها التعرفة الكويتية.", "Разрешение Министерства здравоохранения: лекарства и растительные препараты, медицинские изделия, табак, средства борьбы с вредителями и источники излучения — как их перечисляет тариф Кувейта."),
    who: b("Applied for by the importer or its broker through the Ministry of Health's clearance e-service.", "يتقدم بطلبه المستورد أو مخلّصه عبر خدمة التخليص الإلكترونية لوزارة الصحة.", "Запрашивается импортером или его таможенным представителем через электронную услугу Министерства здравоохранения."),
    you: b("You or your broker apply through the Ministry of Health's clearance e-service.", "تتقدّمون أنتم أو مخلّصكم بطلبه عبر خدمة التخليص الإلكترونية لوزارة الصحة.", "Вы или ваш таможенный представитель обращаетесь через электронную услугу Министерства здравоохранения."),
    when: b("Before the declaration.", "قبل البيان.", "До декларации."),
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
 * a GCC state's government for its national products, the GCC form, never a chamber (run L9, D458); otherwise a chamber
 * of commerce, in the country the goods were made in where they ship from another (Egyptian goods sold from a free zone
 * in the UAE: never the seller's country; manual run 2, 15 November), and Kuwait's embassy there attests it too only
 * where the veterinary quarantine asks it (G-COO-VET; antibiotic tablets read only who issues it, F17). Undefined: the
 * general sheet's words (SHEET.COO), for a file whose goods aren't known yet.
 */
function cooIssuer(s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "lines" | "origin">>): { who: Bi; you: Bi; ministry?: true } | undefined {
  const made = s.origin?.country;
  if (made && GCC.includes(made)) return made === "SA"
    ? { ministry: true, who: b("Saudi Arabia's Ministry of Industry and Mineral Resources issues it, for national products.", "تصدرها وزارة الصناعة والثروة المعدنية السعودية للمنتجات الوطنية.", "Его выдает Министерство промышленности и минеральных ресурсов Саудовской Аравии для национальной продукции."),
        you: b("The Ministry of Industry and Mineral Resources issues it, for national products.", "تصدرها وزارة الصناعة والثروة المعدنية للمنتجات الوطنية.", "Его выдает Министерство промышленности и минеральных ресурсов для национальной продукции.") }
    : { ministry: true, who: b("The exporting state's government issues it, for national products, through its ministry for industry or commerce.", "تصدرها حكومة دولة التصدير للمنتجات الوطنية، عبر الوزارة المختصة بالصناعة أو التجارة.", "Его выдает правительство страны-экспортера для национальной продукции через свое министерство промышленности или торговли."),
        you: b("Your government issues it, for national products, through its ministry for industry or commerce.", "تصدرها حكومة بلدكم للمنتجات الوطنية، عبر الوزارة المختصة بالصناعة أو التجارة.", "Его выдает ваше правительство для национальной продукции через свое министерство промышленности или торговли.") };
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
