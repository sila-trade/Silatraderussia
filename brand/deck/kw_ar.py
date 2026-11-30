"""Sila for Kuwait in Arabic: every text of build_plan_kw.py, as DECK_LANG=ar builds it.

Each key is a text exactly as the English deck renders it (entities decoded, spaces collapsed); build_plan_kw.py stops on
any text it cannot find here, so a change to the English must be carried here too. The words are those of the Kuwait
decks' Arabic (plan_ar.py, gov_ar.py and broker_ar.py in the Kuwait repository), from which the texts the decks share
are taken as they are: صلة, المخلّص الجمركي, الجهات الرقابية, البيان الجمركي, ورقة البيان, التقديم المسبق,
الاعتماد المستندي, التحصيل المستندي; agencies named in full; Western digits; amounts in د.ك. Product, company and
publication names stay in Latin script (CargoX, GCS, WCO News, UN Comtrade). money(), RULES and bidi() are plan_ar.py's.
"""
import re

TITLE = "صلة للكويت: المنتج واقتصادياته"

TEXT = {
    "11 days → 34 hours":
        "11 يومًا → 34 ساعة",
    "13 May 2026":
        "13 مايو 2026",
    "16–29 → 3–9 days":
        "16–29 يومًا → 3–9 أيام",
    "2 Jan 2026":
        "2 يناير 2026",
    "20 banks; NBK handles about 30% of Kuwait's trade finance; each examines credits and presents collections in its own system, KFH verifying its credits by QR code":
        "20 بنكًا؛ يتولى بنك الكويت الوطني نحو 30% من تمويل التجارة في الكويت؛ ويفحص كل بنك الاعتمادات ويقدّم مستندات التحصيل في نظامه الخاص، ويتحقق بيت التمويل الكويتي من اعتماداته برمز QR",
    "2027 to 2035":
        "من 2027 إلى 2035",
    "26 agencies, 30 ports":
        "26 جهة و30 ميناءً",
    "2–4 days → minutes":
        "2–4 أيام → دقائق",
    "3.4 hours in high-income OECD economies":
        "3.4 ساعات في اقتصادات منظمة التعاون الاقتصادي والتنمية مرتفعة الدخل",
    "300–800 offices licensed by KGAC, today the only ones who may declare; each keys the declaration into the customs system; KD 30–100 a sea declaration":
        "300–800 مكتب مرخّص من الإدارة العامة للجمارك، وهي اليوم وحدها المخوّلة بتقديم البيان؛ يُدخل كلٌّ منها البيان في النظام الجمركي يدويًا؛ 30–100 د.ك للبيان البحري",
    "4 of 11":
        "4 من 11",
    "51st of 139":
        "المرتبة 51 من 139",
    "96 hours":
        "96 ساعة",
    "96 hours of document work per import, by the World Bank’s last measure":
        "96 ساعة من الأعمال المستندية لكل شحنة واردة، وفق آخر قياس للبنك الدولي",
    "A GCC or Greater Arab Free Trade Area preference without a valid certificate of origin shows before release.":
        "التفضيل الخليجي أو ضمن منطقة التجارة الحرة العربية الكبرى بلا شهادة منشأ صالحة يظهر قبل الإفراج.",
    "A certificate not in the file is sent by the supplier before arrival.":
        "يرسل المورّد الشهادة الناقصة من الملف قبل الوصول.",
    "A difference in weight, price or tariff code surfaces at customs, when fixing it costs the most.":
        "يظهر الاختلاف في الوزن أو السعر أو البند الجمركي في الجمارك، حين يكون إصلاحه أعلى كلفة.",
    "A document asked of the party that issues it, by a link":
        "مستند يُطلب من الجهة التي تصدره، عبر رابط",
    "A lower cost on each shipment":
        "كلفة أقل لكل شحنة",
    "A missing certificate is requested from abroad while the goods wait; food can be seized for it.":
        "تُطلب الشهادة الناقصة من الخارج والبضاعة تنتظر، وقد تُحجز الأغذية بسببها.",
    "A monthly brief":
        "تقرير شهري",
    "A reused invoice, a duty-free claim that fails, weights that disagree":
        "فاتورة مستخدمة سابقًا، ومطالبة بالإعفاء لا تثبت، وأوزان لا تتطابق",
    "A sea declaration through a customs broker (KD 15–50 by air and land); the data is keyed in from copies of the documents":
        "للبيان البحري عبر مخلّص جمركي (15–50 د.ك جوًا وبرًا)؛ وتُدخل البيانات يدويًا من نسخ المستندات",
    "A unified digital environment for foreign trade, for business and the state, built on data and artificial intelligence":
        "بيئة رقمية موحّدة للتجارة الخارجية، لقطاع الأعمال والدولة، قائمة على البيانات والذكاء الاصطناعي",
    "A unified environment":
        "بيئة موحّدة",
    "A unified environment for every party to the deal":
        "بيئة موحّدة لكل أطراف الصفقة",
    "A wrong or missing certificate is fetched from abroad after arrival; storage and demurrage run meanwhile.":
        "تُطلب الشهادة الخاطئة أو الناقصة من الخارج بعد الوصول، وتتراكم في الأثناء رسوم التخزين ورسوم التأخير.",
    "A year for each 1% more customs revenue collected":
        "سنويًا عن كل 1% زيادة في الإيرادات الجمركية المحصّلة",
    "AI analyses and proposes; KGAC, the agencies and the banks decide in their own systems. Every check rests on a rule and its legal source, and gives the same result for the same documents.":
        "الذكاء الاصطناعي يحلّل ويقترح، والإدارة العامة للجمارك والجهات الرقابية والبنوك تقرّر في أنظمتها. ويستند كل فحص إلى قاعدة ومصدرها القانوني، ويعطي النتيجة نفسها للمستندات نفسها.",
    "AI finds new patterns of violations and proposes risk profiles; KGAC decides whether to apply them.":
        "يكتشف الذكاء الاصطناعي أنماطًا جديدة من المخالفات ويقترح ملفات مخاطر، وتقرّر الإدارة العامة للجمارك تطبيقها من عدمه.",
    "AI reads the documents":
        "الذكاء الاصطناعي يقرأ المستندات",
    "AI reads uploads into fields; every check is a fixed rule with its legal source, and the sender confirms anything uncertain.":
        "يقرأ الذكاء الاصطناعي الملفات المرفوعة ويحوّلها إلى حقول؛ وكل فحص قاعدة ثابتة بمصدرها القانوني، ويؤكد المرسِل كل ما هو غير مؤكد.",
    "About KD 13.0bn in 2025":
        "نحو 13.0 مليار د.ك في 2025",
    "About KD 240m of customs revenue a year is assessed on copies; KD 2.6bn of GCC and Arab imports enter duty free on certificates nobody verifies.":
        "تُربط نحو 240 مليون د.ك من الإيرادات الجمركية سنويًا على نسخ؛ وتدخل واردات خليجية وعربية بقيمة 2.6 مليار د.ك معفاة من الرسوم بشهادات لا يتحقق منها أحد.",
    "About KD 240m of customs revenue a year is assessed on those copies; KD 2.6bn of GCC and Arab imports enter duty free on certificates nobody verifies with their issuer.":
        "تُربط نحو 240 مليون د.ك من الإيرادات الجمركية سنويًا على هذه النسخ؛ وتدخل واردات خليجية وعربية بقيمة 2.6 مليار د.ك معفاة من الرسوم بشهادات لا يتحقق منها أحد لدى مُصدِرها.",
    "Access by mandate":
        "الوصول بحسب الاختصاص",
    "Advance, open account, collection, credit; the bank joins when it is part of the deal.":
        "دفع مقدّم أو حساب مفتوح أو تحصيل مستندي أو اعتماد مستندي؛ وينضم البنك حين يكون طرفًا في الصفقة.",
    "After arrival":
        "بعد الوصول",
    "Amount, dates and documents against the terms of the credit":
        "المبلغ والتواريخ والمستندات مقابل شروط الاعتماد",
    "An authority first sees a shipment when its declaration reaches it; inspection at the port, samples to the lab, and the goods wait.":
        "لا ترى الجهة الرقابية الشحنة إلا حين يصلها بيانها؛ معاينة في الميناء وعيّنات إلى المختبر، والبضاعة تنتظر.",
    "An electronic single window since 2012":
        "نافذة إلكترونية واحدة منذ 2012",
    "An invoice or bill of lading already presented on another shipment shows at once.":
        "تظهر فورًا الفاتورة أو سند الشحن المقدَّم سابقًا لشحنة أخرى.",
    "An invoice or bill of lading already used on another shipment":
        "فاتورة أو سند شحن استُخدم سابقًا لشحنة أخرى",
    "Analytics":
        "التحليلات",
    "Analytics before the deal":
        "تحليلات قبل الصفقة",
    "Analytics built on artificial intelligence":
        "تحليلات قائمة على الذكاء الاصطناعي",
    "Analytics for the state’s decisions":
        "تحليلات لقرارات الدولة",
    "Answers to questions":
        "إجابات عن الأسئلة",
    "Any mode, any country":
        "أي وسيلة نقل، أي بلد",
    "Any party":
        "أي طرف",
    "Any terms of payment":
        "أي شروط دفع",
    "Approvals":
        "الموافقات",
    "Approvals chased at the port":
        "ملاحقة الموافقات في الميناء",
    "Arabic first":
        "العربية أولًا",
    "Arrival":
        "الوصول",
    "Arrives in 9 days":
        "يصل بعد 9 أيام",
    "Artificial intelligence":
        "الذكاء الاصطناعي",
    "At sea":
        "في البحر",
    "At sea, for weeks":
        "في البحر، لأسابيع",
    "At sea: every party is already at work":
        "في البحر: كل الأطراف تعمل بالفعل",
    "At that price, the filing fee on all of Kuwait’s imports is KD 4.7–5.3m a year.":
        "بهذا السعر، يبلغ رسم التقديم على جميع واردات الكويت 4.7–5.3 مليون د.ك سنويًا.",
    "Authenticity":
        "صحة المستندات",
    "Average growth a year":
        "متوسط النمو السنوي",
    "Bank":
        "البنك",
    "Bank set":
        "مجموعة مستندات البنك",
    "Banks":
        "البنوك",
    "Banks and payments":
        "البنوك والمدفوعات",
    "Bans, restrictions and approvals for each tariff code are known before shipment.":
        "تُعرف المحظورات والقيود والموافقات لكل بند جمركي قبل الشحن.",
    "Before arrival":
        "قبل الوصول",
    "Before costs, nominal":
        "قبل التكاليف، بالقيمة الاسمية",
    "Before release":
        "قبل الإفراج",
    "Before shipment":
        "قبل الشحن",
    "Bill of lading, air waybill or CMR; the delivery order":
        "سند الشحن أو وثيقة الشحن الجوي أو سند النقل البري؛ وإذن التسليم",
    "Brokers stop chasing, retyping and correcting":
        "المخلّصون يتوقفون عن الملاحقة وإعادة الإدخال والتصحيح",
    "Built to Law 20/2014 on electronic transactions and the national cybersecurity controls (NCSC Decision 2/2026); personal data under Law 20/2014, Art. 32–37.":
        "مبنية وفق القانون رقم 20/2014 في شأن المعاملات الإلكترونية والضوابط الوطنية للأمن السيبراني (قرار المركز الوطني للأمن السيبراني رقم 2/2026)؛ والبيانات الشخصية وفق القانون رقم 20/2014، المواد 32–37.",
    "By a document's number or the copy received: who sent it, and whether it has changed since.":
        "برقم المستند أو بالنسخة المستلمة: من أرسله، وهل تغيّر منذ ذلك الحين.",
    "By anyone, by number or copy":
        "من أي أحد، بالرقم أو بالنسخة",
    "By its issuer":
        "من جهة إصداره",
    "By its number or the copy received":
        "برقمه أو بالنسخة المستلمة",
    "By sea, air and land, from any country.":
        "بحرًا وجوًا وبرًا، ومن أي بلد.",
    "Cargo data only on arrival":
        "بيانات الشحنة عند الوصول فقط",
    "CargoX’s share of each filing":
        "حصة CargoX من كل تقديم",
    "Carrier or forwarder":
        "الناقل أو وكيل الشحن",
    "Carrier, banks, importer":
        "الناقل والبنوك والمستورد",
    "Carriers file their cargo manifest on arrival and the broker retypes the declaration from scans; land imports may be pre-cleared, on the same unverified scans.":
        "يقدّم الناقلون بيان الحمولة عند الوصول، ويعيد المخلّص إدخال البيان من نسخ ممسوحة؛ ويجوز التخليص المسبق للواردات البرية، على النسخ الممسوحة نفسها غير الموثّقة.",
    "Carriers file their cargo manifest on arrival; land imports may be pre-cleared before trucks reach the border (Instruction 24/2026). The invoice, the bill of lading and the certificates reach customs as scans retyped by the broker, not from the parties that issued them.":
        "يقدّم الناقلون بيان الحمولة عند الوصول؛ ويجوز التخليص المسبق للواردات البرية قبل بلوغ الشاحنات الحدود (التعليمات الجمركية رقم 24/2026). وتصل الفاتورة وسند الشحن والشهادات إلى الجمارك نسخًا ممسوحة يعيد المخلّص إدخالها، لا من الجهات التي أصدرتها.",
    "Carriers file their cargo manifest on arrival; land imports may be pre-cleared, but on the same unverified scans.":
        "يقدّم الناقلون بيان الحمولة عند الوصول؛ ويجوز التخليص المسبق للواردات البرية، لكن على النسخ الممسوحة نفسها غير الموثّقة.",
    "Central Bank of Kuwait":
        "بنك الكويت المركزي",
    "Chained":
        "التسلسل",
    "Changes to the law and the tariff are tracked every week and become a new version of the rule.":
        "تُتابَع تعديلات القانون والتعرفة أسبوعيًا، وتصبح إصدارًا جديدًا من القاعدة.",
    "Checked before arrival":
        "مفحوصة قبل الوصول",
    "Checked data to file from, with nothing keyed in from scans":
        "بيانات مفحوصة للتقديم منها، دون إدخال يدوي من نسخ ممسوحة",
    "Clearance today":
        "التخليص اليوم",
    "Control":
        "الرقابة",
    "Control after arrival":
        "الرقابة بعد الوصول",
    "Control after arrival: duty at risk for the budget, costs for business":
        "الرقابة بعد الوصول: رسوم معرّضة للضياع على الميزانية، وتكاليف على قطاع الأعمال",
    "Control before release without slowing it":
        "رقابة قبل الإفراج دون إبطائه",
    "Control planned":
        "رقابة مخطّطة",
    "Control planned before arrival":
        "رقابة مخطّطة قبل الوصول",
    "Counterparties screened against sanctions lists whenever a list changes; the importer is verified before it starts.":
        "يُفحص الأطراف المقابلون مقابل قوائم العقوبات كلما تغيّرت قائمة؛ ويُتحقق من المستورد قبل أن يبدأ.",
    "Country of origin and the right to a GCC or Greater Arab Free Trade Area preference":
        "بلد المنشأ والحق في التفضيل الخليجي أو ضمن منطقة التجارة الحرة العربية الكبرى",
    "Country of origin, country of dispatch and route of each shipment; transshipment through third countries and duty evasion.":
        "بلد المنشأ وبلد الشحن ومسار كل شحنة؛ وإعادة الشحن عبر دول ثالثة والتهرب من الرسوم.",
    "Currencies and terms of payment, advances with no import behind them, payments through banks by product and country.":
        "العملات وشروط الدفع، والدفعات المقدّمة التي لا يقابلها استيراد، والمدفوعات عبر البنوك حسب السلعة والبلد.",
    "Customs and the agencies see each shipment in Sila and its risks in advance":
        "ترى الجمارك والجهات الرقابية كل شحنة في صلة ومخاطرها مسبقًا",
    "Customs broker":
        "المخلّص الجمركي",
    "Customs brokers":
        "المخلّصون الجمركيون",
    "Customs decides":
        "الجمارك تقرر",
    "Customs desk":
        "مكتب الجمارك",
    "Customs receives the declaration, not the documents":
        "تتسلّم الجمارك البيان، لا المستندات",
    "Customs revenue a year":
        "الإيرادات الجمركية سنويًا",
    "Customs revenue a year, assessed on declared values from invoices nobody verifies with the exporter":
        "إيرادات جمركية سنوية، تُربط على قيم مصرّح بها من فواتير لا يتحقق منها أحد لدى المصدّر",
    "Customs revenue, by the same operator":
        "الإيرادات الجمركية، وفق المشغّل نفسه",
    "Customs system":
        "النظام الجمركي",
    "Customs system, KD m":
        "النظام الجمركي، مليون د.ك",
    "Customs, banks and courts can rely on Sila’s records":
        "الجمارك والبنوك والمحاكم يمكنها الاعتماد على سجلات صلة",
    "Customs, banks, courts":
        "الجمارك، البنوك، المحاكم",
    "Customs, the agencies and the banks decide in their own systems; Sila records each decision with that body's reference.":
        "تقرّر الجمارك والجهات الرقابية والبنوك في أنظمتها؛ وتسجّل صلة كل قرار بمرجع الجهة التي أصدرته.",
    "Data for the customs system’s risk engine":
        "بيانات لمحرك المخاطر في النظام الجمركي",
    "Data read from each upload; documents checked against each other, the rules and import prices":
        "بيانات مقروءة من كل ملف مرفوع؛ ومستندات تُفحص بعضها مقابل بعض ومقابل القواعد وأسعار الاستيراد",
    "Days to release":
        "مدة الإفراج بالأيام",
    "Deal prices":
        "أسعار الصفقات",
    "Decisions rest on data from real deals":
        "قرارات تستند إلى بيانات من صفقات فعلية",
    "Decisions stay in KGAC's and the agencies' systems":
        "تبقى القرارات في أنظمة الإدارة العامة للجمارك والجهات الرقابية",
    "Decisions stay with people:":
        "القرار يبقى للإنسان:",
    "Decisions stay with the state:":
        "القرار يبقى للدولة:",
    "Decisions stay with their owners":
        "القرار يبقى لأصحابه",
    "Declaration":
        "البيان الجمركي",
    "Declaration and release":
        "البيان والإفراج",
    "Declaration data between GCC customs since 2 January 2026; pre-arrival data with Saudi customs at Al Khafji and Al Ruqai, agreed in August 2026":
        "معلومات البيانات الجمركية بين جمارك دول مجلس التعاون منذ 2 يناير 2026؛ ومعلومات ما قبل الوصول مع الجمارك السعودية في الخفجي والرقعي، المتفق عليها في أغسطس 2026",
    "Declaration sheet":
        "ورقة البيان",
    "Declarations":
        "البيانات الجمركية",
    "Declarations, KD m":
        "البيانات الجمركية، مليون د.ك",
    "Demurrage per box per day after 5 free days; a missing certificate leaves the goods in port, at the importer's cost":
        "رسوم تأخير عن الحاوية الواحدة يوميًا بعد 5 أيام مجانية؛ والشهادة الناقصة تُبقي البضاعة في الميناء على نفقة المستورد",
    "Departure":
        "المغادرة",
    "Differences are found before release, not after it.":
        "تُكتشف الفروقات قبل الإفراج، لا بعده.",
    "Document requests":
        "طلبات المستندات",
    "Documents against each other":
        "المستندات بعضها مقابل بعض",
    "Documents are visible while the goods are at sea; inspection and sampling are set in advance; the decision stays with the agency.":
        "تظهر المستندات والبضاعة في البحر؛ وتُحدَّد المعاينة وأخذ العيّنات مسبقًا؛ ويبقى القرار للجهة الرقابية.",
    "Documents checked against each other, the rules and import prices while the goods are at sea.":
        "تُفحص المستندات بعضها مقابل بعض ومقابل القواعد وأسعار الاستيراد والبضاعة في البحر.",
    "Documents come from the parties to the deal and are checked before arrival; the release decision stays with KGAC.":
        "تأتي المستندات من أطراف الصفقة وتُفحص قبل الوصول؛ ويبقى قرار الإفراج للإدارة العامة للجمارك.",
    "Documents filed before loading, mandatory for sea freight since October 2021":
        "تقديم المستندات قبل التحميل، إلزامي للشحن البحري منذ أكتوبر 2021",
    "Documents from each party":
        "مستندات من كل طرف",
    "Documents from the parties, in one set":
        "مستندات من الأطراف، في مجموعة واحدة",
    "Documents it can trust: from the parties to the deal and checked before arrival. Customs may then extend pre-arrival filing to sea and air, as Instruction 24/2026 opened it for land.":
        "مستندات يمكن الوثوق بها: من أطراف الصفقة ومفحوصة قبل الوصول. وعندها يمكن للجمارك أن توسّع التقديم المسبق إلى البحر والجو، كما فتحته التعليمات الجمركية رقم 24/2026 للبر.",
    "Documents travel by e-mail, WhatsApp and courier":
        "تتنقل المستندات عبر البريد الإلكتروني وواتساب والبريد السريع",
    "Documents, checks and risk signs; decisions in the customs system.":
        "المستندات والفحوص ومؤشرات المخاطر؛ والقرارات في النظام الجمركي.",
    "Duty at Kuwait’s import price":
        "الرسوم بسعر الاستيراد في الكويت",
    "Duty on shipments at sea weeks ahead; loads at ports, crossings and labs; supply of food and other critical goods.":
        "الرسوم على الشحنات في البحر معروفة قبل وصولها بأسابيع؛ والضغط على الموانئ والمنافذ والمختبرات؛ وإمدادات الغذاء والسلع الحيوية الأخرى.",
    "Duty on the declared value":
        "الرسوم على القيمة المصرّح بها",
    "Duty shortfalls show before the goods are released":
        "نقص الرسوم يظهر قبل الإفراج عن البضاعة",
    "Each body sees the data its mandate covers; decisions stay with that body.":
        "ترى كل جهة البيانات التي يشملها اختصاصها؛ ويبقى القرار لتلك الجهة.",
    "Each client's papers sit across inboxes, chats and folders.":
        "أوراق كل عميل موزّعة بين صناديق البريد والمحادثات والمجلدات.",
    "Each company is verified before it starts; each person signs in to their own account, with rights by role.":
        "يُتحقق من كل شركة قبل أن تبدأ؛ ويدخل كل شخص إلى حسابه الخاص، بصلاحيات حسب دوره.",
    "Each deal":
        "كل صفقة",
    "Each deal’s data":
        "بيانات كل صفقة",
    "Each document comes from the party responsible for it and is checked before the goods arrive":
        "يأتي كل مستند من الطرف المسؤول عنه ويُفحص قبل وصول البضاعة",
    "Each document comes from the party to the deal responsible for it; nobody asks for the original a year later.":
        "يأتي كل مستند من طرف الصفقة المسؤول عنه؛ ولا يطلب أحد الأصل بعد عام.",
    "Each document is checked as it arrives. What is wrong goes back to whoever sent it, before the broker declares.":
        "يُفحص كل مستند فور وصوله، ويعود الخطأ إلى مرسِله قبل أن يقدّم المخلّص البيان.",
    "Each party holds its own copy. Nobody checks the copies against each other or against their source.":
        "لكل طرف نسخته الخاصة، ولا أحد يطابق النسخ بعضها ببعض أو بمصدرها.",
    "Each party sends its own documents into the client's file, and Sila chases whoever is late; the declaration's values come ready from documents their senders confirmed, with nothing retyped; errors go back to their sender before the broker declares in the customs system.":
        "يرسل كل طرف مستنداته إلى ملف العميل، وتلاحق صلة المتأخر؛ وتأتي قيم البيان جاهزة من مستندات أكّدها مرسِلوها، دون إعادة إدخال؛ وتعود الأخطاء إلى مرسِلها قبل أن يقدّم المخلّص البيان في النظام الجمركي.",
    "Each party sends its own documents into the file. Sila asks them, and chases whoever is late.":
        "يرسل كل طرف مستنداته إلى الملف بنفسه، وتطلبها صلة منهم وتتابع من يتأخر.",
    "Each sea shipment’s documents are filed and checked before loading; a filing costs KD 49–54, of which CargoX’s share is KD 9.5–10.8.":
        "تُقدَّم مستندات كل شحنة بحرية وتُفحص قبل التحميل؛ ويكلّف التقديم 49–54 د.ك، حصة CargoX منها 9.5–10.8 د.ك.",
    "Each sends its documents once; every party to the deal that needs them uses them.":
        "يرسل كلٌّ مستنداته مرة واحدة، ويستخدمها كل طرف في الصفقة يحتاج إليها.",
    "Economics":
        "الاقتصاديات",
    "Egypt":
        "مصر",
    "Egypt and Kuwait: the scale":
        "مصر والكويت: الحجم",
    "Egypt, sea freight: paid filings a year":
        "مصر، الشحن البحري: التقديمات المدفوعة سنويًا",
    "Egypt: the reference for the price":
        "مصر: مرجع السعر",
    "Egypt: the reference for the price and its effect":
        "مصر: مرجع السعر وأثره",
    "Egypt’s channel is linked to NAFEZA, its national single window: customs sees the shipment before it is loaded.":
        "ترتبط قناة مصر بمنصة «نافذة»، نافذتها الوطنية الواحدة: فترى الجمارك الشحنة قبل تحميلها.",
    "Electronic bill of lading":
        "سند الشحن الإلكتروني",
    "Errors and violations show before the goods arrive":
        "الأخطاء والمخالفات تظهر قبل وصول البضاعة",
    "Errors fixed by their sender":
        "يصحّح المرسِل أخطاءه",
    "Errors found before the goods arrive":
        "أخطاء تُكتشف قبل وصول البضاعة",
    "Errors show up after filing, as requests from customs and the agencies.":
        "تظهر الأخطاء بعد التقديم، في صورة طلبات من الجمارك والجهات الرقابية.",
    "Estimate from CargoX’s reporting":
        "تقدير من تقارير CargoX",
    "Events in order":
        "الأحداث بترتيبها",
    "Every act signed, chained and sealed; any document verified by its number":
        "كل إجراء موقّع ومتسلسل ومختوم؛ وأي مستند يُتحقق منه برقمه",
    "Every binding act":
        "كل إجراء مُلزِم",
    "Every client's files, papers and messages on one desk, for the whole team.":
        "ملفات كل العملاء وأوراقهم ورسائلهم على مكتب واحد، للفريق كله.",
    "Every document of a shipment in one file, from the party that issues it; errors fixed by their senders while the goods are at sea; PAFN and PAI certificates in place before arrival, so no goods wait in port for a document; declarations right the first time.":
        "كل مستندات الشحنة في ملف واحد، من الجهة التي تصدرها؛ وأخطاء يصحّحها مرسِلوها والبضاعة في البحر؛ وشهادات الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة جاهزة قبل الوصول، فلا تنتظر بضاعة في الميناء من أجل مستند؛ وبيانات جمركية صحيحة من المرة الأولى.",
    "Every party in a unified environment":
        "كل الأطراف في بيئة موحّدة",
    "Every party to the deal":
        "كل أطراف الصفقة",
    "Every party to the deal works in a unified environment":
        "كل أطراف الصفقة يعملون في بيئة موحّدة",
    "Every payment matched with the import":
        "كل دفعة مطابَقة مع الاستيراد",
    "Every requirement is met before arrival, so customs can clear with the goods, not the paperwork; the decision stays with customs.":
        "تُستوفى كل المتطلبات قبل الوصول، فتُخلِّص الجمارك البضاعة عند وصولها لا عند اكتمال أوراقها؛ ويبقى القرار للجمارك.",
    "Every screen, e-mail and document in Arabic and English.":
        "كل شاشة ورسالة بريد إلكتروني ومستند بالعربية والإنجليزية.",
    "Examination under a credit, presentation under a collection, on the same set":
        "فحص المستندات في الاعتماد، وتقديمها في التحصيل، على المجموعة نفسها",
    "Examination under a credit, presentation under a collection.":
        "فحص المستندات في الاعتماد، وتقديمها في التحصيل.",
    "Examines the documents under a credit, presents them under a collection; the decision is the bank's":
        "يفحص المستندات في الاعتماد، ويقدّمها في التحصيل؛ والقرار للبنك",
    "Example: a shipment on the officer’s desk":
        "مثال: شحنة على مكتب الموظف",
    "FATF outcomes rated low in Kuwait's 2024 evaluation; Sila gives each importer a verified record":
        "نتائج مباشرة قيّمتها مجموعة العمل المالي (فاتف) بمستوى منخفض في تقييم الكويت لعام 2024؛ وتمنح صلة كل مستورد سجلًا موثّقًا",
    "Fast release":
        "إفراج سريع",
    "Fast release, lower costs, no retyping and documents that customs and banks trust":
        "إفراج سريع وتكاليف أقل ولا إعادة إدخال، ومستندات تثق بها الجمارك والبنوك",
    "Faster release without weaker control":
        "إفراج أسرع دون إضعاف الرقابة",
    "Faster settlement of the deal":
        "تسوية أسرع للصفقة",
    "Fewer amendments":
        "تعديلات أقل",
    "Fewer disputes":
        "نزاعات أقل",
    "Fewer disputes and fines after release":
        "نزاعات وغرامات أقل بعد الإفراج",
    "Filed by Sila, of all declarations":
        "ما تقدّمه صلة من مجموع البيانات الجمركية",
    "Files ranked by what the checks found, with value and origin checked":
        "ملفات مرتّبة بحسب ما كشفته الفحوص، مع فحص القيمة والمنشأ",
    "Filing before loading":
        "التقديم قبل التحميل",
    "Filing cost":
        "كلفة التقديم",
    "Filing fee":
        "رسم التقديم",
    "Filing fee KD 4.85m, declarations KD 8.05m, customs system KD 5.00m":
        "رسم التقديم 4.85 مليون د.ك، والبيانات الجمركية 8.05 مليون د.ك، والنظام الجمركي 5.00 مليون د.ك",
    "Filing fee, KD m":
        "رسم التقديم، مليون د.ك",
    "Filing fee, half of declarations, the customs system":
        "رسم التقديم، ونصف البيانات الجمركية، والنظام الجمركي",
    "Finds patterns and outliers, builds forecasts and scenarios, answers the agencies’ questions with a reference to the data.":
        "يكتشف الأنماط والقيم الشاذة، ويبني التوقعات والسيناريوهات، ويجيب عن أسئلة الجهات مع الإحالة إلى البيانات.",
    "Fingerprinted":
        "البصمة الرقمية",
    "First time":
        "من المرة الأولى",
    "Fixed rules":
        "قواعد ثابتة",
    "Food can be seized for a missing or wrong certificate, found only once the goods are in (PAFN Resolution 6/2023 Art. 54)":
        "قد تُحجز الأغذية بسبب شهادة ناقصة أو خاطئة لا تُكتشف إلا بعد وصول البضاعة (قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 54)",
    "For KGAC, the agencies, ministries, banks and importers, from each shipment's data.":
        "للإدارة العامة للجمارك والجهات الرقابية والوزارات والبنوك والمستوردين، من بيانات كل شحنة.",
    "For banks and courts":
        "للبنوك والمحاكم",
    "For brokers.":
        "للمخلّصين.",
    "For customs":
        "للجمارك",
    "For every party":
        "لكل الأطراف",
    "For importers and brokers":
        "للمستوردين والمخلّصين",
    "For importers.":
        "للمستوردين.",
    "For sea and air, the documents before arrival, on the WCO Data Model":
        "للبحر والجو، المستندات قبل الوصول، وفق نموذج بيانات منظمة الجمارك العالمية",
    "For the head of each customs post":
        "لرئيس كل مركز جمركي",
    "For the state":
        "للدولة",
    "For the state.":
        "للدولة.",
    "Forecasts":
        "التوقعات",
    "Four revenue streams, from the mandate to the customs system":
        "أربعة مصادر للإيرادات، من الإلزام إلى النظام الجمركي",
    "Free":
        "مجانًا",
    "Free for brokers, for every client and every file.":
        "مجانًا للمخلّصين، لكل عميل ولكل ملف.",
    "Free in Kuwait until the mandate. Filing fee: rises through 2027 and is charged in full from 2028. Declarations: 5% of all declarations in 2027 and half from 2028, at today’s lowest broker fees (KD 30 by sea, KD 15 otherwise). Customs system: maintenance and support, an estimated KD 5m a year from 2030; the build is priced by its contract and not included. Not included: the other government contracts.":
        "صلة مجانية في الكويت حتى الإلزام. رسم التقديم: يرتفع خلال 2027 ويُحصَّل كاملًا من 2028. البيانات الجمركية: 5% من جميع البيانات في 2027 ونصفها من 2028، بأدنى أتعاب المخلّصين اليوم (30 د.ك بحرًا و15 د.ك لغيره). النظام الجمركي: الصيانة والدعم، بتقدير 5 ملايين د.ك سنويًا من 2030؛ ويُسعَّر البناء بعقده ولا يدخل في الأرقام. لا تشمل الأرقام: العقود الحكومية الأخرى.",
    "From checks after arrival to control before arrival":
        "من الفحص بعد الوصول إلى الرقابة قبل الوصول",
    "Government grade":
        "بمستوى حكومي",
    "How Sila runs":
        "كيف تعمل صلة",
    "How a new duty or requirement affects volumes, prices, countries and revenue; once in force, its effect shows on each shipment in Sila.":
        "كيف يؤثر رسم أو اشتراط جديد في الأحجام والأسعار والبلدان والإيرادات؛ وبعد سريانه، يظهر أثره على كل شحنة في صلة.",
    "How a shipment’s documents travel today":
        "كيف تتنقل مستندات الشحنة اليوم",
    "Import analytics: from a deal’s price to a measure’s effect":
        "تحليلات الاستيراد: من سعر الصفقة إلى أثر التدبير",
    "Import clearance time, 2012–2014 (ASYCUDA study)":
        "مدة تخليص الواردات، 2012–2014 (دراسة ASYCUDA)",
    "Import files a year":
        "ملف استيراد سنويًا",
    "Importer":
        "المستورد",
    "Importers get fast release, lower costs and certainty":
        "المستوردون يحصلون على إفراج سريع وتكاليف أقل ويقين",
    "Importers, suppliers, carriers and banks across all their deals; front companies and repeated schemes.":
        "المستوردون والموردون والناقلون والبنوك عبر كل صفقاتهم؛ والشركات الوهمية والأساليب المتكررة.",
    "Imports a year that enter duty free on GCC and Arab certificates nobody verifies with their issuer: up to KD 130m of duty at the 5% common rate":
        "واردات سنوية تدخل معفاة من الرسوم بشهادات خليجية وعربية لا يتحقق منها أحد لدى مُصدِرها: حتى 130 مليون د.ك من الرسوم بفئة الرسم الموحدة 5%",
    "Imports before arrival":
        "الواردات قبل الوصول",
    "Imports, 2024":
        "الواردات، 2024",
    "In Egypt a shipment whose documents were filed before loading can take the green lane with immediate release. Time to release fell from 16–29 days to 3–9, the national single window’s operator reported in WCO News.":
        "في مصر، يمكن للشحنة التي قُدّمت مستنداتها قبل التحميل أن تسلك المسار الأخضر بإفراج فوري. وانخفضت مدة الإفراج من 16–29 يومًا إلى 3–9 أيام، وفق ما أفاد به مشغّل النافذة الوطنية الواحدة في WCO News.",
    "In all three countries":
        "في البلدان الثلاثة",
    "In batches, for a public chain":
        "على دفعات، لسلسلة عامة",
    "Inspection and sampling set before arrival":
        "المعاينة وأخذ العيّنات محدّدة قبل الوصول",
    "Inspection and sampling set while the goods are at sea":
        "المعاينة وأخذ العيّنات محدّدة والبضاعة في البحر",
    "Inspection or sampling set while the goods are at sea.":
        "تُحدَّد المعاينة أو أخذ العيّنات والبضاعة في البحر.",
    "Inspection plan":
        "خطة المعاينة",
    "Invoice, packing list, certificate of origin legalised by a chamber":
        "الفاتورة وقائمة التعبئة وشهادة المنشأ مصدّقة من غرفة تجارة",
    "Invoices nobody can trace":
        "فواتير لا يمكن تتبّعها",
    "It puts everyone around a shipment into a unified digital environment: importers, exporters, forwarders, shipping agents, brokers, banks, customs and the approving agencies. Each document is sent once by its source, checked, and used by every party that needs it. Customs and the agencies see each import at or before departure, so they plan their inspections and tests before the goods arrive.":
        "تجمع كل من حول الشحنة في بيئة رقمية موحّدة: المستوردين والمصدّرين ووكلاء الشحن والوكلاء الملاحيين والمخلّصين والبنوك والجمارك والجهات الرقابية. يُرسَل كل مستند مرة واحدة من مصدره، فيُفحَص، ويستخدمه كل طرف يحتاج إليه. وتطّلع الجمارك والجهات الرقابية على كل شحنة واردة عند مغادرتها أو قبل ذلك، فتخطط للمعاينة والفحوصات المخبرية قبل وصول البضاعة.",
    "It sees the difference at once and sends a corrected document.":
        "يرى الفرق فورًا ويرسل مستندًا مصحّحًا.",
    "It turns them into data and finds what doesn’t match; the sender confirms anything uncertain.":
        "يحوّلها إلى بيانات ويكتشف ما لا يتطابق؛ ويؤكد المرسِل كل ما هو غير مؤكد.",
    "June 2026":
        "يونيو 2026",
    "KD 0":
        "0 د.ك",
    "KD 1,240 at stake":
        "1,240 د.ك معرّضة للخطر",
    "KD 10–20":
        "10–20 د.ك",
    "KD 11.7bn":
        "11.7 مليار د.ك",
    "KD 124.9m":
        "124.9 مليون د.ك",
    "KD 13–44m":
        "13–44 مليون د.ك",
    "KD 16.1m":
        "16.1 مليون د.ك",
    "KD 17.9m":
        "17.9 مليون د.ك",
    "KD 2,130":
        "2,130 د.ك",
    "KD 2.4m":
        "2.4 مليون د.ك",
    "KD 2.6bn":
        "2.6 مليار د.ك",
    "KD 201m in ten months of 2023/24":
        "201 مليون د.ك في عشرة أشهر من 2023/24",
    "KD 240m":
        "240 مليون د.ك",
    "KD 30":
        "30 د.ك",
    "KD 30 · KD 15":
        "30 د.ك · 15 د.ك",
    "KD 30–100":
        "30–100 د.ك",
    "KD 4.7–5.3m":
        "4.7–5.3 مليون د.ك",
    "KD 5m":
        "5 ملايين د.ك",
    "KD 890":
        "890 د.ك",
    "KD 9.5–10.8":
        "9.5–10.8 د.ك",
    "KGAC":
        "الإدارة العامة للجمارك",
    "KGAC and the customs system":
        "الإدارة العامة للجمارك والنظام الجمركي",
    "KGAC decides":
        "الإدارة العامة للجمارك تقرّر",
    "KGAC names pre-clearance, risk targeting and information-sharing as its agenda":
        "الإدارة العامة للجمارك تحدد أولوياتها: التخليص المسبق، واستهداف المخاطر، وتبادل المعلومات",
    "KGAC sees the shipment":
        "الإدارة العامة للجمارك ترى الشحنة",
    "KGAC, Ministry of Commerce and Industry":
        "الإدارة العامة للجمارك، وزارة التجارة والصناعة",
    "KGAC, Ministry of Commerce and Industry, oversight bodies":
        "الإدارة العامة للجمارك، وزارة التجارة والصناعة، الجهات الرقابية",
    "KGAC, Public Authority for Industry":
        "الإدارة العامة للجمارك، الهيئة العامة للصناعة",
    "KGAC, the Central Bank of Kuwait, the agencies and the government decide in their own systems; Sila records each decision with its reference.":
        "تقرّر الإدارة العامة للجمارك وبنك الكويت المركزي والجهات الرقابية والحكومة في أنظمتها؛ وتسجّل صلة كل قرار بمرجعه.",
    "KGAC: customs value":
        "الإدارة العامة للجمارك: القيمة الجمركية",
    "KGAC: release":
        "الإدارة العامة للجمارك: الإفراج",
    "KGAC: shipments ranked by risk":
        "الإدارة العامة للجمارك: شحنات مرتّبة حسب المخاطر",
    "KGAC’s and the agencies’ systems stay as they are; every decision stays with customs, the banks and the agencies.":
        "تبقى أنظمة الإدارة العامة للجمارك والجهات الرقابية كما هي؛ ويبقى كل قرار للجمارك والبنوك والجهات الرقابية.",
    "KPA and the shipping agents":
        "مؤسسة الموانئ الكويتية والوكلاء الملاحيون",
    "Kuwait contracts Sila to build its new customs system (2028); in service in 2030, maintained and supported by Sila; the build is priced by its contract.":
        "تتعاقد الكويت مع صلة لبناء نظامها الجمركي الجديد (2028)؛ ويدخل الخدمة في 2030، وتتولى صلة صيانته ودعمه؛ ويُسعَّر البناء بعقده.",
    "Kuwait has 1.15 times as many import files, in every mode, as Egypt has paid sea filings; by sea alone, about 195,000.":
        "لدى الكويت من ملفات الاستيراد، بكل وسائل النقل، 1.15 ضعف التقديمات البحرية المدفوعة في مصر؛ وبحرًا وحده نحو 195,000.",
    "Kuwait imports about KD 11.7bn a year, and the documents behind it travel as copies by e-mail, WhatsApp and courier: 96 hours of document work per import, against 3.4 in high-income OECD economies, and last in the GCC on the World Bank's logistics index. Customs sees most files only at the declaration, after the goods have landed, on scans nobody verifies with their issuers: about KD 240m of duty a year is assessed on them, and KD 2.6bn of imports enter duty free on certificates nobody checks.":
        "تستورد الكويت نحو 11.7 مليار د.ك سنويًا، وتتنقل مستنداتها نسخًا عبر البريد الإلكتروني وواتساب والبريد السريع: 96 ساعة من الأعمال المستندية لكل شحنة واردة، مقابل 3.4 ساعات في اقتصادات منظمة التعاون الاقتصادي والتنمية مرتفعة الدخل، والمرتبة الأخيرة خليجيًا في مؤشر الأداء اللوجستي للبنك الدولي. ولا ترى الجمارك معظم الملفات إلا عند تقديم البيان، بعد وصول البضاعة، على نسخ ممسوحة لا يتحقق منها أحد لدى مُصدِريها: تُربط عليها نحو 240 مليون د.ك من الرسوم سنويًا، وتدخل واردات بقيمة 2.6 مليار د.ك معفاة من الرسوم بشهادات لا يتحقق منها أحد.",
    "Kuwait in the World Bank's logistics index 2023, last in the GCC; New Kuwait aims for a regional trade hub":
        "ترتيب الكويت في مؤشر الأداء اللوجستي للبنك الدولي 2023، والأخيرة خليجيًا؛ وتسعى كويت جديدة إلى مركز تجاري إقليمي",
    "Kuwait ratifies the WTO Trade Facilitation Agreement, whose Art. 7.1 asks for pre-arrival processing":
        "الكويت تصادق على اتفاقية تيسير التجارة لمنظمة التجارة العالمية، التي تطلب مادتها 7.1 المعالجة قبل الوصول",
    "Kuwait's 2024 FATF evaluation rated 4 of 11 outcomes low; invoices nobody can trace are a known laundering channel.":
        "صنّف تقييم مجموعة العمل المالي (فاتف) للكويت في 2024 أربعًا من النتائج المباشرة الإحدى عشرة بمستوى فعالية منخفض، والفواتير التي لا يمكن تتبّعها قناة معروفة لغسل الأموال.",
    "Kuwait's own rules":
        "قواعد الكويت نفسها",
    "Kuwait, every mode: import files a year":
        "الكويت، كل وسائل النقل: ملفات الاستيراد سنويًا",
    "Kuwaiti imports: KD 11.7bn a year without a unified digital environment":
        "الواردات الكويتية: 11.7 مليار د.ك سنويًا بلا بيئة رقمية موحّدة",
    "LED lighting · China → Shuwaikh Port":
        "مصابيح LED · الصين → ميناء الشويخ",
    "Land imports may be pre-cleared before trucks reach the border (Instruction 24/2026)":
        "يجوز التخليص المسبق للواردات البرية قبل وصول الشاحنات إلى الحدود (التعليمات الجمركية رقم 24/2026)",
    "Less storage and demurrage at the port":
        "تخزين ورسوم تأخير أقل في الميناء",
    "Letters of credit and collections on the same set; each payment matched with the import.":
        "الاعتمادات المستندية والتحصيل المستندي على المجموعة نفسها؛ وكل دفعة مطابَقة مع الاستيراد.",
    "Linked to the single window, by CargoX":
        "مرتبطة بالنافذة الواحدة، وفق CargoX",
    "Links between parties":
        "الروابط بين الأطراف",
    "Market prices for each product and country from real contracts; undervaluation, dumping and the effect of duties on prices.":
        "أسعار السوق لكل سلعة وبلد من عقود فعلية؛ والتصريح بقيم أقل من الحقيقية، والإغراق، وأثر الرسوم في الأسعار.",
    "Ministry of Finance, Central Statistical Bureau":
        "وزارة المالية، الإدارة المركزية للإحصاء",
    "Ministry of Finance, PAFN, KPA":
        "وزارة المالية، الهيئة العامة للغذاء والتغذية، مؤسسة الموانئ الكويتية",
    "Modelling measures":
        "نمذجة التدابير",
    "Module":
        "الوحدة",
    "More duty a year at the 13% rise Egypt's single-window operator reported once documents came before the goods":
        "رسوم إضافية سنويًا بزيادة الـ13% التي أفاد بها مشغّل النافذة الواحدة في مصر بعد أن باتت المستندات تسبق البضاعة",
    "More duty collected":
        "تحصيل رسوم أكثر",
    "More revenue, control before arrival and data for decisions":
        "إيرادات أكثر، ورقابة قبل الوصول، وبيانات للقرار",
    "New Kuwait’s goal: a regional trade and financial hub":
        "هدف كويت جديدة: مركز تجاري ومالي إقليمي",
    "No change to other systems":
        "لا تغيير في الأنظمة الأخرى",
    "No change to the customs system":
        "لا تغيير في النظام الجمركي",
    "No goods waiting in port for a document":
        "لا بضاعة تنتظر في الميناء من أجل مستند",
    "No record can be changed or deleted unnoticed: each is chained to those before it, and sealing in a public blockchain protects them even from Sila. The evidence outlives any one system.":
        "لا يمكن تغيير أي سجل أو حذفه دون أن يُلاحَظ: كل سجل مرتبط بما قبله، والختم في سلسلة كتل عامة يحميها حتى من صلة نفسها. والأدلة تبقى بعد أي نظام بعينه.",
    "No system changes:":
        "لا تغيير في الأنظمة:",
    "Nobody checks them against each other":
        "لا أحد يطابقها بعضها ببعض",
    "Nobody verifies the documents with their issuers, so a forged invoice or certificate looks genuine":
        "لا أحد يتحقق من المستندات لدى مُصدِريها، فتبدو الفاتورة أو الشهادة المزوّرة أصلية",
    "None of it is checked before the goods land.":
        "ولا يُفحص شيء من ذلك قبل وصول البضاعة.",
    "Oct 2021":
        "أكتوبر 2021",
    "Of KD 49–54 paid for a filing":
        "من 49–54 د.ك تُدفع عن كل تقديم",
    "Of document work per import":
        "من الأعمال المستندية لكل شحنة واردة",
    "Of permit applications processed within 10 minutes today (Singapore Customs)":
        "من طلبات التصاريح تُنجز خلال 10 دقائق اليوم (جمارك سنغافورة)",
    "Officer’s decision":
        "قرار الموظف",
    "On arrival":
        "عند الوصول",
    "On the World Customs Organization’s data model":
        "وفق نموذج بيانات منظمة الجمارك العالمية",
    "One file":
        "ملف واحد",
    "One set":
        "مجموعة واحدة",
    "One set of documents per shipment; what is missing and who sends it":
        "مجموعة مستندات واحدة لكل شحنة؛ وما ينقصها ومن يرسله",
    "One set per shipment":
        "مجموعة واحدة لكل شحنة",
    "Order":
        "الطلب",
    "Order, tariff codes, its import licence and PAFN and PAI approvals, its broker's appointment":
        "الطلبية والبنود الجمركية ورخصة الاستيراد وموافقات الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة وتعيين المخلّص",
    "Other countries: faster release and more customs revenue":
        "تجارب دول أخرى: إفراج أسرع وإيرادات جمركية أكثر",
    "Other government contracts, from customs outward, are priced by each contract and not forecast. Delivery orders, port and terminal charges and demurrage belong to shipping agents, terminals and carriers, not Sila.":
        "العقود الحكومية الأخرى، من الجمارك فصاعدًا، يُسعَّر كلٌّ منها بعقده ولا تدخل في التوقعات. وأذونات التسليم ورسوم الموانئ والمحطات ورسوم التأخير تعود إلى الوكلاء الملاحيين والمحطات والناقلين، لا إلى صلة.",
    "PAFN and PAI":
        "الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة",
    "PAFN, PAI and the other authorities":
        "الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة والجهات الأخرى",
    "PAI: the inspection plan":
        "الهيئة العامة للصناعة: خطة المعاينة",
    "Paid by the foreign exporter on every import, once a customs instruction makes Sila the mandatory pre-arrival system: 2027, in full from 2028.":
        "يدفعه المصدّر الأجنبي على كل شحنة واردة، بعد أن تجعل التعليمات الجمركية صلة النظام الإلزامي للتقديم المسبق: 2027، وكاملًا من 2028.",
    "Paid sea filings a year":
        "تقديم بحري مدفوع سنويًا",
    "Parties and officers ask about a shipment, a requirement or the law and get an answer with its source.":
        "يسأل الأطراف والموظفون عن شحنة أو اشتراط أو القانون، ويحصلون على إجابة بمصدرها.",
    "Parties to the deal against sanctions lists":
        "أطراف الصفقة مقابل قوائم العقوبات",
    "Parties, ports and dates across every document of the shipment":
        "الأطراف والموانئ والتواريخ في كل مستندات الشحنة",
    "Payments for imports":
        "مدفوعات الواردات",
    "Per discrepant presentation at the bank, while the supplier's payment waits":
        "عن كل تقديم غير مطابق لدى البنك، بينما تنتظر دفعة المورّد",
    "Per shipment, checked as each document comes in; each party sees what its role needs":
        "لكل شحنة، يُفحص مع وصول كل مستند، ويرى كل طرف ما يحتاجه دوره",
    "Permit approval after TradeNet's launch (UNESCAP case study)":
        "الموافقة على التصاريح بعد إطلاق TradeNet (دراسة حالة UNESCAP)",
    "Planning":
        "التخطيط",
    "Port inspection set while the goods are at sea":
        "معاينة في الميناء تُحدَّد والبضاعة في البحر",
    "Pre-clearance for every mode needs reliable data":
        "التخليص المسبق لكل وسائل النقل يحتاج إلى بيانات موثوقة",
    "Prepared from checked data and filed by Sila, once a customs rule lets it declare (2027): 5% of all declarations in 2027, half from 2028.":
        "يُعدّ من بيانات مفحوصة وتقدّمه صلة، بعد أن تسمح لها قاعدة جمركية بتقديم البيان (2027): 5% من جميع البيانات الجمركية في 2027، ونصفها من 2028.",
    "Prepares the declaration from checked documents before arrival":
        "يُعدّ البيان من مستندات مفحوصة قبل الوصول",
    "Price against import prices of the same goods":
        "السعر مقابل أسعار استيراد السلع نفسها",
    "Prices, countries, routes and outliers for each deal and across all shipments in Sila.":
        "الأسعار والبلدان والمسارات والقيم الشاذة لكل صفقة وعبر كل الشحنات في صلة.",
    "Prices, routes, parties and forecasts from real deals":
        "الأسعار والمسارات والأطراف والتوقعات من صفقات فعلية",
    "Problems are found after landing, when they are slowest and dearest to fix. Demurrage runs from day 6: KD 10–20 a box a day.":
        "تُكتشف المشكلات بعد الوصول، حين يكون إصلاحها أبطأ وأعلى كلفة. وتبدأ رسوم تأخير الحاويات من اليوم السادس: 10–20 د.ك للحاوية يوميًا.",
    "Query to the importer":
        "استفسار إلى المستورد",
    "Ranked by risk, at each post":
        "مرتّبة حسب المخاطر، في كل مركز جمركي",
    "Reading and checks":
        "القراءة والفحوص",
    "Records and verification":
        "السجلات والتحقق",
    "Records everyone can rely on":
        "سجلات يعتمد عليها الجميع",
    "Reference: CargoX’s share of one Egyptian filing":
        "المرجع: حصة CargoX من تقديم واحد في مصر",
    "Reference: the bottom of today’s broker fees: KD 30–100 by sea, KD 15–50 otherwise":
        "المرجع: الحد الأدنى لأتعاب المخلّصين اليوم، وهي 30–100 د.ك بحرًا و15–50 د.ك لغيره",
    "Release":
        "الإفراج",
    "Release of regulated goods through the single window: PAFN Resolution 6/2023 for food, PAI's KUCAS certificates of conformity for industrial goods":
        "الإفراج عن السلع الخاضعة للرقابة عبر النافذة الواحدة: قرار الهيئة العامة للغذاء والتغذية رقم 6/2023 للأغذية، وشهادات المطابقة ضمن KUCAS لدى الهيئة العامة للصناعة للسلع الصناعية",
    "Reports and dashboards":
        "التقارير ولوحات المتابعة",
    "Requirements for the goods":
        "متطلبات البضاعة",
    "Requirements known at order":
        "المتطلبات معروفة عند الطلب",
    "Reused documents":
        "مستندات مستخدمة سابقًا",
    "Revenue":
        "الإيرادات",
    "Revenue and growth, 2027–2035":
        "الإيرادات والنمو، 2027–2035",
    "Revenue and resources planned on actual data":
        "الإيرادات والموارد مخطّطة على بيانات فعلية",
    "Revenue grows from KD 1.8m in 2027 to KD 17.9m in 2035":
        "الإيرادات تنمو من 1.8 مليون د.ك في 2027 إلى 17.9 مليون د.ك في 2035",
    "Revenue in 2030":
        "الإيرادات في 2030",
    "Revenue in 2035":
        "الإيرادات في 2035",
    "Revenue, 2027–2035":
        "الإيرادات، 2027–2035",
    "Revenue, KD m a year":
        "الإيرادات، مليون د.ك سنويًا",
    "Revenue, planning and control":
        "الإيرادات والتخطيط والرقابة",
    "Risk profiles":
        "ملفات المخاطر",
    "Rules kept current":
        "قواعد محدَّثة باستمرار",
    "Rules written from the law":
        "قواعد مستمدّة من القانون",
    "Rwanda":
        "رواندا",
    "SF-26-0412":
        "SF-26-0412",
    "Scattered documents cost business and the budget":
        "المستندات المتفرقة تكلّف قطاع الأعمال والميزانية",
    "Sea 195k · air 125k · land 170k":
        "بحرًا 195 ألفًا · جوًا 125 ألفًا · برًا 170 ألفًا",
    "Sea; air from 1 January 2026":
        "بحرًا؛ وجوًا من 1 يناير 2026",
    "Sealed":
        "الختم",
    "See the documents of regulated goods; plan control in advance":
        "تطّلع على مستندات السلع الخاضعة للرقابة، وتخطط للرقابة مسبقًا",
    "Sees the shipment and its risk signs before arrival; decides in the customs system":
        "ترى الشحنة ومؤشرات مخاطرها قبل الوصول، وتقرّر في النظام الجمركي",
    "Sees where each document is and what is missing":
        "يرى أين كل مستند وما الذي ينقص",
    "Seized":
        "الحجز",
    "Sent":
        "الإرسال",
    "Sent once, by its source":
        "يُرسَل مرة واحدة، من مصدره",
    "Shipment file":
        "ملف الشحنة",
    "Shipments before arrival ranked by risk; each post's monthly brief":
        "شحنات قبل الوصول مرتّبة حسب المخاطر؛ وتقرير شهري لكل مركز جمركي",
    "Shortfalls found before release, with the amount at stake":
        "نقص يُكتشف قبل الإفراج، مع المبلغ المعرّض للخطر",
    "Shuwaikh and Shuaiba, 896,000 TEU in 2024; the 14 agents KPA approves file the manifest and issue the delivery order":
        "الشويخ والشعيبة، 896,000 حاوية نمطية في 2024؛ ويقدّم الوكلاء الملاحيون الـ14 المعتمدون لدى مؤسسة الموانئ الكويتية بيان الحمولة ويصدرون إذن التسليم",
    "Signed":
        "التوقيع",
    "Signed records under Law 20/2014, audit, Arabic first":
        "سجلات موقّعة وفق القانون رقم 20/2014، وتدقيق، والعربية أولًا",
    "Sila brings a shipment’s documents from the parties to the deal, checks them before arrival and hands each system what it needs. Each system keeps its work and its decisions.":
        "تجلب صلة مستندات الشحنة من أطراف الصفقة، وتفحصها قبل الوصول، وتسلّم كل نظام ما يحتاج إليه. ويحتفظ كل نظام بعمله وقراراته.",
    "Sila brings business and the state into a unified digital environment":
        "صلة تجمع قطاع الأعمال والدولة في بيئة رقمية موحّدة",
    "Sila continues the state’s path to digital customs":
        "صلة تواصل مسار الدولة نحو الجمارك الرقمية",
    "Sila is a trade and customs platform.":
        "صلة منصة للتجارة والجمارك.",
    "Sila is free for everyone in Kuwait until 2027, when a customs instruction makes it the mandatory pre-arrival system, as CargoX is in Egypt: a filing fee on every import, paid by the foreign exporter. Sila files declarations itself, half of all from 2028, at today's lowest broker fees, and from 2030 maintains and supports Kuwait's new customs system. Revenue grows from KD 1.8m in 2027 to KD 17.9m in 2035.":
        "صلة مجانية للجميع في الكويت حتى 2027، حين تجعلها التعليمات الجمركية النظام الإلزامي للتقديم المسبق، كما هي CargoX في مصر: رسم تقديم على كل شحنة واردة يدفعه المصدّر الأجنبي. وتقدّم صلة البيانات الجمركية بنفسها، نصف جميع البيانات من 2028، بأدنى أتعاب المخلّصين اليوم، ومن 2030 تتولى صيانة النظام الجمركي الجديد للكويت ودعمه. وتنمو الإيرادات من 1.8 مليون د.ك في 2027 إلى 17.9 مليون د.ك في 2035.",
    "Sila works beside Kuwait’s systems":
        "صلة تعمل إلى جانب أنظمة الكويت",
    "Sila's revenue in 2035, from KD 1.8m in 2027":
        "إيرادات صلة في 2035، من 1.8 مليون د.ك في 2027",
    "Sila’s filing fee is set at that share and paid by the foreign exporter, as in Egypt; the fee is agreed with the state.":
        "يُحدَّد رسم التقديم في صلة بتلك الحصة ويدفعه المصدّر الأجنبي، كما في مصر؛ ويُتفق على الرسم مع الدولة.",
    "Sila’s place":
        "موقع صلة",
    "Singapore":
        "سنغافورة",
    "Source: Broker fees: Sila’s Kuwait market study (estimate); Maersk Kuwait import tariff; RCL (8 Dec 2023) and Emirates Line local charges; NBK fee structure; PAFN Resolution 6/2023 Art. 54; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; GCC common external tariff (5%); Egypt: WCO News 99 (2022).":
        "المصدر: أتعاب المخلّصين: دراسة صلة لسوق الكويت (تقدير)؛ تعرفة الاستيراد لدى Maersk في الكويت؛ الرسوم المحلية لدى RCL (8 ديسمبر 2023) وEmirates Line؛ جدول رسوم بنك الكويت الوطني؛ قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 54؛ الإيرادات الجمركية: وزارة المالية عبر Times Kuwait (3 أبريل 2024)؛ الواردات حسب الشريك: UN Comtrade، الكويت 2024؛ التعرفة الجمركية الموحدة لدول مجلس التعاون (5%)؛ مصر: WCO News، العدد 99 (2022).",
    "Source: CargoX ACI, price list and help centre (USD 31–35 of USD 160–175); WCO News 99 (2022); Kuwait’s import files: Sila’s Kuwait market study. Dollar amounts in dinars at KD 1 = USD 3.25.":
        "المصدر: CargoX ACI، قائمة الأسعار ومركز المساعدة (31–35 دولارًا من 160–175 دولارًا)؛ WCO News، العدد 99 (2022)؛ ملفات الاستيراد في الكويت: دراسة صلة لسوق الكويت. المبالغ بالدولار محوّلة إلى الدينار بسعر 1 د.ك = 3.25 دولارات.",
    "Source: Common Customs Law of the GCC States (Law 10/2003) Art. 15, 25–27, 85, 88 (customs value by the WTO Agreement on Customs Valuation); UN Comtrade, Kuwait’s imports (CIF) by product and partner. The shipment is an example: KD 890 of duty on the declared value against KD 2,130 at Kuwait’s import price.":
        "المصدر: قانون الجمارك الموحد لدول مجلس التعاون (القانون رقم 10/2003)، المواد 15 و25–27 و85 و88 (القيمة الجمركية وفق اتفاقية منظمة التجارة العالمية بشأن التقييم الجمركي)؛ UN Comtrade، واردات الكويت (سيف) حسب السلعة والشريك. الشحنة مثال: 890 د.ك من الرسوم على القيمة المصرّح بها مقابل 2,130 د.ك بسعر الاستيراد في الكويت.",
    "Source: Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); Egypt: WCO News 99 (2022); World Bank, Logistics Performance Index 2023 (GCC-Stat Weekly 241); New Kuwait 2035; FATF mutual evaluation of Kuwait (2024).":
        "المصدر: الإيرادات الجمركية: وزارة المالية عبر Times Kuwait (3 أبريل 2024)؛ مصر: WCO News، العدد 99 (2022)؛ البنك الدولي، مؤشر الأداء اللوجستي 2023 (النشرة الأسبوعية للمركز الإحصائي الخليجي، العدد 241)؛ كويت جديدة 2035؛ التقييم المتبادل للكويت من مجموعة العمل المالي (2024).",
    "Source: Egypt: CargoX ACI, price list and help centre; broker fees: Sila’s Kuwait market study (215k sea and 442k other declarations); the customs system: Sila’s estimate. Dollar amounts in dinars at KD 1 = USD 3.25.":
        "المصدر: مصر: CargoX ACI، قائمة الأسعار ومركز المساعدة؛ أتعاب المخلّصين: دراسة صلة لسوق الكويت (215 ألف بيان بحري و442 ألف بيان آخر)؛ النظام الجمركي: تقدير صلة. المبالغ بالدولار محوّلة إلى الدينار بسعر 1 د.ك = 3.25 دولارات.",
    "Source: Egypt: WCO News 99 (2022), CargoX; Singapore: Singapore Customs, UNESCAP/UNNExT case study on TradeNet; Rwanda: ASYCUDA study, TradeMark Africa (USD 18m). Dollar amounts in dinars at KD 1 = USD 3.25.":
        "المصدر: مصر: WCO News، العدد 99 (2022)، وCargoX؛ سنغافورة: جمارك سنغافورة، ودراسة حالة UNESCAP/UNNExT عن TradeNet؛ رواندا: دراسة ASYCUDA، وTradeMark Africa (18 مليون دولار). المبالغ بالدولار محوّلة إلى الدينار بسعر 1 د.ك = 3.25 دولارات.",
    "Source: GCC Common Customs Law Art. 30, 36, 39 (cargo manifests on arrival); KGAC Instruction 24/2026 (land pre-clearance, 13 May 2026); customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Maersk Kuwait import tariff.":
        "المصدر: قانون الجمارك الموحد لدول مجلس التعاون، المواد 30 و36 و39 (بيانات الحمولة عند الوصول)؛ التعليمات الجمركية رقم 24/2026 (التخليص المسبق للواردات البرية، 13 مايو 2026)؛ الإيرادات الجمركية: وزارة المالية عبر Times Kuwait (3 أبريل 2024)؛ الواردات حسب الشريك: UN Comtrade، الكويت 2024؛ تعرفة الاستيراد لدى Maersk في الكويت.",
    "Source: GCC Common Customs Law Art. 30, 36, 39; KGAC Instruction 24/2026; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; FATF mutual evaluation of Kuwait (2024); PAFN Resolution 6/2023 Art. 54.":
        "المصدر: قانون الجمارك الموحد لدول مجلس التعاون، المواد 30 و36 و39؛ التعليمات الجمركية رقم 24/2026؛ الإيرادات الجمركية: وزارة المالية عبر Times Kuwait (3 أبريل 2024)؛ الواردات حسب الشريك: UN Comtrade، الكويت 2024؛ التقييم المتبادل للكويت من مجموعة العمل المالي (2024)؛ قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 54.",
    "Source: Imports: CSB via Al-Rai (18 Mar 2025) and Times Kuwait. Import files by mode: Sila’s Kuwait market study (KGAC publishes no count; estimated from containers, air tonnage and trucks). Document work: World Bank, Doing Business 2020, Kuwait (2019 data; USD 332 against USD 24 a shipment). Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024). Legalisation: US International Trade Administration, Kuwait Country Commercial Guide (29 Apr 2026). Banks: CBK, banking system structure (30 Sep 2025). Authorities: Kuwait’s customs tariff.":
        "المصدر: الواردات: الإدارة المركزية للإحصاء عبر جريدة الراي (18 مارس 2025) وTimes Kuwait. ملفات الاستيراد حسب وسيلة النقل: دراسة صلة لسوق الكويت (لا تنشر الإدارة العامة للجمارك عددًا لها؛ مُقدَّرة من الحاويات وأطنان الشحن الجوي والشاحنات). الأعمال المستندية: البنك الدولي، ممارسة أنشطة الأعمال 2020، الكويت (بيانات 2019؛ 332 دولارًا مقابل 24 دولارًا للشحنة). الإيرادات الجمركية: وزارة المالية عبر Times Kuwait (3 أبريل 2024). التصديق: إدارة التجارة الدولية الأمريكية، الدليل التجاري للكويت (29 أبريل 2026). البنوك: بنك الكويت المركزي، هيكل الجهاز المصرفي (30 سبتمبر 2025). الجهات: التعرفة الجمركية الكويتية.",
    "Source: Imports: CSB via Al-Rai (18 Mar 2025) and Times Kuwait. Import files: Sila’s Kuwait market study, estimated from containers (KPA), air cargo (DGCA) and trucks, as KGAC publishes no count. Customs revenue: about KD 240m a year, Ministry of Finance via Times Kuwait (3 Apr 2024). Duty-free imports: UN Comtrade, Kuwait 2024. Egypt: WCO News 99 (2022). Document work: World Bank, Doing Business 2020, Kuwait (2019 data). Logistics: World Bank, Logistics Performance Index 2023. Revenue: slide 29.":
        "المصدر: الواردات: الإدارة المركزية للإحصاء عبر جريدة الراي (18 مارس 2025) وTimes Kuwait. ملفات الاستيراد: دراسة صلة لسوق الكويت، مُقدَّرة من الحاويات (مؤسسة الموانئ الكويتية) والشحن الجوي (الإدارة العامة للطيران المدني) والشاحنات، إذ لا تنشر الإدارة العامة للجمارك عددًا لها. الإيرادات الجمركية: نحو 240 مليون د.ك سنويًا، وزارة المالية عبر Times Kuwait (3 أبريل 2024). الواردات المعفاة: UN Comtrade، الكويت 2024. مصر: WCO News، العدد 99 (2022). الأعمال المستندية: البنك الدولي، ممارسة أنشطة الأعمال 2020، الكويت (بيانات 2019). الأداء اللوجستي: البنك الدولي، مؤشر الأداء اللوجستي 2023. الإيرادات: الشريحة 29.",
    "Source: KGAC: single-window notification to the WTO (2 Jun 2025), Cabinet Resolution 73/2015, Customs Instruction 50/2003 (amended 2018), import workflow and FAQ; GCS (the 2005 contract); GCC customs link (LexisNexis ME, 8 Jan 2026); Saudi–Kuwait customs link (TradeArabia, Aug 2026); KPA statistics 2024; PAFN Resolution 6/2023; PAI: KUCAS guidelines; NBK and KFH (2025); broker fees: Sila’s Kuwait market study.":
        "المصدر: الإدارة العامة للجمارك: إخطار النافذة الواحدة إلى منظمة التجارة العالمية (2 يونيو 2025)، وقرار مجلس الوزراء رقم 73/2015، والتعليمات الجمركية رقم 50/2003 (المعدّلة في 2018)، وإجراءات الاستيراد والأسئلة الشائعة؛ GCS (عقد 2005)؛ الربط الجمركي الخليجي (LexisNexis ME، 8 يناير 2026)؛ الربط الجمركي السعودي الكويتي (TradeArabia، أغسطس 2026)؛ إحصاءات مؤسسة الموانئ الكويتية 2024؛ قرار الهيئة العامة للغذاء والتغذية رقم 6/2023؛ الهيئة العامة للصناعة: أدلة KUCAS؛ بنك الكويت الوطني وبيت التمويل الكويتي (2025)؛ أتعاب المخلّصين: دراسة صلة لسوق الكويت.",
    "Source: Model: Sila’s financial model for Kuwait (the mandate at CargoX’s share and Sila declaring, both from 2027); broker fees: Sila’s Kuwait market study. Nominal; KD 1 = USD 3.25.":
        "المصدر: النموذج: النموذج المالي لصلة في الكويت (الإلزام بحصة CargoX، وتقديم صلة للبيانات، كلاهما من 2027)؛ أتعاب المخلّصين: دراسة صلة لسوق الكويت. بالقيمة الاسمية؛ 1 د.ك = 3.25 دولارات.",
    "Source: Sila for customs brokers: the broker’s desk, the declaration sheet and the filing package, on the platform in service (October 2026), with Kuwait’s customs system.":
        "المصدر: صلة للمخلّصين الجمركيين: مكتب المخلّص وورقة البيان وحزمة التقديم، على المنصة العاملة (أكتوبر 2026)، مع النظام الجمركي الكويتي.",
    "Source: Sila’s analytics on the documents of the shipments in Sila; the bodies named by their mandates.":
        "المصدر: تحليلات صلة على مستندات الشحنات في صلة؛ والجهات مسمّاة بحسب اختصاصاتها.",
    "Source: Sila’s rules: checks on the tariff, value, origin and the export declaration; for Kuwait, Kuwait’s customs tariff, PAFN Resolution 6/2023, PAI’s KUCAS guidelines and GCC and GAFTA origin rules.":
        "المصدر: قواعد صلة: فحوص التعرفة والقيمة والمنشأ وبيان التصدير؛ وللكويت: التعرفة الجمركية الكويتية، وقرار الهيئة العامة للغذاء والتغذية رقم 6/2023، وأدلة KUCAS لدى الهيئة العامة للصناعة، وقواعد المنشأ الخليجية وقواعد منطقة التجارة الحرة العربية الكبرى.",
    "Source: The Sila platform in service, October 2026: end-to-end deals by sea (credit and collection), air and road; requests for documents by link, release on consent, the declaration sheet and the bank’s set.":
        "المصدر: منصة صلة العاملة، أكتوبر 2026: صفقات متكاملة بحرًا (اعتماد مستندي وتحصيل مستندي) وجوًا وبرًا؛ طلب المستندات عبر رابط، والإتاحة بالموافقة، وورقة البيان، ومجموعة مستندات البنك.",
    "Source: The Sila platform in the form proposed for Kuwait.":
        "المصدر: منصة صلة بالصيغة المقترحة للكويت.",
    "Source: The Sila platform in the form proposed for Kuwait; Law 20/2014 on electronic transactions (Art. 32–37); NCSC Decision 2/2026.":
        "المصدر: منصة صلة بالصيغة المقترحة للكويت؛ القانون رقم 20/2014 في شأن المعاملات الإلكترونية (المواد 32–37)؛ قرار المركز الوطني للأمن السيبراني رقم 2/2026.",
    "Source: The Sila platform: evidence ledger, Merkle batches and their sealing, open verification, signatures and daily sanctions screening; Law 20/2014 on electronic transactions, Art. 3 and 14.":
        "المصدر: منصة صلة: سجل الأدلة، ودفعات ميركل وختمها، والتحقق المفتوح، والتوقيعات، والفحص اليومي مقابل قوائم العقوبات؛ القانون رقم 20/2014 في شأن المعاملات الإلكترونية، المادتان 3 و14.",
    "Source: The Sila platform: the modules in service, October 2026, in the form proposed for Kuwait.":
        "المصدر: منصة صلة: الوحدات العاملة، أكتوبر 2026، بالصيغة المقترحة للكويت.",
    "Source: The Sila platform: the shipment, its checks, and the desks of customs, the agencies and banks; Egypt: CargoX ACI help centre; WCO News 99 (2022).":
        "المصدر: منصة صلة: الشحنة وفحوصها، ومكاتب الجمارك والجهات الرقابية والبنوك؛ مصر: مركز مساعدة CargoX ACI؛ WCO News، العدد 99 (2022).",
    "Source: The Sila platform’s pre-arrival desk and agency plan, as it runs on its sample files (15 Oct 2026).":
        "المصدر: مكتب ما قبل الوصول وخطة الجهة الرقابية في منصة صلة، كما يعملان على ملفاتها التجريبية (15 أكتوبر 2026).",
    "Source: WTO TFA Database (Kuwait ratified 25 Apr 2018); GCC customs link (2 Jan 2026); KGAC Instruction 24/2026 (13 May 2026); KGAC at the WCO Council (Times Kuwait, 28 Jun 2026).":
        "المصدر: قاعدة بيانات اتفاقية تيسير التجارة لدى منظمة التجارة العالمية (صادقت عليها الكويت في 25 أبريل 2018)؛ الربط الجمركي الخليجي (2 يناير 2026)؛ التعليمات الجمركية رقم 24/2026 (13 مايو 2026)؛ الإدارة العامة للجمارك في مجلس منظمة الجمارك العالمية (Times Kuwait، 28 يونيو 2026).",
    "Source: World Bank, Doing Business 2020, Kuwait (2019 data); broker fees: Sila’s Kuwait market study; PAFN Resolution 6/2023 Art. 54; PAI: KUCAS guidelines; Sila’s prices: slide 28.":
        "المصدر: البنك الدولي، ممارسة أنشطة الأعمال 2020، الكويت (بيانات 2019)؛ أتعاب المخلّصين: دراسة صلة لسوق الكويت؛ قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 54؛ الهيئة العامة للصناعة: أدلة KUCAS؛ أسعار صلة: الشريحة 28.",
    "Source: World Bank, Doing Business 2020, Kuwait (2019 data; trading across borders); KGAC Instruction 24/2026 (13 May 2026); GCC Common Customs Law Art. 30, 39; New Kuwait 2035; WCO Data Model; Law 20/2014 on electronic transactions.":
        "المصدر: البنك الدولي، ممارسة أنشطة الأعمال 2020، الكويت (بيانات 2019؛ التجارة عبر الحدود)؛ التعليمات الجمركية رقم 24/2026 (13 مايو 2026)؛ قانون الجمارك الموحد لدول مجلس التعاون، المادتان 30 و39؛ كويت جديدة 2035؛ نموذج بيانات منظمة الجمارك العالمية؛ القانون رقم 20/2014 في شأن المعاملات الإلكترونية.",
    "State bodies and business":
        "الجهات الحكومية وقطاع الأعمال",
    "Summary":
        "الملخص",
    "Supplier abroad":
        "المورّد في الخارج",
    "Supplier and price chosen on data":
        "اختيار المورّد والسعر على أساس البيانات",
    "Supply chains":
        "سلاسل الإمداد",
    "System":
        "النظام",
    "Tariff code, duty rate, bans and PAFN or PAI requirements for each line":
        "البند الجمركي وفئة الرسم والمحظورات ومتطلبات الهيئة العامة للغذاء والتغذية أو الهيئة العامة للصناعة لكل صنف",
    "Ten modules on one set of shipment data":
        "عشر وحدات على مجموعة واحدة من بيانات الشحنة",
    "The GCC and Saudi links":
        "الربطان الخليجي والسعودي",
    "The GCC customs link goes live, carrying declaration data between GCC customs administrations":
        "يبدأ تشغيل الربط الجمركي الخليجي، ناقلًا معلومات البيانات الجمركية بين إدارات الجمارك في دول المجلس",
    "The agencies plan control":
        "الجهات الرقابية تخطط للرقابة",
    "The agencies see the goods only now":
        "لا ترى الجهات الرقابية البضاعة إلا الآن",
    "The bank sees the invoice, the transport document and the declaration of the paid shipment in one set.":
        "يرى البنك فاتورة الشحنة المدفوعة ومستند نقلها وبيانها في مجموعة واحدة.",
    "The bank works from the same set":
        "البنك يعمل على المجموعة نفسها",
    "The bank, the broker, customs and the agencies each ask for the same set of documents, separately.":
        "يطلب البنك والمخلّص والجمارك والجهات الرقابية مجموعة المستندات نفسها، كلٌّ على حدة.",
    "The banks":
        "البنوك",
    "The bill of lading and delivery order of each shipment, checked against the file":
        "سند الشحن وإذن التسليم لكل شحنة، مفحوصان مقابل الملف",
    "The broker chases the supplier, the forwarder and the shipping agent for documents, on WhatsApp and e-mail.":
        "يلاحق المخلّص المورّد ووكيل الشحن والوكيل الملاحي للحصول على المستندات، عبر واتساب والبريد الإلكتروني.",
    "The broker files in the customs system as today, and customs decides there.":
        "يقدّم المخلّص البيان في النظام الجمركي كما يفعل اليوم، والجمارك تقرّر هناك.",
    "The broker keys the data into the customs system from copies of the documents.":
        "يُدخل المخلّص البيانات في النظام الجمركي يدويًا من نسخ المستندات.",
    "The broker prepares it from checked documents, with no keying, and files it as the goods arrive.":
        "يُعدّه المخلّص من مستندات مفحوصة دون إدخال يدوي، ويقدّمه مع وصول البضاعة.",
    "The carrier":
        "الناقل",
    "The certificates in the shipment's set before arrival, checked against the goods, so each authority plans its inspection":
        "الشهادات ضمن مجموعة الشحنة قبل الوصول، مفحوصة مقابل البضاعة، فتخطط كل جهة لمعاينتها",
    "The customs broker":
        "المخلّص الجمركي",
    "The customs system, the authorities, KPA and the banks keep their systems; Sila hands them checked documents and data.":
        "يحتفظ النظام الجمركي والجهات الرقابية ومؤسسة الموانئ الكويتية والبنوك بأنظمتها؛ وتسلّمها صلة مستندات وبيانات مفحوصة.",
    "The declaration is filled from scans":
        "يُعبّأ البيان من نسخ ممسوحة",
    "The declaration is prepared from checked data; KGAC decides on release in the customs system.":
        "يُعدّ البيان من بيانات مفحوصة؛ وتقرّر الإدارة العامة للجمارك الإفراج في النظام الجمركي.",
    "The declaration is ready":
        "البيان جاهز",
    "The declaration is retyped into the customs system from scans and photos.":
        "يُعاد إدخال البيان في النظام الجمركي من النسخ الممسوحة والصور.",
    "The declaration prepared from checked data, and the filing package for the customs system":
        "البيان مُعدًّا من بيانات مفحوصة، وحزمة التقديم للنظام الجمركي",
    "The declaration prepared from checked data, with the documents from the parties that issued them; its data on the WCO Data Model for the risk engine, once customs agrees":
        "البيان مُعدًّا من بيانات مفحوصة، مع المستندات من الجهات التي أصدرتها؛ وبياناته وفق نموذج بيانات منظمة الجمارك العالمية لمحرك المخاطر، متى وافقت الجمارك",
    "The declaration's values come ready to copy, from documents their senders confirmed.":
        "تأتي قيم البيان جاهزة للنسخ، من مستندات أكّدها مرسِلوها.",
    "The declaration, the bank's examination and customs' control rest on the same data.":
        "يستند البيان وفحص البنك ورقابة الجمارك إلى البيانات نفسها.",
    "The documents of each shipment in Sila, from the parties to the deal and checked before arrival.":
        "مستندات كل شحنة في صلة، من أطراف الصفقة ومفحوصة قبل الوصول.",
    "The duty at stake on each shipment":
        "الرسوم المعرّضة للخطر في كل شحنة",
    "The economics.":
        "الاقتصاديات.",
    "The export declaration of the country of dispatch against the invoice":
        "بيان التصدير في بلد الشحن مقابل الفاتورة",
    "The importer":
        "المستورد",
    "The invoice is checked against the contract, the transport document and import prices of the same goods while they are at sea.":
        "تُفحص الفاتورة مقابل العقد ومستند النقل وأسعار استيراد السلع نفسها والبضاعة في البحر.",
    "The invoice price is compared with import prices of the same goods; the gap is shown with the duty at stake.":
        "يُقارَن سعر الفاتورة بأسعار استيراد السلع نفسها؛ ويظهر الفرق مع الرسوم المعرّضة للخطر.",
    "The invoice prices these goods well below what Kuwait pays for the same product.":
        "تسعّر الفاتورة هذه البضاعة بأقل بكثير مما تستورد به الكويت المنتج نفسه.",
    "The letter of credit; under a collection, presents the documents":
        "الاعتماد المستندي؛ وفي التحصيل، يقدّم المستندات",
    "The problem.":
        "المشكلة.",
    "The product and its economics":
        "المنتج واقتصادياته",
    "The record shows who signed what, and when; electronic signatures as Law 20/2014 on electronic transactions provides.":
        "يبيّن السجل من وقّع على ماذا ومتى؛ والتوقيعات الإلكترونية وفق ما ينص عليه القانون رقم 20/2014 في شأن المعاملات الإلكترونية.",
    "The same checked set for examination or presentation":
        "المجموعة المفحوصة نفسها للفحص أو التقديم",
    "The same documents give the same result; customs sees the result and the rule behind it.":
        "المستندات نفسها تعطي النتيجة نفسها؛ وترى الجمارك النتيجة والقاعدة التي تستند إليها.",
    "The same review for sea and air, on documents checked at their source":
        "المراجعة نفسها للبحر والجو، على مستندات مفحوصة لدى مصدرها",
    "The sender sees the difference at once and sends a corrected document before the goods arrive; whoever had the earlier version sees what changed.":
        "يرى المرسِل الفرق فورًا ويرسل مستندًا مصحّحًا قبل وصول البضاعة؛ ومن لديه النسخة السابقة يرى ما تغيّر.",
    "The sender, then every party":
        "المرسِل، ثم كل الأطراف",
    "The single window: traders submit once, through the customs system, to 18 integrated agencies; brokers attach the documents as scans; run by GCS under a 25-year contract from 2005":
        "النافذة الواحدة: يقدّم التجار مرة واحدة، عبر النظام الجمركي، إلى 18 جهة مترابطة؛ ويرفق المخلّصون المستندات نسخًا ممسوحة؛ وتشغّله GCS بعقد مدته 25 عامًا منذ 2005",
    "The state gains revenue, analytics and control over imports":
        "الدولة تكسب إيرادات وتحليلات ورقابة على الواردات",
    "The state’s path and Sila’s place in it":
        "مسار الدولة وموقع صلة فيه",
    "The supplier":
        "المورّد",
    "The supplier's invoice, the chamber's certificate of origin, the carrier's bill of lading, the bank's credit: each party has its own copy; nobody has the full set.":
        "فاتورة المورّد، وشهادة المنشأ من الغرفة، وسند الشحن من الناقل، والاعتماد من البنك: لكل طرف نسخته، ولا أحد يملك المجموعة كاملة.",
    "The supplier, carrier and bank send their documents to the shipment; each is checked as it arrives.":
        "يرسل المورّد والناقل والبنك مستنداتهم إلى الشحنة؛ ويُفحص كلٌّ منها فور وصوله.",
    "The traders' source documents behind that data, for every origin and mode":
        "مستندات التجار الأصلية وراء تلك البيانات، لكل منشأ ووسيلة نقل",
    "The transaction value stays the basis of customs value (GCC Common Customs Law, WTO Valuation Agreement); the flag only points the officer to the shipment.":
        "تبقى قيمة الصفقة أساس القيمة الجمركية (قانون الجمارك الموحد لدول مجلس التعاون، واتفاقية التقييم لدى منظمة التجارة العالمية)؛ والتنبيه يوجّه الموظف إلى الشحنة فحسب.",
    "Time to release, by the national single window's operator (WCO News 99)":
        "مدة الإفراج، وفق مشغّل النافذة الوطنية الواحدة (WCO News، العدد 99)",
    "Title handed over electronically; the delivery order against it":
        "نقل الملكية إلكترونيًا؛ وإذن التسليم مقابله",
    "Today":
        "اليوم",
    "Total, KD m":
        "الإجمالي، مليون د.ك",
    "Trade":
        "التجارة",
    "Trade analysis":
        "تحليل التجارة",
    "Trade cost savings, by TradeMark Africa's estimate":
        "وفر في تكاليف التجارة، وفق تقدير TradeMark Africa",
    "TradeNet, one window for every permit, since 1989":
        "TradeNet، نافذة واحدة لكل التصاريح، منذ 1989",
    "Trust":
        "الثقة",
    "Undervaluation seen before release":
        "التصريح بقيمة أقل يظهر قبل الإفراج",
    "Undervalued invoice":
        "فاتورة بقيمة أقل من الحقيقية",
    "Undervalued invoices and unbacked duty-free claims found before release, each with the duty at stake; inspections planned before arrival, and data for planning and trade policy.":
        "فواتير بقيم أقل من الحقيقية ومطالبات إعفاء بلا سند تُكتشف قبل الإفراج، كلٌّ منها مع الرسوم المعرّضة للخطر؛ ومعاينات مخطّطة قبل الوصول؛ وبيانات للتخطيط والسياسة التجارية.",
    "Unproven preference":
        "تفضيل غير مثبت",
    "Until the mandate, for everyone in Kuwait: importers, brokers, banks, customs and the agencies.":
        "حتى الإلزام، للجميع في الكويت: المستوردين والمخلّصين والبنوك والجمارك والجهات الرقابية.",
    "Up to KD 30m":
        "حتى 30 مليون د.ك",
    "Used by every party that needs it":
        "يستخدمه كل طرف يحتاج إليه",
    "Value and origin":
        "القيمة والمنشأ",
    "Value checked on copies, after arrival":
        "القيمة تُفحص على نسخ، بعد الوصول",
    "Value is checked on copies":
        "القيمة تُفحص على نسخ",
    "Value, origin, documents against each other":
        "القيمة والمنشأ والمستندات بعضها مقابل بعض",
    "Verified":
        "التحقق",
    "Verified documents for pre-clearance":
        "مستندات موثّقة للتخليص المسبق",
    "Verified parties":
        "أطراف موثّقة",
    "Verified records for every party":
        "سجلات موثّقة لكل طرف",
    "Verify any document":
        "التحقق من أي مستند",
    "WCO News; customs revenue +13%":
        "WCO News؛ الإيرادات الجمركية +13%",
    "Weeks at sea become working time":
        "أسابيع البحر تصبح وقت عمل",
    "Weight, packages and value in the invoice, packing list and transport document":
        "الوزن والطرود والقيمة في الفاتورة وقائمة التعبئة ومستند النقل",
    "Well below Kuwait’s import price":
        "أقل بكثير من سعر الاستيراد في الكويت",
    "What KGAC, the banks and the agencies get":
        "ما تحصل عليه الإدارة العامة للجمارك والبنوك والجهات الرقابية",
    "What Sila builds for it":
        "ما تبنيه صلة له",
    "What Sila charges and what it earns":
        "ما تتقاضاه صلة وما تجنيه",
    "What Sila charges:":
        "ما تتقاضاه صلة:",
    "What Sila gives pre-clearance":
        "ما تقدّمه صلة للتخليص المسبق",
    "What Sila hands it":
        "ما تسلّمه صلة",
    "What brokers get":
        "ما يحصل عليه المخلّصون",
    "What business pays":
        "ما يدفعه قطاع الأعمال",
    "What each stream is worth":
        "قيمة كل مصدر",
    "What importers get":
        "ما يحصل عليه المستوردون",
    "What is happening":
        "ما يحدث",
    "What is missing is asked for early":
        "يُطلب الناقص مبكرًا",
    "What it does":
        "ما يقوم به",
    "What it produces":
        "ما تنتجه",
    "What pre-clearance still needs":
        "ما يحتاج إليه التخليص المسبق بعد",
    "What the link doesn't carry: the traders' source documents, for every origin and mode":
        "ما لا ينقله الربط: مستندات التجار الأصلية، لكل منشأ ووسيلة نقل",
    "What the price covers":
        "ما يغطيه السعر",
    "What the state misses":
        "ما تفقده الدولة",
    "When":
        "متى",
    "Who uses it":
        "من يستخدمها",
    "Who works with the documents":
        "من يعمل على المستندات",
    "With Sila":
        "مع صلة",
    "With Sila, the weeks at sea become working time":
        "مع صلة، تصبح أسابيع الإبحار وقتَ عمل",
    "a filing":
        "للتقديم الواحد",
    "a sea declaration, the bottom of today's broker fees (KD 30–100; KD 15 by air and land); the data is already checked, nothing is keyed in":
        "للبيان البحري، وهو الحد الأدنى لأتعاب المخلّصين اليوم (30–100 د.ك؛ و15 د.ك جوًا وبرًا)؛ والبيانات مفحوصة سلفًا، فلا إدخال يدوي",
    "a year of maintenance and support, from 2030":
        "سنويًا للصيانة والدعم، من 2030",
    "a year, at CargoX’s take in Egypt":
        "سنويًا، بحصة CargoX في مصر",
    "a year, from 2030":
        "سنويًا، من 2030",
    "a year: what brokers earn today, estimated (215k sea declarations at KD 30–100, 442k others at KD 15–50)":
        "سنويًا: ما يجنيه المخلّصون اليوم، تقديرًا (215 ألف بيان بحري بـ30–100 د.ك، و442 ألفًا غيرها بـ15–50 د.ك)",
    "authorities that approve imports":
        "جهة حكومية تُجيز الواردات",
    "banks: 9 Kuwaiti and 11 foreign branches":
        "بنكًا: 9 بنوك كويتية و11 فرعًا لبنوك أجنبية",
    "by sea · by air and land":
        "بحرًا · جوًا وبرًا",
    "codes, values, origin and quantities checked against the source documents before filing: fewer amendments, refunds and disputes":
        "البنود والقيم والمنشأ والكميات تُفحص مقابل المستندات الأصلية قبل التقديم: تعديلات واستردادات ونزاعات أقل",
    "customs broker offices":
        "مكتب تخليص جمركي",
    "duty on the shipments in Sila known while they are at sea; loads at ports, crossings and labs visible ahead":
        "الرسوم على الشحنات في صلة معروفة وهي في البحر؛ والضغط على الموانئ والمنافذ والمختبرات ظاهر مسبقًا",
    "e-mails or WhatsApps the invoice and packing list; a chamber of commerce legalises the invoice and certificate of origin":
        "يرسل الفاتورة وقائمة التعبئة بالبريد الإلكتروني أو واتساب؛ وتصدّق غرفة تجارة على الفاتورة وشهادة المنشأ",
    "import files a year, each a shipment Sila can check":
        "ملف استيراد سنويًا، كلٌّ منها شحنة يمكن لصلة فحصها",
    "imports in 2024; about KD 13.0bn in 2025":
        "الواردات في 2024؛ ونحو 13.0 مليار د.ك في 2025",
    "issues the bill of lading to the shipper; under a credit the originals travel through the banks":
        "يصدر سند الشحن للشاحن؛ وفي الاعتماد تمر الأصول عبر البنوك",
    "its contract prices, countries, routes and parties; AI finds outliers and answers the agencies' questions":
        "أسعار عقودها وبلدانها ومساراتها وأطرافها؛ ويكتشف الذكاء الاصطناعي القيم الشاذة ويجيب عن أسئلة الجهات",
    "more duty a year at the 13% rise Egypt reported, on about KD 240m; each 1% is KD 2.4m":
        "رسوم إضافية سنويًا بزيادة الـ13% التي أفادت بها مصر، على نحو 240 مليون د.ك؛ وكل 1% يساوي 2.4 مليون د.ك",
    "more duty a year, at the 13% rise Egypt reported; each 1% is KD 2.4m":
        "رسوم إضافية سنويًا، بزيادة الـ13% التي أفادت بها مصر؛ وكل 1% يساوي 2.4 مليون د.ك",
    "nothing until the mandate; then a filing fee on each import, paid by the foreign exporter, and KD 30 by sea or KD 15 by air and land for a declaration Sila files.":
        "لا شيء حتى الإلزام؛ ثم رسم تقديم على كل شحنة واردة يدفعه المصدّر الأجنبي، و30 د.ك بحرًا أو 15 د.ك جوًا وبرًا لكل بيان تقدّمه صلة.",
    "of document work per import today, by the World Bank's last measure; in Sila the documents and approvals are complete before arrival":
        "من الأعمال المستندية لكل شحنة واردة اليوم، وفق آخر قياس للبنك الدولي؛ وفي صلة تكتمل المستندات والموافقات قبل الوصول",
    "receives scans and retypes them into the customs system":
        "يتسلّم نسخًا ممسوحة ويعيد إدخالها في النظام الجمركي",
    "requirements for the goods, the approvals to get and the rate of duty, and the supplier checked against registers and sanctions lists; AI answers questions":
        "متطلبات البضاعة والموافقات اللازمة وفئة الرسم، والتحقق من المورّد في السجلات وقوائم العقوبات؛ ويجيب الذكاء الاصطناعي عن الأسئلة",
    "sends copies on to its bank for a credit or a collection":
        "يرسل نسخًا إلى بنكه للاعتماد أو التحصيل",
    "shipping agents approved by KPA":
        "وكيلًا ملاحيًا معتمدًا لدى مؤسسة الموانئ الكويتية",
    "the PAFN and PAI certificates are in the file before departure; today a missing one is found at the port, and food can be seized for it":
        "شهادات الهيئة العامة للغذاء والتغذية والهيئة العامة للصناعة في الملف قبل المغادرة؛ واليوم تُكتشف الناقصة في الميناء، وقد تُحجز الأغذية بسببها",
    "the bank works from the same checked documents under a credit or a collection; nothing is sent again":
        "يعمل البنك على المستندات المفحوصة نفسها في الاعتماد أو التحصيل؛ ولا يُعاد إرسال شيء",
    "the documents go to one window for every agency, and the release decision stays with customs.":
        "تُقدَّم المستندات إلى نافذة واحدة لكل الجهات، ويبقى قرار الإفراج للجمارك.",
    "up to KD 5.5m":
        "حتى 5.5 مليون د.ك",
    "value and origin checked while the goods are at sea, not on copies after they land":
        "القيمة والمنشأ يُفحصان والبضاعة في البحر، لا على نسخ بعد وصولها",
    "≈ 425k":
        "≈ 425 ألف",
    "≈ 490k":
        "≈ 490 ألف",
}


def money(num, unit):
    """KD amounts as Kuwait writes them in Arabic: 11.7 مليار د.ك, 9 ملايين د.ك, 10–20 د.ك"""
    few = re.fullmatch(r"\d+", num) and 3 <= int(num) <= 10
    word = {"m": "ملايين" if few else "مليون", "bn": "مليارات" if few else "مليار", "": ""}[unit]
    return f"{num} {word} د.ك".replace("  ", " ")


RULES = [
    (re.compile(r"(≈ )?KD ([\d.]+(?:–[\d.]+)?)(m|bn|)"), lambda m: (m[1] or "") + money(m[2], m[3])),
]


def text(core):
    """the Arabic of one text node, or None"""
    if core in TEXT:
        return TEXT[core]
    for rx, fn in RULES:
        m = rx.fullmatch(core)
        if m:
            return fn(m)
    return None


def bidi(s):
    """set for right to left: arrows point the way the line reads, and a text that opens with a figure gets the Arabic
    letter mark first, so its figures order as Arabic orders them; an amount never breaks from its unit"""
    s = s.replace("→", "←")
    if re.match(r"[^A-Za-z\u0600-\u06ff]*\d", s):
        s = "\u061c" + s
    unit = r"(?:مليون|ملايين|مليار|مليارات|ألف|ألفًا|د\.ك|دولار|دولارًا|طن|ساعة|ساعات)"
    s = re.sub(r"(?<=\d) (?=" + unit + ")", "\u00a0", s)
    return re.sub(r"(?:(?<=مليون)|(?<=ملايين)|(?<=مليار)) (?=د\.ك|دولار)", "\u00a0", s)
