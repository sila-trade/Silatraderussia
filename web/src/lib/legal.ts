import type { Bi } from "./i18n";

// Sila's privacy policy and general terms and conditions, in the structure trade-document platforms use (numbered
// sections and clauses, defined terms, retention per kind of data), written from what Sila does. Read by /privacy/ and
// /terms/. In the text, [label](href) is a link and {email} is Sila's contact address.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A paragraph (`p`), a list (`ul`), a sub-heading (`h`) or defined terms (`dl`). */
export type LegalBlock = { p: Bi } | { ul: Bi[] } | { h: Bi } | { dl: [Bi, Bi][] };
export type LegalSection = { title: Bi; blocks: LegalBlock[] };
/** `clauses`: each paragraph is numbered (1.1, 1.2); otherwise only the sub-headings are. */
export type LegalDoc = { title: Bi; effective: Bi; clauses: boolean; sections: LegalSection[] };

export const EFFECTIVE = b("Effective date: 5 October 2026", "تاريخ السريان: 5 أكتوبر 2026", "Дата вступления в силу: 5 октября 2026 г.");

export const PRIVACY: LegalDoc = {
  title: b("Privacy policy", "سياسة الخصوصية", "Политика конфиденциальности"),
  effective: EFFECTIVE,
  clauses: false,
  sections: [
    {
      title: b("General", "أحكام عامة", "Общие положения"),
      blocks: [
        { p: b("Sila (\"Sila\", \"we\", \"us\" or \"our\") operates the Services defined in the [General terms and conditions](/terms/): the Sila website, the Sila platform, request links, the public verification page and Sila's interfaces for other systems. This Privacy policy explains how we collect, use, disclose and protect personal data when you use the Services, and the choices you have.",
          "تدير صلة (\"صلة\" أو \"نحن\") الخدمات المعرّفة في [الشروط والأحكام العامة](/terms/): موقع صلة، ومنصة صلة، وروابط الطلب، وصفحة التحقق العامة، وواجهات صلة للأنظمة الأخرى. وتوضح سياسة الخصوصية هذه كيف نجمع البيانات الشخصية ونستخدمها ونفصح عنها ونحميها عند استخدامكم للخدمات، والخيارات المتاحة لكم.", "Sila («Sila», «мы», «нас» или «наш») управляет Сервисами, определенными в [Общих условиях](/terms/): сайтом Sila, платформой Sila, ссылками-запросами, публичной страницей проверки и интерфейсами Sila для других систем. Настоящая Политика конфиденциальности объясняет, как мы собираем, используем, раскрываем и защищаем персональные данные, когда вы пользуетесь Сервисами, и какой у вас есть выбор.") },
        { p: b("By using the Services you agree to the collection and use of information in accordance with this Policy. Terms not defined in this Policy have the meaning given to them in the General terms and conditions.",
          "باستخدامكم للخدمات فإنكم توافقون على جمع المعلومات واستخدامها وفقاً لهذه السياسة. وللمصطلحات غير المعرّفة في هذه السياسة المعنى الوارد لها في الشروط والأحكام العامة.", "Пользуясь Сервисами, вы соглашаетесь на сбор и использование информации в соответствии с настоящей Политикой. Термины, не определенные в настоящей Политике, имеют значение, данное им в Общих условиях.") },
      ],
    },
    {
      title: b("Definitions", "التعريفات", "Определения"),
      blocks: [
        { dl: [
          [b("Personal data", "البيانات الشخصية", "Персональные данные"), b("Information about an identified or identifiable natural person.", "أي معلومات تتعلق بشخص طبيعي محدد أو يمكن تحديده.", "Информация об определенном или определяемом физическом лице.")],
          [b("Data controller", "المتحكم في البيانات", "Оператор (контролер) данных"), b("The person or body that decides the purposes and means of processing personal data.", "الشخص أو الجهة التي تحدد أغراض معالجة البيانات الشخصية ووسائلها.", "Лицо или орган, определяющие цели и средства обработки персональных данных.")],
          [b("Data processor, service provider", "معالج البيانات، مزوّد الخدمة", "Обработчик данных, поставщик услуг"), b("A person or body that processes personal data on behalf of a data controller.", "الشخص أو الجهة التي تعالج البيانات الشخصية نيابة عن المتحكم فيها.", "Лицо или орган, обрабатывающие персональные данные по поручению оператора.")],
          [b("Uploaded content", "المحتوى المرفوع", "Загруженный контент"), b("Documents, data entered into forms, messages and any other content submitted to the Services.", "المستندات والبيانات المدخلة في النماذج والرسائل وأي محتوى آخر يُقدَّم إلى الخدمات.", "Документы, данные, введенные в формы, сообщения и любой иной контент, представленный в Сервисы.")],
          [b("Usage data", "بيانات الاستخدام", "Данные об использовании"), b("Information on how the Services are accessed and used, collected automatically.", "معلومات عن كيفية الوصول إلى الخدمات واستخدامها، تُجمع تلقائياً.", "Автоматически собираемая информация о том, как осуществляется доступ к Сервисам и как они используются.")],
          [b("Security and audit data", "بيانات الأمان والتدقيق", "Данные безопасности и аудита"), b("Information recorded to secure the Services and to keep the record of each shipment file, such as sign-ins, IP addresses, signatures and the actions taken.", "المعلومات المسجلة لحماية الخدمات وحفظ سجل كل ملف شحن، مثل عمليات الدخول وعناوين IP والتوقيعات والإجراءات المتخذة.", "Информация, записываемая для защиты Сервисов и ведения учета по каждому досье поставки, например входы, IP-адреса, подписи и совершенные действия.")],
          [b("Ledger", "السجل الموثّق", "Реестр"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public blockchain.", "سجل صلة للإجراءات الذي يكشف أي عبث به، وتُثبَّت بصماته على سلسلة كتل عامة.", "Защищенная от незаметного изменения запись действий Sila, отпечатки которой закрепляются в публичном блокчейне.")],
          [b("User, you", "المستخدم، أنتم", "Пользователь, вы"), b("The natural person using the Services, or whose personal data is processed through them.", "الشخص الطبيعي الذي يستخدم الخدمات أو تُعالج بياناته الشخصية من خلالها.", "Физическое лицо, пользующееся Сервисами или чьи персональные данные обрабатываются через них.")],
        ] },
      ],
    },
    {
      title: b("Information we collect", "المعلومات التي نجمعها", "Какую информацию мы собираем"),
      blocks: [
        { h: b("Data controller and data processor", "المتحكم في البيانات ومعالجها", "Оператор и обработчик данных") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, the organisation that submits it, and the importer that releases it to other parties on a shipment file, decide what is processed and for whom; Sila processes that content on their behalf to provide the Services. For questions about a specific case, contact us at {email}.",
          "تعمل صلة متحكماً في البيانات بالنسبة لبيانات الحساب والدخول والأمان والتدقيق. أما المحتوى المرفوع، فالجهة التي تقدّمه، والمستورد الذي يفرج عنه لأطراف ملف الشحن الآخرين، هم من يحددون ما يُعالج ولمن، وتعالجه صلة نيابة عنهم لتقديم الخدمات. وللاستفسار عن حالة محددة راسلونا على {email}.", "В отношении данных учетной записи, входа, безопасности и аудита Sila выступает оператором данных. В отношении загруженного контента решения о том, что обрабатывается и для кого, принимают организация, которая его представляет, и импортер, который открывает его другим сторонам досье поставки; Sila обрабатывает этот контент по их поручению для предоставления Сервисов. С вопросами по конкретному случаю пишите нам по адресу {email}.") },
        { h: b("Personal data", "البيانات الشخصية", "Персональные данные") },
        { p: b("While you use the Services we, or the administrator of your organisation's workspace, may ask for personal data that identifies or contacts you, including:", "قد نطلب منكم، أو يطلب منكم مسؤول مساحة عمل جهتكم، أثناء استخدام الخدمات بيانات شخصية تعرّف بكم أو تتيح التواصل معكم، منها:", "Пока вы пользуетесь Сервисами, мы или администратор рабочего пространства вашей организации можем запрашивать персональные данные, позволяющие установить вашу личность или связаться с вами, в том числе:") },
        { ul: [
          b("name, position and role in your organisation;", "الاسم والمنصب والدور في جهتكم؛", "имя, должность и роль в вашей организации;"),
          b("business e-mail address and phone number;", "البريد الإلكتروني للعمل ورقم الهاتف؛", "рабочий адрес электронной почты и номер телефона;"),
          b("for verifying an organisation: its commercial registration, licences and authorised signatories;", "للتحقق من الجهة: سجلها التجاري وتراخيصها والمفوضون بالتوقيع عنها؛", "для проверки организации: ее государственная регистрация, лицензии и уполномоченные подписанты;"),
          b("IP address and browser details, for security.", "عنوان IP وبيانات المتصفح، لأغراض الأمان.", "IP-адрес и сведения о браузере — для безопасности."),
        ] },
        { p: b("Your e-mail address is used to notify you of events on the shipment files you are part of, such as a document waiting for you or a request link. Your name and role are shown to the other people working on those files and are recorded in each file's audit trail; this cannot be withdrawn while the record exists, because the record depends on it. We send marketing e-mail only if you opt in, and you may opt out at any time.",
          "يُستخدم بريدكم الإلكتروني لإشعاركم بالأحداث في ملفات الشحن التي أنتم طرف فيها، مثل مستند ينتظركم أو رابط طلب. ويظهر اسمكم ودوركم لبقية العاملين على تلك الملفات ويُسجَّلان في سجل تدقيق كل ملف، ولا يمكن سحبهما ما دام السجل قائماً لأنه يعتمد عليهما. ولا نرسل رسائل تسويقية إلا إذا اشتركتم فيها، ويمكنكم إلغاء الاشتراك في أي وقت.", "Ваш адрес электронной почты используется для уведомлений о событиях в досье поставок, в которых вы участвуете, например о документе, который вас ждет, или о ссылке-запросе. Ваши имя и роль видны другим участникам работы над этими досье и записываются в журнал аудита каждого досье; это нельзя отозвать, пока существует запись, поскольку она от этого зависит. Рекламные письма мы отправляем только с вашего согласия, и вы можете отказаться от них в любое время.") },
        { h: b("Uploaded content", "المحتوى المرفوع", "Загруженный контент") },
        { p: b("Commercial and transport documents (such as invoices, packing lists, certificates, bills of lading, permits and letters of credit), data entered into forms, goods lines and messages. Uploaded content may contain personal data of other people, such as signatories and contact persons. It is processed in accordance with the General terms and conditions.",
          "المستندات التجارية ومستندات النقل (مثل الفواتير وقوائم التعبئة والشهادات وسندات الشحن والتصاريح والاعتمادات المستندية)، والبيانات المدخلة في النماذج، وبنود البضائع، والرسائل. وقد يتضمن المحتوى المرفوع بيانات شخصية لأشخاص آخرين، كالمفوضين بالتوقيع وجهات الاتصال. ويُعالج وفقاً للشروط والأحكام العامة.", "Коммерческие и транспортные документы (например, инвойсы, упаковочные листы, сертификаты, коносаменты, разрешения и аккредитивы), данные, введенные в формы, товарные позиции и сообщения. Загруженный контент может содержать персональные данные других лиц, например подписантов и контактных лиц. Он обрабатывается в соответствии с Общими условиями.") },
        { h: b("Usage data", "بيانات الاستخدام", "Данные об использовании") },
        { p: b("Pages visited, the time and date of a visit, browser type and version, and diagnostic data from server logs. Usage data is used in aggregated or pseudonymised form to operate and improve the Services. Sila uses no third-party analytics or advertising trackers.",
          "الصفحات التي تزورها ووقت الزيارة وتاريخها ونوع المتصفح وإصداره وبيانات التشخيص من سجلات الخوادم. وتُستخدم بيانات الاستخدام بصورة مجمّعة أو مستعارة لتشغيل الخدمات وتحسينها. ولا تستخدم صلة أدوات تحليل أو تتبع إعلاني من أطراف أخرى.", "Посещенные страницы, время и дата посещения, тип и версия браузера, диагностические данные из журналов сервера. Данные об использовании применяются в агрегированном или псевдонимизированном виде для работы и улучшения Сервисов. Sila не использует сторонние средства аналитики и рекламного отслеживания.") },
        { h: b("Security and audit data", "بيانات الأمان والتدقيق", "Данные безопасности и аудита") },
        { p: b("Username, IP address, time, the action taken, the document concerned and its fingerprint, and the evidence of each signature (the method used, such as a passkey or a one-time code). This data is kept in the ledger.",
          "اسم المستخدم وعنوان IP والوقت والإجراء المتخذ والمستند المعني وبصمته، ودليل كل توقيع (الطريقة المستخدمة، كمفتاح المرور أو الرمز لمرة واحدة). وتُحفظ هذه البيانات في السجل الموثّق.", "Имя пользователя, IP-адрес, время, совершенное действие, соответствующий документ и его отпечаток, а также доказательства каждой подписи (использованный способ, например ключ доступа или одноразовый код). Эти данные хранятся в реестре.") },
      ],
    },
    {
      title: b("How we use data", "كيف نستخدم البيانات", "Как мы используем данные"),
      blocks: [
        { p: b("Sila uses the data it collects to:", "تستخدم صلة البيانات التي تجمعها من أجل:", "Sila использует собираемые данные, чтобы:") },
        { ul: [
          b("provide and maintain the Services, including shipment files, checks, notifications and request links;", "تقديم الخدمات والمحافظة عليها، بما في ذلك ملفات الشحن والفحوص والإشعارات وروابط الطلب؛", "предоставлять и поддерживать Сервисы, включая досье поставок, проверки, уведомления и ссылки-запросы;"),
          b("read uploaded documents into fields for the sender to confirm (section 6);", "قراءة المستندات المرفوعة إلى حقول يؤكدها المرسل (البند 6)؛", "считывать загруженные документы в поля для подтверждения отправителем (раздел 6);"),
          b("verify organisations, and screen the parties on a file against public sanctions lists and registries;", "التحقق من الجهات، وفحص أطراف الملف مقابل قوائم العقوبات والسجلات العامة؛", "проверять организации и сверять стороны досье с публичными санкционными списками и реестрами;"),
          b("keep a complete, tamper-evident record of each shipment file;", "حفظ سجل كامل يكشف أي عبث لكل ملف شحن؛", "вести полную, защищенную от незаметного изменения запись каждого досье поставки;"),
          b("provide support;", "تقديم الدعم؛", "оказывать поддержку;"),
          b("detect, prevent and address security and technical issues;", "اكتشاف المشكلات الأمنية والتقنية ومنعها ومعالجتها؛", "выявлять, предотвращать и устранять проблемы безопасности и технические неполадки;"),
          b("comply with legal obligations;", "الوفاء بالالتزامات القانونية؛", "исполнять обязанности, установленные законом;"),
          b("produce anonymised, aggregated statistics.", "إعداد إحصاءات مجمّعة ومجهّلة الهوية.", "формировать обезличенную агрегированную статистику."),
        ] },
        { p: b("Sila does not rent, sell, trade or lease personal data or uploaded content.", "لا تؤجر صلة البيانات الشخصية أو المحتوى المرفوع ولا تبيعه ولا تتاجر به.", "Sila не сдает в аренду, не продает, не обменивает и не передает во временное пользование персональные данные или загруженный контент.") },
      ],
    },
    {
      title: b("Legal basis for processing", "الأساس القانوني للمعالجة", "Правовые основания обработки"),
      blocks: [
        { p: b("Sila processes personal data because:", "تعالج صلة البيانات الشخصية للأسباب التالية:", "Sila обрабатывает персональные данные, потому что:") },
        { ul: [
          b("it is necessary to perform our agreement with you or your organisation;", "لأنها لازمة لتنفيذ اتفاقنا معكم أو مع جهتكم؛", "это необходимо для исполнения нашего договора с вами или вашей организацией;"),
          b("it is necessary to comply with the law, such as the duty to keep trade and customs records;", "لأنها لازمة للامتثال للقانون، كواجب حفظ السجلات التجارية والجمركية؛", "это необходимо для соблюдения закона, например обязанности хранить торговую и таможенную документацию;"),
          b("it is in our legitimate interest to secure the Services and keep an accurate record, and that interest is not overridden by your rights;", "لأن لنا مصلحة مشروعة في حماية الخدمات وحفظ سجل دقيق، ولا تتقدم عليها حقوقكم؛", "это отвечает нашему законному интересу в защите Сервисов и ведении точного учета, и этот интерес не перевешивается вашими правами;"),
          b("you have given your consent, which you may withdraw at any time.", "لأنكم أعطيتم موافقتكم، ويمكنكم سحبها في أي وقت.", "вы дали согласие, которое можете отозвать в любое время."),
        ] },
      ],
    },
    {
      title: b("Automated reading of documents", "القراءة الآلية للمستندات", "Автоматическое считывание документов"),
      blocks: [
        { p: b("Sila may use an automated reading service to read an uploaded document into fields. The result is shown to the sender, who confirms or corrects any field read with low confidence before it is used. Content sent to the reading service is used only for that reading, not to train models.",
          "قد تستخدم صلة خدمة قراءة آلية لقراءة المستند المرفوع إلى حقول. وتُعرض النتيجة على المرسل، فيؤكد أو يصحح أي حقل قُرئ بثقة منخفضة قبل استخدامه. ولا يُستخدم المحتوى المرسل إلى خدمة القراءة إلا لتلك القراءة، ولا يُستخدم لتدريب النماذج.", "Sila может использовать сервис автоматического считывания, чтобы перенести загруженный документ в поля. Результат показывается отправителю, который подтверждает или исправляет каждое поле, считанное с низкой уверенностью, прежде чем оно будет использовано. Контент, отправленный в сервис считывания, используется только для этого считывания, а не для обучения моделей.") },
        { p: b("Every check, flag and suggestion in Sila is a fixed rule applied to codes and confirmed fields. Sila makes no decision about a person with legal or similarly significant effect by automated means: decisions on a shipment are made by the customs authority, government agencies, banks and carriers in their own systems.",
          "كل فحص وتنبيه واقتراح في صلة قاعدة ثابتة تُطبَّق على الرموز والحقول المؤكدة. ولا تتخذ صلة بوسائل آلية أي قرار بشأن شخص يترتب عليه أثر قانوني أو أثر مماثل في أهميته، فالقرارات المتعلقة بالشحنة تتخذها الجمارك والجهات الحكومية والبنوك والناقلون في أنظمتهم.", "Каждая проверка, отметка и подсказка в Sila — это фиксированное правило, применяемое к кодам и подтвержденным полям. Sila не принимает автоматизированными средствами решений о лице, порождающих юридические или иные столь же значимые последствия: решения по поставке принимают таможенный орган, государственные ведомства, банки и перевозчики в своих собственных системах.") },
      ],
    },
    {
      title: b("Google API Services", "خدمات Google API", "Сервисы Google API"),
      blocks: [
        { p: b("Sila sends its e-mail, such as notifications and request links, from its own Google account through the Gmail API, with permission to send e-mail only. Sila does not request access to its users' Google accounts, and does not read, store or use the contents of any Gmail mailbox.",
          "ترسل صلة بريدها، كالإشعارات وروابط الطلب، من حساب Google الخاص بها عبر واجهة Gmail البرمجية، بإذن إرسال البريد فقط. ولا تطلب صلة الوصول إلى حسابات Google الخاصة بمستخدميها، ولا تقرأ محتوى أي صندوق بريد في Gmail ولا تخزنه ولا تستخدمه.", "Sila отправляет свои письма, например уведомления и ссылки-запросы, со своей учетной записи Google через Gmail API с разрешением только на отправку писем. Sila не запрашивает доступа к учетным записям Google своих пользователей и не читает, не хранит и не использует содержимое какого-либо почтового ящика Gmail.") },
        { p: b("Sila's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.",
          "يلتزم استخدام صلة للمعلومات الواردة من واجهات Google البرمجية ونقلها [بسياسة بيانات المستخدمين لخدمات Google API](https://developers.google.com/terms/api-services-user-data-policy)، بما في ذلك متطلبات الاستخدام المحدود.", "Использование и передача Sila информации, полученной от Google API, соответствуют [Политике в отношении пользовательских данных сервисов Google API](https://developers.google.com/terms/api-services-user-data-policy), включая требования об ограниченном использовании.") },
      ],
    },
    {
      title: b("Data retention", "الاحتفاظ بالبيانات", "Хранение данных"),
      blocks: [
        { h: b("Personal data", "البيانات الشخصية", "Персональные данные") },
        { p: b("Personal data is kept while your account is open, and deleted within 30 days after the account is closed or after a valid request for deletion, except where it forms part of a record that must be kept (below). Copies in backups are deleted as those backups expire in their normal cycle.",
          "تُحفظ البيانات الشخصية ما دام حسابكم مفتوحاً، وتُحذف خلال 30 يوماً من إغلاق الحساب أو من تقديم طلب حذف صحيح، إلا إذا كانت جزءاً من سجل يجب حفظه (كما يلي). وتُحذف النسخ الموجودة في النسخ الاحتياطية عند انتهاء صلاحيتها في دورتها المعتادة.", "Персональные данные хранятся, пока открыта ваша учетная запись, и удаляются в течение 30 дней после закрытия учетной записи или после обоснованного запроса на удаление, за исключением случаев, когда они входят в запись, которую необходимо хранить (см. ниже). Копии в резервных копиях удаляются по мере истечения срока этих копий в обычном цикле.") },
        { h: b("Uploaded content", "المحتوى المرفوع", "Загруженный контент") },
        { p: b("Uploaded content follows the life of the shipment file it belongs to, not the life of the account that uploaded it. It is kept while the file is in use and afterwards for the period that trade and customs records must be kept under applicable law, then deleted.",
          "يتبع المحتوى المرفوع عمر ملف الشحن الذي ينتمي إليه، لا عمر الحساب الذي رفعه. ويُحفظ ما دام الملف قيد الاستخدام، ثم طوال المدة التي يوجب القانون المعمول به حفظ السجلات التجارية والجمركية خلالها، ثم يُحذف.", "Загруженный контент следует сроку жизни досье поставки, к которому он относится, а не сроку жизни загрузившей его учетной записи. Он хранится, пока досье используется, а затем в течение срока, установленного применимым законом для хранения торговой и таможенной документации, после чего удаляется.") },
        { h: b("Usage data", "بيانات الاستخدام", "Данные об использовании") },
        { p: b("Usage data is kept for one year after it is collected.", "تُحفظ بيانات الاستخدام لمدة سنة واحدة من تاريخ جمعها.", "Данные об использовании хранятся один год с момента их сбора.") },
        { h: b("Security and audit data", "بيانات الأمان والتدقيق", "Данные безопасности и аудита") },
        { p: b("Security and audit data follows the record it belongs to: the account, or the shipment file. The fingerprints anchored to a public blockchain are permanent and cannot be removed; they contain no personal data and no uploaded content.",
          "تتبع بيانات الأمان والتدقيق السجل الذي تنتمي إليه: الحساب أو ملف الشحن. أما البصمات المثبّتة على سلسلة الكتل العامة فدائمة ولا يمكن إزالتها، ولا تتضمن أي بيانات شخصية أو محتوى مرفوع.", "Данные безопасности и аудита следуют записи, к которой они относятся: учетной записи или досье поставки. Отпечатки, закрепленные в публичном блокчейне, постоянны и не могут быть удалены; они не содержат персональных данных и загруженного контента.") },
        { h: b("Aggregated data", "البيانات المجمّعة", "Агрегированные данные") },
        { p: b("Anonymised, aggregated data that cannot identify an organisation or a person may be kept indefinitely.", "يجوز الاحتفاظ دون حد زمني بالبيانات المجمّعة المجهّلة التي لا يمكن أن تحدد جهة أو شخصاً.", "Обезличенные агрегированные данные, по которым нельзя установить организацию или лицо, могут храниться бессрочно.") },
      ],
    },
    {
      title: b("Transfer of data", "نقل البيانات", "Передача данных"),
      blocks: [
        { p: b("Sila takes all steps reasonably necessary to ensure that data is treated securely and in accordance with this Policy. Data, including personal data, may be processed and stored on servers outside your country, including in the European Union, by Sila's service providers, under safeguards that protect it. Where the law requires an organisation's data to be held in a particular country, Sila agrees that with the organisation in writing.",
          "تتخذ صلة جميع الخطوات اللازمة بشكل معقول لضمان التعامل مع البيانات بأمان ووفقاً لهذه السياسة. وقد تُعالج البيانات، بما فيها البيانات الشخصية، وتُخزن على خوادم خارج بلدكم، بما في ذلك في الاتحاد الأوروبي، لدى مزودي خدمات صلة وبضمانات تحميها. وحيث يوجب القانون حفظ بيانات جهة ما في بلد معين، تتفق صلة على ذلك مع الجهة كتابةً.", "Sila принимает все разумно необходимые меры для безопасной обработки данных в соответствии с настоящей Политикой. Данные, в том числе персональные, могут обрабатываться и храниться поставщиками услуг Sila на серверах за пределами вашей страны, в том числе в Европейском союзе, с мерами защиты. Если закон требует хранить данные организации в определенной стране, Sila письменно согласует это с организацией.") },
      ],
    },
    {
      title: b("Disclosure of data", "الإفصاح عن البيانات", "Раскрытие данных"),
      blocks: [
        { h: b("Within the Services", "داخل الخدمات", "Внутри Сервисов") },
        { p: b("Each organisation sees only the shipment files it is part of, and on each file only the documents the importer releases to it. The customs authority and approving agencies see a file only when it is shared with them. A bank sees only what the importer shares with it through its exchange space, until that space closes. The public verification page confirms whether a document presented to it matches Sila's record; it does not reveal any document that is not presented to it.",
          "لا ترى كل جهة إلا ملفات الشحن التي هي طرف فيها، ولا ترى في كل ملف إلا المستندات التي يفرج عنها المستورد لها. ولا ترى الجمارك والجهات المعتمِدة الملف إلا إذا شورك معها. ولا يرى البنك إلا ما يشاركه المستورد معه عبر مساحة التبادل حتى تُغلق. وتؤكد صفحة التحقق العامة ما إذا كان المستند المقدَّم إليها مطابقاً لسجل صلة، ولا تكشف أي مستند لم يُقدَّم إليها.", "Каждая организация видит только досье поставок, в которых участвует, и в каждом досье — только документы, которые импортер ей открыл. Таможенный орган и разрешительные ведомства видят досье, только когда оно им предоставлено. Банк видит только то, чем импортер делится с ним через пространство обмена, пока это пространство не закрыто. Публичная страница проверки подтверждает, совпадает ли предъявленный ей документ с записью Sila; она не раскрывает документы, которые ей не предъявлены.") },
        { h: b("Business transaction", "الصفقات التجارية", "Корпоративные сделки") },
        { p: b("If Sila is involved in a merger, acquisition or sale of assets, data may be transferred. We will give notice before data is transferred and becomes subject to a different privacy policy.",
          "إذا كانت صلة طرفاً في اندماج أو استحواذ أو بيع أصول، فقد تُنقل البيانات. وسنُشعركم قبل نقلها وقبل أن تخضع لسياسة خصوصية مختلفة.", "Если Sila участвует в слиянии, поглощении или продаже активов, данные могут быть переданы. Мы уведомим вас до того, как данные будут переданы и на них распространится иная политика конфиденциальности.") },
        { h: b("Legal requirements", "المتطلبات القانونية", "Требования закона") },
        { p: b("Sila may disclose data where required by law or in response to a valid request from a court or a public authority, or in the good-faith belief that disclosure is necessary to:",
          "يجوز لصلة الإفصاح عن البيانات حيث يوجب القانون ذلك، أو استجابة لطلب صحيح من محكمة أو جهة عامة، أو إذا اعتقدت بحسن نية أن الإفصاح ضروري من أجل:", "Sila может раскрыть данные, если этого требует закон, в ответ на обоснованный запрос суда или государственного органа либо при добросовестном убеждении, что раскрытие необходимо, чтобы:") },
        { ul: [
          b("comply with a legal obligation;", "الامتثال لالتزام قانوني؛", "исполнить обязанность, установленную законом;"),
          b("protect and defend the rights or property of Sila;", "حماية حقوق صلة أو ممتلكاتها والدفاع عنها؛", "защитить права или имущество Sila;"),
          b("prevent or investigate possible wrongdoing in connection with the Services;", "منع أي مخالفة محتملة تتصل بالخدمات أو التحقيق فيها؛", "предотвратить или расследовать возможные нарушения, связанные с Сервисами;"),
          b("protect the safety of users of the Services or the public.", "حماية سلامة مستخدمي الخدمات أو الجمهور.", "обеспечить безопасность пользователей Сервисов или общества."),
        ] },
      ],
    },
    {
      title: b("Service providers", "مزودو الخدمات", "Поставщики услуг"),
      blocks: [
        { p: b("Sila engages service providers to deliver the Services: cloud hosting, database and file storage; e-mail delivery; automated document reading; a public blockchain network, to which only fingerprints are written; and public registries and sanctions lists, against which the names of organisations are checked. Service providers have access to data only to perform these tasks on Sila's behalf, and are obliged not to disclose or use it for any other purpose.",
          "تستعين صلة بمزودي خدمات لتقديم الخدمات: الاستضافة السحابية وقاعدة البيانات وتخزين الملفات؛ وإرسال البريد الإلكتروني؛ والقراءة الآلية للمستندات؛ وشبكة سلسلة كتل عامة لا يُكتب عليها إلا البصمات؛ والسجلات العامة وقوائم العقوبات التي تُفحص أسماء الجهات مقابلها. ولا يصل مزودو الخدمات إلى البيانات إلا لأداء هذه المهام نيابة عن صلة، ويلتزمون بعدم الإفصاح عنها أو استخدامها لأي غرض آخر.", "Sila привлекает поставщиков услуг для предоставления Сервисов: облачный хостинг, базы данных и хранение файлов; доставка электронной почты; автоматическое считывание документов; публичная блокчейн-сеть, в которую записываются только отпечатки; публичные реестры и санкционные списки, по которым проверяются наименования организаций. Поставщики услуг имеют доступ к данным только для выполнения этих задач по поручению Sila и обязаны не раскрывать и не использовать их в иных целях.") },
      ],
    },
    {
      title: b("Cookies and \"Do not track\"", "ملفات تعريف الارتباط وخاصية \"عدم التتبع\"", "Файлы cookie и сигнал «Do not track»"),
      blocks: [
        { p: b("Sila uses only the cookies the Services need: to keep you signed in securely and to remember your language. It uses no advertising or analytics cookies. Because Sila does not track users across other websites, it does not respond to \"Do not track\" signals.",
          "لا تستخدم صلة إلا ملفات تعريف الارتباط التي تحتاجها الخدمات: لإبقائكم مسجّلين للدخول بأمان ولتذكّر لغتكم، ولا تستخدم ملفات إعلانية أو تحليلية. ولأن صلة لا تتتبع المستخدمين عبر المواقع الأخرى، فإنها لا تستجيب لإشارات \"عدم التتبع\".", "Sila использует только файлы cookie, необходимые Сервисам: чтобы безопасно сохранять вход и запоминать ваш язык. Рекламные и аналитические cookie не используются. Поскольку Sila не отслеживает пользователей на других сайтах, она не реагирует на сигналы «Do not track».") },
      ],
    },
    {
      title: b("Security", "الأمان", "Безопасность"),
      blocks: [
        { p: b("Data is encrypted in transit; access follows each person's role; Sila's staff and customs officers sign in with a second factor; consequential acts are signed; and every action is recorded in the ledger. No method of transmission or storage is completely secure, and Sila cannot guarantee absolute security. [How Sila keeps records secure](/platform/security/).",
          "تُشفَّر البيانات أثناء نقلها، ويتبع الوصول دور كل شخص، ويسجّل موظفو صلة وموظفو الجمارك دخولهم بعامل تحقق ثانٍ، وتُوقَّع الإجراءات المهمة، ويُسجَّل كل إجراء في السجل الموثّق. ولا توجد وسيلة نقل أو تخزين آمنة تماماً، ولا تستطيع صلة ضمان الأمان المطلق. [كيف تحمي صلة السجلات](/platform/security/).", "Данные шифруются при передаче; доступ определяется ролью каждого лица; сотрудники Sila и должностные лица таможни входят со вторым фактором; значимые действия подписываются; каждое действие записывается в реестр. Ни один способ передачи или хранения не является полностью безопасным, и Sila не может гарантировать абсолютную безопасность. [Как Sila защищает записи](/platform/security/).") },
      ],
    },
    {
      title: b("Your rights", "حقوقكم", "Ваши права"),
      blocks: [
        { p: b("Subject to applicable law, you have the right to:", "مع مراعاة القانون المعمول به، يحق لكم:", "С учетом применимого закона вы вправе:") },
        { ul: [
          b("access the personal data Sila holds about you;", "الاطلاع على بياناتكم الشخصية التي تحتفظ بها صلة؛", "получить доступ к персональным данным о вас, которые хранит Sila;"),
          b("have inaccurate or incomplete personal data rectified;", "تصحيح بياناتكم الشخصية غير الدقيقة أو غير المكتملة؛", "потребовать исправления неточных или неполных персональных данных;"),
          b("have your personal data deleted, except where it forms part of a record Sila must keep;", "حذف بياناتكم الشخصية، إلا إذا كانت جزءاً من سجل يجب على صلة حفظه؛", "потребовать удаления ваших персональных данных, кроме случаев, когда они входят в запись, которую Sila обязана хранить;"),
          b("object to, or ask us to restrict, the processing of your personal data;", "الاعتراض على معالجة بياناتكم الشخصية أو طلب تقييدها؛", "возразить против обработки ваших персональных данных или попросить ее ограничить;"),
          b("receive your personal data in a structured, commonly used, machine-readable format;", "الحصول على بياناتكم الشخصية بصيغة منظمة وشائعة الاستخدام وقابلة للقراءة آلياً؛", "получить ваши персональные данные в структурированном, общепринятом машиночитаемом формате;"),
          b("withdraw your consent at any time, where processing relies on it;", "سحب موافقتكم في أي وقت، حيث تعتمد المعالجة عليها؛", "в любое время отозвать согласие, если обработка на нем основана;"),
          b("complain to the data protection authority where you live.", "تقديم شكوى إلى جهة حماية البيانات في بلدكم.", "подать жалобу в орган по защите персональных данных по месту вашего проживания."),
        ] },
        { p: b("Many details can be corrected in your account settings, or by your organisation's administrator. For anything else, contact us at {email}. We may ask you to verify your identity before responding.",
          "يمكن تصحيح كثير من البيانات من إعدادات حسابكم أو عن طريق مسؤول جهتكم. ولأي طلب آخر راسلونا على {email}. وقد نطلب منكم التحقق من هويتكم قبل الرد.", "Многие сведения можно исправить в настройках учетной записи или через администратора вашей организации. По остальным вопросам пишите нам по адресу {email}. Прежде чем ответить, мы можем попросить подтвердить вашу личность.") },
      ],
    },
    {
      title: b("Links to other sites", "روابط المواقع الأخرى", "Ссылки на другие сайты"),
      blocks: [
        { p: b("The Services may contain links to sites that Sila does not operate. Sila has no control over, and assumes no responsibility for, the content, privacy policies or practices of any third-party site. We advise you to review the privacy policy of every site you visit.",
          "قد تتضمن الخدمات روابط لمواقع لا تديرها صلة. ولا سيطرة لصلة على محتوى أي موقع لطرف آخر أو سياسات الخصوصية فيه أو ممارساته، ولا تتحمل أي مسؤولية عنها. وننصحكم بمراجعة سياسة الخصوصية لكل موقع تزورونه.", "Сервисы могут содержать ссылки на сайты, которыми Sila не управляет. Sila не контролирует содержание, политики конфиденциальности и практику сторонних сайтов и не несет за них ответственности. Рекомендуем ознакомиться с политикой конфиденциальности каждого посещаемого сайта.") },
      ],
    },
    {
      title: b("Children's privacy", "خصوصية الأطفال", "Конфиденциальность детей"),
      blocks: [
        { p: b("The Services are for organisations and are not addressed to anyone under the age of 18. Sila does not knowingly collect personal data from anyone under 18; if we learn that we have, we delete it.",
          "الخدمات موجهة للجهات وليست موجهة لمن هم دون الثامنة عشرة. ولا تجمع صلة عن علم بيانات شخصية لمن هم دون الثامنة عشرة، وإن علمنا بذلك حذفناها.", "Сервисы предназначены для организаций и не адресованы лицам младше 18 лет. Sila сознательно не собирает персональные данные лиц младше 18 лет; если мы узнаем, что это произошло, мы их удалим.") },
      ],
    },
    {
      title: b("Changes to this Policy", "تعديل هذه السياسة", "Изменения настоящей Политики"),
      blocks: [
        { p: b("Sila may update this Policy from time to time. We will notify you of a material change, by e-mail or in the Services, at least 30 days before it takes effect, and the effective date above will change.",
          "يجوز لصلة تحديث هذه السياسة من وقت لآخر. وسنُشعركم بأي تعديل جوهري، بالبريد الإلكتروني أو داخل الخدمات، قبل 30 يوماً على الأقل من سريانه، ويتغير تاريخ السريان أعلاه.", "Sila может время от времени обновлять настоящую Политику. О существенном изменении мы сообщим по электронной почте или в Сервисах не менее чем за 30 дней до его вступления в силу, и дата вступления в силу выше изменится.") },
      ],
    },
    {
      title: b("Contact us", "تواصلوا معنا", "Свяжитесь с нами"),
      blocks: [
        { p: b("For questions about this Policy or your personal data, contact us at {email}.", "للاستفسار عن هذه السياسة أو عن بياناتكم الشخصية، راسلونا على {email}.", "С вопросами о настоящей Политике или ваших персональных данных пишите нам по адресу {email}.") },
      ],
    },
  ],
};

export const TERMS: LegalDoc = {
  title: b("General terms and conditions", "الشروط والأحكام العامة", "Общие условия"),
  effective: EFFECTIVE,
  clauses: true,
  sections: [
    {
      title: b("Agreement", "الاتفاق", "Соглашение"),
      blocks: [
        { p: b("The Sila services (the \"Services\") are offered by Sila (\"Sila\", \"we\", \"us\" or \"our\").", "تقدّم صلة (\"صلة\" أو \"نحن\") خدمات صلة (\"الخدمات\").", "Сервисы Sila («Сервисы») предоставляются Sila («Sila», «мы», «нас» или «наш»).") },
        { p: b("By using the Services you enter into an agreement with Sila. These General terms and conditions (\"GT&C\"), together with the notices in the Services, the [Privacy policy](/privacy/) and any separate written agreement between Sila and your organisation, form the entire agreement between you and Sila on your use of the Services. Where a separate written agreement conflicts with these GT&C, the separate agreement prevails.",
          "باستخدامكم للخدمات فإنكم تدخلون في اتفاق مع صلة. وتشكّل هذه الشروط والأحكام العامة (\"الشروط\")، مع الإشعارات الواردة في الخدمات و[سياسة الخصوصية](/privacy/) وأي اتفاق مكتوب منفصل بين صلة وجهتكم، الاتفاق الكامل بينكم وبين صلة بشأن استخدامكم للخدمات. وإذا تعارض اتفاق مكتوب منفصل مع هذه الشروط، يُقدَّم الاتفاق المنفصل.", "Пользуясь Сервисами, вы заключаете соглашение с Sila. Настоящие Общие условия («ОУ») вместе с уведомлениями в Сервисах, [Политикой конфиденциальности](/privacy/) и любым отдельным письменным соглашением между Sila и вашей организацией составляют полное соглашение между вами и Sila об использовании Сервисов. Если отдельное письменное соглашение противоречит настоящим ОУ, преимущество имеет отдельное соглашение.") },
        { p: b("\"Services\" means:", "يُقصد بـ\"الخدمات\":", "«Сервисы» означают:") },
        { ul: [
          b("the Sila website;", "موقع صلة؛", "сайт Sila;"),
          b("the Sila platform and its workspaces;", "منصة صلة ومساحات العمل فيها؛", "платформу Sila и ее рабочие пространства;"),
          b("request links and exchange spaces;", "روابط الطلب ومساحات التبادل؛", "ссылки-запросы и пространства обмена;"),
          b("the public verification page;", "صفحة التحقق العامة؛", "публичную страницу проверки;"),
          b("Sila's application programming interfaces, including those for electronic bills of lading;", "الواجهات البرمجية لصلة، بما فيها واجهات سندات الشحن الإلكترونية؛", "программные интерфейсы Sila, в том числе для электронных коносаментов;"),
          b("the ledger, and the anchoring of its fingerprints to a public blockchain;", "السجل الموثّق، وتثبيت بصماته على سلسلة كتل عامة؛", "реестр и закрепление его отпечатков в публичном блокчейне;"),
          b("sandbox, demonstration and workflow simulation environments.", "بيئات التجربة والعرض ومحاكاة سير العمل.", "песочницу, демонстрационные среды и среды моделирования процессов."),
        ] },
        { p: b("The Services are for organisations: businesses, public bodies and the people who work for them. They are not available to anyone under the age of 18 or anyone who lacks legal capacity to contract.",
          "الخدمات موجهة للجهات: الشركات والجهات العامة والعاملين فيها. ولا تتاح لمن هم دون الثامنة عشرة أو لمن لا يتمتع بالأهلية القانونية للتعاقد.", "Сервисы предназначены для организаций: компаний, государственных органов и их работников. Они недоступны лицам младше 18 лет и лицам, не обладающим правоспособностью для заключения договоров.") },
        { p: b("If you accept these GT&C on behalf of an organisation, you warrant that you have the authority to bind it. You must not use the Services if you do not agree with these GT&C.",
          "إذا قبلتم هذه الشروط نيابة عن جهة، فإنكم تضمنون أن لديكم صلاحية إلزامها. ولا يجوز لكم استخدام الخدمات إذا لم توافقوا على هذه الشروط.", "Принимая настоящие ОУ от имени организации, вы гарантируете, что вправе ее обязывать. Если вы не согласны с настоящими ОУ, не пользуйтесь Сервисами.") },
      ],
    },
    {
      title: b("Definitions", "التعريفات", "Определения"),
      blocks: [
        { dl: [
          [b("Workspace", "مساحة العمل", "Рабочее пространство"), b("An organisation's place in the Services, where the people it adds work in the roles it gives them.", "مكان الجهة في الخدمات، حيث يعمل الأشخاص الذين تضيفهم بالأدوار التي تمنحها لهم.", "Место организации в Сервисах, где добавленные ею люди работают в назначенных ею ролях.")],
          [b("Administrator", "المسؤول", "Администратор"), b("A user who manages an organisation's workspace: its people, their roles and its settings.", "مستخدم يدير مساحة عمل الجهة: الأشخاص فيها وأدوارهم وإعداداتها.", "Пользователь, управляющий рабочим пространством организации: ее людьми, их ролями и настройками.")],
          [b("Shipment file", "ملف الشحنة", "Досье поставки"), b("The shared record of one shipment: its parties, its documents, the checks on them, its messages and every action taken on it.", "السجل المشترك لشحنة واحدة: أطرافها ومستنداتها والفحوص عليها ورسائلها وكل إجراء اتُّخذ فيها.", "Общая запись одной поставки: ее стороны, документы, проверки по ним, сообщения и все совершенные по ней действия.")],
          [b("Release", "الإفراج", "Открытие документа"), b("The importer's act of making a document on its shipment file available to another party on that file.", "إتاحة المستورد مستنداً في ملف شحنته لطرف آخر في ذلك الملف.", "Действие импортера, которым он делает документ в своем досье поставки доступным другой стороне этого досье.")],
          [b("Request link", "رابط الطلب", "Ссылка-запрос"), b("A link e-mailed by Sila that lets a party without an account view what was shared with it and submit what was asked of it.", "رابط ترسله صلة بالبريد الإلكتروني يتيح لطرف ليس لديه حساب الاطلاع على ما شورك معه وتقديم ما طُلب منه.", "Ссылка, присланная Sila по электронной почте, по которой сторона без учетной записи может просмотреть то, чем с ней поделились, и представить то, что у нее запросили.")],
          [b("Exchange space", "مساحة التبادل", "Пространство обмена"), b("A request link an importer opens with its bank on one shipment file, for a limited period, to share documents both ways.", "رابط طلب يفتحه المستورد مع بنكه على ملف شحن واحد ولمدة محدودة، لتبادل المستندات في الاتجاهين.", "Ссылка-запрос, которую импортер открывает со своим банком по одному досье поставки на ограниченный срок для обмена документами в обе стороны.")],
          [b("Uploaded content", "المحتوى المرفوع", "Загруженный контент"), b("Any content submitted to the Services, including documents, data entered into forms and messages.", "أي محتوى يُقدَّم إلى الخدمات، بما في ذلك المستندات والبيانات المدخلة في النماذج والرسائل.", "Любой контент, представленный в Сервисы, включая документы, данные, введенные в формы, и сообщения.")],
          [b("Ledger", "السجل الموثّق", "Реестр"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public blockchain.", "سجل صلة للإجراءات الذي يكشف أي عبث به، وتُثبَّت بصماته على سلسلة كتل عامة.", "Защищенная от незаметного изменения запись действий Sila, отпечатки которой закрепляются в публичном блокчейне.")],
          [b("Electronic bill of lading, eBL", "سند الشحن الإلكتروني", "Электронный коносамент, eBL"), b("A bill of lading issued, held and transferred as an electronic record in the Services or through an interoperable platform.", "سند شحن يُصدر ويُحمل ويُنقل كسجل إلكتروني في الخدمات أو عبر منصة متوافقة معها.", "Коносамент, выпущенный, хранимый и передаваемый как электронная запись в Сервисах или через совместимую платформу.")],
        ] },
      ],
    },
    {
      title: b("Accounts and credentials", "الحسابات وبيانات الدخول", "Учетные записи и учетные данные"),
      blocks: [
        { p: b("Each natural person must have their own account. You must not rent, sell, lend, transfer or share your credentials with anyone.", "يجب أن يكون لكل شخص طبيعي حسابه الخاص. ولا يجوز لكم تأجير بيانات دخولكم أو بيعها أو إعارتها أو نقلها أو مشاركتها مع أي شخص.", "У каждого физического лица должна быть своя учетная запись. Запрещается сдавать в аренду, продавать, одалживать, передавать свои учетные данные кому-либо или делиться ими.") },
        { p: b("Your password, second factor, passkeys and any other credential are confidential. You must keep them so, and tell us at once if you believe they have been used by someone else.", "كلمة المرور وعامل التحقق الثاني ومفاتيح المرور وأي بيانات دخول أخرى سرية، وعليكم المحافظة على سريتها وإبلاغنا فوراً إذا اعتقدتم أن غيركم استخدمها.", "Ваш пароль, второй фактор, ключи доступа и любые иные учетные данные конфиденциальны. Вы обязаны сохранять их в тайне и немедленно сообщить нам, если считаете, что ими воспользовался кто-то другой.") },
        { p: b("Acts done under your account are attributed to you and to the organisation in whose workspace you act.", "تُنسب الإجراءات المتخذة من حسابكم إليكم وإلى الجهة التي تعملون في مساحة عملها.", "Действия, совершенные под вашей учетной записью, считаются совершенными вами и организацией, в рабочем пространстве которой вы действуете.") },
        { p: b("Sila may verify the identity of organisations and persons, including commercial registrations, licences and authorised signatories, to provide the Services, comply with the law and keep the platform secure. Sila may repeat verification at intervals or when the details change, and shows each organisation's verification status to the other parties on its files.",
          "يجوز لصلة التحقق من هوية الجهات والأشخاص، بما في ذلك السجلات التجارية والتراخيص والمفوضون بالتوقيع، لتقديم الخدمات والامتثال للقانون وحماية المنصة. ويجوز لها إعادة التحقق على فترات أو عند تغيّر البيانات، وتعرض حالة التحقق من كل جهة لبقية الأطراف في ملفاتها.", "Sila может проверять личность организаций и лиц, включая государственную регистрацию, лицензии и уполномоченных подписантов, чтобы предоставлять Сервисы, соблюдать закон и обеспечивать безопасность платформы. Sila может повторять проверку периодически или при изменении сведений и показывает статус проверки каждой организации другим сторонам ее досье.") },
        { p: b("Administrators decide who works in their organisation's workspace and in which role. Each organisation is responsible for the people it adds and for their compliance with these GT&C.", "يحدد المسؤولون من يعمل في مساحة عمل جهتهم وبأي دور. وكل جهة مسؤولة عن الأشخاص الذين تضيفهم وعن التزامهم بهذه الشروط.", "Администраторы решают, кто работает в рабочем пространстве их организации и в какой роли. Каждая организация отвечает за добавленных ею людей и соблюдение ими настоящих ОУ.") },
        { p: b("You must not impersonate any person or organisation, create false identities or act through multiple entities to mislead.", "لا يجوز لكم انتحال صفة أي شخص أو جهة، أو إنشاء هويات مزيفة، أو العمل من خلال جهات متعددة بقصد التضليل.", "Запрещается выдавать себя за другое лицо или организацию, создавать ложные личности или действовать через несколько организаций с целью ввести в заблуждение.") },
      ],
    },
    {
      title: b("Request links and exchange spaces", "روابط الطلب ومساحات التبادل", "Ссылки-запросы и пространства обмена"),
      blocks: [
        { p: b("A request link lets the party it was sent to view what was shared with it and submit what was asked of it, without an account, until the request is done, closed or expires.", "يتيح رابط الطلب للطرف المرسل إليه الاطلاع على ما شورك معه وتقديم ما طُلب منه دون حساب، حتى يُنجز الطلب أو يُغلق أو تنتهي مدته.", "Ссылка-запрос позволяет стороне, которой она отправлена, просмотреть то, чем с ней поделились, и представить запрошенное без учетной записи, пока запрос не выполнен, не закрыт или не истек.") },
        { p: b("Anyone who holds a request link can use it. Send a link only to the party it is meant for, and close it, or tell us, if it reaches anyone else.", "يستطيع كل من يحمل رابط الطلب استخدامه. فلا ترسلوا الرابط إلا للطرف المقصود، وأغلقوه أو أبلغونا إذا وصل إلى غيره.", "Ссылкой-запросом может воспользоваться любой, у кого она есть. Отправляйте ссылку только той стороне, которой она предназначена, и закройте ее или сообщите нам, если она попала к кому-то еще.") },
        { p: b("An exchange space ends on its expiry date or when the importer closes it. Access to what was shared through it ends with it; what the bank was asked to provide and did not becomes the importer's to provide again.", "تنتهي مساحة التبادل في تاريخ انتهائها أو عندما يغلقها المستورد، وينتهي معها الوصول إلى ما شورك من خلالها، ويعود ما طُلب من البنك تقديمه ولم يقدّمه ليكون على المستورد تقديمه.", "Пространство обмена прекращается в дату окончания срока или когда импортер его закрывает. Вместе с ним прекращается доступ к тому, чем через него делились; то, что банк должен был представить и не представил, снова становится обязанностью импортера.") },
      ],
    },
    {
      title: b("Uploaded content", "المحتوى المرفوع", "Загруженный контент"),
      blocks: [
        { p: b("Uploaded content belongs to you or to your organisation. Sila does not rent, sell, trade, lend, lease, publicly display or create derivative works of uploaded content, except as these GT&C provide or as agreed with you.", "المحتوى المرفوع ملك لكم أو لجهتكم. ولا تؤجر صلة المحتوى المرفوع ولا تبيعه ولا تتاجر به ولا تعيره ولا تعرضه علناً ولا تنشئ منه أعمالاً مشتقة، إلا وفق ما تنص عليه هذه الشروط أو ما يُتفق عليه معكم.", "Загруженный контент принадлежит вам или вашей организации. Sila не сдает в аренду, не продает, не обменивает, не одалживает, не передает во временное пользование, не демонстрирует публично загруженный контент и не создает на его основе производные произведения, кроме случаев, предусмотренных настоящими ОУ или согласованных с вами.") },
        { p: b("You warrant that, to the best of your knowledge, what you upload is accurate and genuine, that you have the right to upload it, including any personal data it contains, and that it does not infringe anyone's rights.", "تضمنون أن ما ترفعونه، حسب علمكم، صحيح وأصلي، وأن لديكم الحق في رفعه بما في ذلك أي بيانات شخصية يتضمنها، وأنه لا يتعدى على حقوق أحد.", "Вы гарантируете, что, насколько вам известно, загружаемое вами точно и подлинно, что вы вправе его загружать, включая содержащиеся в нем персональные данные, и что оно не нарушает чьих-либо прав.") },
        { p: b("You grant Sila a non-exclusive, royalty-free, worldwide licence to store, process, transmit, translate and display uploaded content as needed to provide the Services, in line with the releases, sharing and settings of the shipment file it belongs to. The licence ends when the content is deleted, subject to the retention set out in the Privacy policy.",
          "تمنحون صلة ترخيصاً غير حصري ومجانياً وعالمياً لتخزين المحتوى المرفوع ومعالجته ونقله وترجمته وعرضه بالقدر اللازم لتقديم الخدمات، وفق عمليات الإفراج والمشاركة والإعدادات في ملف الشحن الذي ينتمي إليه. وينتهي الترخيص عند حذف المحتوى، مع مراعاة مدد الاحتفاظ الواردة في سياسة الخصوصية.", "Вы предоставляете Sila неисключительную безвозмездную всемирную лицензию на хранение, обработку, передачу, перевод и отображение загруженного контента в объеме, необходимом для предоставления Сервисов, в соответствии с открытием, доступом и настройками досье поставки, к которому он относится. Лицензия прекращается при удалении контента с учетом сроков хранения, указанных в Политике конфиденциальности.") },
        { p: b("Uploaded content is shared only under the rules of its shipment file: documents reach the importer first, and other parties only as the importer releases them; the customs authority and approving agencies see a file only when it is shared with them.", "لا يُشارك المحتوى المرفوع إلا وفق قواعد ملف الشحن الذي ينتمي إليه: تصل المستندات إلى المستورد أولاً، ولا تصل إلى الأطراف الأخرى إلا بإفراجه عنها، ولا ترى الجمارك والجهات المعتمِدة الملف إلا إذا شورك معها.", "Загруженный контент открывается только по правилам его досье поставки: документы сначала поступают импортеру, а другим сторонам — только по мере открытия их импортером; таможенный орган и разрешительные ведомства видят досье, только когда оно им предоставлено.") },
        { p: b("Sila does not vouch for uploaded content, its accuracy, validity or fitness for any purpose. A correction adds a new version of a document; earlier versions remain on the record.", "لا تضمن صلة المحتوى المرفوع ولا دقته ولا صحته ولا ملاءمته لأي غرض. ويضيف التصحيح نسخة جديدة من المستند، وتبقى النسخ السابقة في السجل.", "Sila не ручается за загруженный контент, его точность, действительность или пригодность для какой-либо цели. Исправление добавляет новую версию документа; прежние версии остаются в записи.") },
        { p: b("Sila applies automated processing to uploaded content to provide the Services: security checks on files, the reading of a document into fields that its sender confirms, and checks that apply fixed rules to codes and confirmed fields. Uploaded content is not used to train models.", "تُجري صلة معالجة آلية على المحتوى المرفوع لتقديم الخدمات: فحوص أمان الملفات، وقراءة المستند إلى حقول يؤكدها مرسله، وفحوص تطبق قواعد ثابتة على الرموز والحقول المؤكدة. ولا يُستخدم المحتوى المرفوع لتدريب النماذج.", "Sila применяет к загруженному контенту автоматическую обработку для предоставления Сервисов: проверки безопасности файлов, считывание документа в поля, которые подтверждает его отправитель, и проверки, применяющие фиксированные правила к кодам и подтвержденным полям. Загруженный контент не используется для обучения моделей.") },
      ],
    },
    {
      title: b("Decisions of other bodies", "قرارات الجهات الأخرى", "Решения других органов"),
      blocks: [
        { p: b("Sila makes no decision that belongs to the customs authority, a government agency, a bank, a carrier or any other party. Each makes its decision in its own system; Sila carries the request and records the decision with that body's reference.", "لا تتخذ صلة أي قرار يعود إلى الجمارك أو جهة حكومية أو بنك أو ناقل أو أي طرف آخر. فكل جهة تتخذ قرارها في نظامها، وتنقل صلة الطلب وتسجل القرار بمرجع تلك الجهة.", "Sila не принимает решений, принадлежащих таможенному органу, государственному ведомству, банку, перевозчику или иной стороне. Каждый принимает свое решение в своей собственной системе; Sila передает запрос и записывает решение с номером этого органа.") },
        { p: b("Sila's checks and flags are fixed rules that help the parties prepare. They are not legal, tax, customs or financial advice, and do not guarantee clearance, release, payment or acceptance of any document.", "فحوص صلة وتنبيهاتها قواعد ثابتة تساعد الأطراف على الاستعداد، وليست استشارة قانونية أو ضريبية أو جمركية أو مالية، ولا تضمن التخليص أو الإفراج أو الدفع أو قبول أي مستند.", "Проверки и отметки Sila — это фиксированные правила, помогающие сторонам подготовиться. Они не являются юридической, налоговой, таможенной или финансовой консультацией и не гарантируют выпуск товаров, оплату или принятие какого-либо документа.") },
        { p: b("Customs declarations are filed by licensed customs brokers in the customs authority's own system, and responsibility for a declaration remains with the declarant.", "يقدّم المخلّصون الجمركيون المرخّصون البيانات الجمركية في النظام الجمركي، وتبقى المسؤولية عن البيان على مقدّمه.", "Таможенные декларации подают таможенные представители в собственной системе таможенного органа, и ответственность за декларацию остается за декларантом.") },
        { p: b("Under a documentary credit, the documents are examined by the banks under the credit's terms. Sila carries the documents and the banks' requests; it does not examine documents for a bank.", "في الاعتماد المستندي تفحص البنوك المستندات وفق شروط الاعتماد. وتنقل صلة المستندات وطلبات البنوك، ولا تفحص المستندات نيابة عن أي بنك.", "При аккредитиве документы проверяют банки в соответствии с условиями аккредитива. Sila передает документы и запросы банков; она не проверяет документы за банк.") },
      ],
    },
    {
      title: b("Electronic signatures and records", "التوقيعات والسجلات الإلكترونية", "Электронные подписи и записи"),
      blocks: [
        { p: b("Consequential acts in the Services, such as sending a document, releasing it, approving a declaration or transferring an electronic bill of lading, are signed by the person who takes them, and the evidence of each signature is recorded.", "تُوقَّع الإجراءات المهمة في الخدمات، مثل إرسال مستند أو الإفراج عنه أو اعتماد بيان أو نقل سند شحن إلكتروني، من الشخص الذي يتخذها، ويُسجَّل دليل كل توقيع.", "Значимые действия в Сервисах, такие как отправка документа, его открытие, одобрение декларации или передача электронного коносамента, подписываются совершающим их лицом, и доказательства каждой подписи записываются.") },
        { p: b("You agree that signatures and records made in the Services may be relied on as evidence of the acts they record, to the extent permitted by the law on electronic transactions that applies to them.", "توافقون على جواز الاعتماد على التوقيعات والسجلات التي تتم في الخدمات دليلاً على الإجراءات التي تسجلها، في الحدود التي يسمح بها قانون المعاملات الإلكترونية المنطبق عليها.", "Вы соглашаетесь, что подписи и записи, сделанные в Сервисах, могут служить доказательством записанных в них действий в той мере, в какой это допускает применимый к ним закон об электронных сделках.") },
        { p: b("Each record is fingerprinted, and its fingerprint is anchored to a public blockchain. Fingerprints written to a public blockchain are permanent and cannot be removed; they contain no personal data and no uploaded content.", "تُستخرج بصمة لكل سجل وتُثبَّت على سلسلة كتل عامة. والبصمات المكتوبة على سلسلة الكتل العامة دائمة ولا يمكن إزالتها، ولا تتضمن أي بيانات شخصية أو محتوى مرفوع.", "У каждой записи есть отпечаток, который закрепляется в публичном блокчейне. Отпечатки, записанные в публичный блокчейн, постоянны и не могут быть удалены; они не содержат персональных данных и загруженного контента.") },
      ],
    },
    {
      title: b("Electronic bills of lading", "سندات الشحن الإلكترونية", "Электронные коносаменты"),
      blocks: [
        { p: b("Electronic bills of lading are issued in the Services by carriers and their agents, and title passes as the Services record a transfer from one holder to the next.", "يصدر الناقلون ووكلاؤهم سندات الشحن الإلكترونية في الخدمات، وتنتقل الملكية بتسجيل الخدمات لنقلها من حامل إلى الحامل التالي.", "Электронные коносаменты выпускаются в Сервисах перевозчиками и их агентами, а право собственности переходит, когда Сервисы записывают передачу от одного держателя к следующему.") },
        { p: b("Sila is not a party to any contract of carriage. The legal effect of an electronic bill of lading depends on the contract of carriage and the law that applies to it.", "صلة ليست طرفاً في أي عقد نقل. ويتوقف الأثر القانوني لسند الشحن الإلكتروني على عقد النقل والقانون المنطبق عليه.", "Sila не является стороной договора перевозки. Юридическое действие электронного коносамента зависит от договора перевозки и применимого к нему права.") },
        { p: b("Transfers to and from other electronic bill of lading platforms use published interoperability standards. Sila is not responsible for the operation of other platforms.", "يتم النقل من منصات سندات الشحن الإلكترونية الأخرى وإليها وفق معايير توافق منشورة، ولا تتحمل صلة مسؤولية تشغيل المنصات الأخرى.", "Передача на другие платформы электронных коносаментов и с них осуществляется по опубликованным стандартам совместимости. Sila не отвечает за работу других платформ.") },
      ],
    },
    {
      title: b("Restrictions", "القيود", "Ограничения"),
      blocks: [
        { p: b("Any conduct in connection with the Services that could cause loss, damage or harm to Sila or its users is prohibited, including:", "يُحظر أي سلوك يتصل بالخدمات قد يسبب خسارة أو ضرراً لصلة أو لمستخدميها، ومن ذلك:", "Запрещается любое поведение в связи с Сервисами, которое может причинить убытки, ущерб или вред Sila или ее пользователям, в том числе:") },
        { ul: [
          b("any unlawful use of the Services;", "أي استخدام غير مشروع للخدمات؛", "любое незаконное использование Сервисов;"),
          b("uploading false, forged or altered documents;", "رفع مستندات كاذبة أو مزورة أو معدّلة؛", "загрузка ложных, поддельных или измененных документов;"),
          b("any attempt to gain unauthorised access to the Services, or to the data, credentials or accounts of other users;", "أي محاولة للوصول غير المصرح به إلى الخدمات أو إلى بيانات المستخدمين الآخرين أو بيانات دخولهم أو حساباتهم؛", "любая попытка получить несанкционированный доступ к Сервисам либо к данным, учетным данным или учетным записям других пользователей;"),
          b("any attempt to circumvent the Services' restrictions or protections;", "أي محاولة للتحايل على قيود الخدمات أو وسائل حمايتها؛", "любая попытка обойти ограничения или средства защиты Сервисов;"),
          b("data mining, scraping or extracting data from the Services with automated tools, except through the interfaces Sila provides for that purpose;", "التنقيب في البيانات أو استخراجها من الخدمات بأدوات آلية، إلا عبر الواجهات التي توفرها صلة لهذا الغرض؛", "извлечение и сбор данных из Сервисов автоматизированными средствами, кроме как через интерфейсы, которые Sila предоставляет для этой цели;"),
          b("uploading viruses or other malicious content;", "رفع الفيروسات أو أي محتوى ضار آخر؛", "загрузка вирусов или иного вредоносного контента;"),
          b("using the Services, or their material, in a way that could damage Sila or harm other users.", "استخدام الخدمات أو موادها بطريقة قد تضر بصلة أو بالمستخدمين الآخرين.", "использование Сервисов или их материалов таким образом, который может нанести ущерб Sila или вред другим пользователям."),
        ] },
        { p: b("The Services may not be used by, or for the benefit of, persons subject to sanctions administered by the United Nations, the European Union, the United States of America or any authority with jurisdiction over Sila or its users. Sila screens the parties on its files against these lists, and may refuse, suspend or end any use that would breach them.",
          "لا يجوز استخدام الخدمات من قبل الأشخاص الخاضعين لعقوبات تفرضها الأمم المتحدة أو الاتحاد الأوروبي أو الولايات المتحدة الأمريكية أو أي جهة ذات اختصاص على صلة أو مستخدميها، ولا لمصلحتهم. وتفحص صلة أطراف ملفاتها مقابل هذه القوائم، ويجوز لها رفض أي استخدام يخالفها أو تعليقه أو إنهاؤه.", "Сервисы не могут использоваться лицами, на которых распространяются санкции ООН, Европейского союза, США или любого органа, юрисдикция которого распространяется на Sila или ее пользователей, или в их интересах. Sila проверяет стороны своих досье по этим спискам и может отказать в использовании, приостановить или прекратить любое использование, которое их нарушило бы.") },
      ],
    },
    {
      title: b("Usage data and aggregated data", "بيانات الاستخدام والبيانات المجمّعة", "Данные об использовании и агрегированные данные"),
      blocks: [
        { p: b("Sila uses usage data and security and audit data to operate, secure and improve the Services, as described in the Privacy policy.", "تستخدم صلة بيانات الاستخدام وبيانات الأمان والتدقيق لتشغيل الخدمات وحمايتها وتحسينها، على النحو الوارد في سياسة الخصوصية.", "Sila использует данные об использовании, а также данные безопасности и аудита для работы, защиты и улучшения Сервисов, как описано в Политике конфиденциальности.") },
        { p: b("Sila may compile anonymised, aggregated statistics from the use of the Services, such as the number of files or documents in a period. Aggregated data cannot identify an organisation or a person, and Sila may use it for any purpose.", "يجوز لصلة إعداد إحصاءات مجمّعة ومجهّلة من استخدام الخدمات، كعدد الملفات أو المستندات في فترة ما. ولا يمكن أن تحدد البيانات المجمّعة جهة أو شخصاً، ويجوز لصلة استخدامها لأي غرض.", "Sila может составлять обезличенную агрегированную статистику использования Сервисов, например число досье или документов за период. По агрегированным данным нельзя установить организацию или лицо, и Sila может использовать их для любых целей.") },
      ],
    },
    {
      title: b("Intellectual property", "الملكية الفكرية", "Интеллектуальная собственность"),
      blocks: [
        { p: b("Sila owns, or is licensed to use, all intellectual property rights in the Services and their material. You receive a limited, non-exclusive, non-transferable right to use the Services in accordance with these GT&C.", "تملك صلة جميع حقوق الملكية الفكرية في الخدمات وموادها، أو تملك ترخيصاً باستخدامها. وتحصلون على حق محدود وغير حصري وغير قابل للنقل في استخدام الخدمات وفقاً لهذه الشروط.", "Sila принадлежат все права интеллектуальной собственности на Сервисы и их материалы, или она имеет лицензию на их использование. Вы получаете ограниченное, неисключительное, непередаваемое право пользоваться Сервисами в соответствии с настоящими ОУ.") },
      ],
    },
    {
      title: b("Fees", "الرسوم", "Вознаграждение"),
      blocks: [
        { p: b("Some Services are free; others are subject to the fees set out in a separate written agreement or in a price list shown to you before you incur them.", "بعض الخدمات مجانية، وبعضها يخضع للرسوم المحددة في اتفاق مكتوب منفصل أو في قائمة أسعار تُعرض عليكم قبل تحمّلها.", "Некоторые Сервисы бесплатны; другие оплачиваются по тарифам, установленным отдельным письменным соглашением или прейскурантом, показанным вам до возникновения расходов.") },
        { p: b("Sila will give at least 30 days' notice before introducing a fee for a Service you already use free of charge.", "تُشعركم صلة قبل 30 يوماً على الأقل من فرض رسوم على خدمة تستخدمونها مجاناً.", "Sila уведомит не менее чем за 30 дней о введении платы за Сервис, которым вы уже пользуетесь бесплатно.") },
      ],
    },
    {
      title: b("Third-party services", "خدمات الأطراف الأخرى", "Сервисы третьих лиц"),
      blocks: [
        { p: b("Some functions of the Services rely on third-party services, such as e-mail delivery, public registries and sanctions lists, automated document reading, a public blockchain network, other electronic bill of lading platforms and the systems of public authorities. Sila transmits to them only the data each function needs, in accordance with the Privacy policy.",
          "تعتمد بعض وظائف الخدمات على خدمات أطراف أخرى، مثل إرسال البريد الإلكتروني والسجلات العامة وقوائم العقوبات والقراءة الآلية للمستندات وشبكة سلسلة الكتل العامة ومنصات سندات الشحن الإلكترونية الأخرى وأنظمة الجهات العامة. ولا ترسل صلة إليها إلا البيانات التي تحتاجها كل وظيفة، وفقاً لسياسة الخصوصية.", "Некоторые функции Сервисов используют сервисы третьих лиц, такие как доставка электронной почты, публичные реестры и санкционные списки, автоматическое считывание документов, публичная блокчейн-сеть, другие платформы электронных коносаментов и системы государственных органов. Sila передает им только данные, необходимые для каждой функции, в соответствии с Политикой конфиденциальности.") },
        { p: b("Where Sila selects a third-party service, it exercises due care in that selection, but is not liable for the performance of the service or its outcomes. Where Sila is required by law or circumstance to use a particular service, Sila is not liable for its availability, performance or outcomes.",
          "حين تختار صلة خدمة لطرف آخر فإنها تبذل العناية الواجبة في اختيارها، لكنها لا تتحمل المسؤولية عن أداء تلك الخدمة أو نتائجها. وحين يُلزم القانون أو الظروف صلة باستخدام خدمة معينة، فلا تتحمل صلة المسؤولية عن توفرها أو أدائها أو نتائجها.", "Выбирая сервис третьего лица, Sila проявляет должную осмотрительность, но не отвечает за его работу и результаты. Если закон или обстоятельства обязывают Sila использовать определенный сервис, Sila не отвечает за его доступность, работу и результаты.") },
      ],
    },
    {
      title: b("Disclaimer of warranties and limitation of liability", "إخلاء المسؤولية عن الضمانات وتحديد المسؤولية", "Отказ от гарантий и ограничение ответственности"),
      blocks: [
        { p: b("To the extent permitted by law, the Services are provided \"as is\" and \"as available\", and Sila makes no express or implied representations or warranties of any kind about them.", "في الحدود التي يسمح بها القانون، تُقدَّم الخدمات \"كما هي\" و\"حسب توفرها\"، ولا تقدّم صلة بشأنها أي إقرارات أو ضمانات صريحة أو ضمنية من أي نوع.", "В пределах, допускаемых законом, Сервисы предоставляются «как есть» и «по мере доступности», и Sila не дает в отношении них никаких явных или подразумеваемых заверений или гарантий.") },
        { p: b("Complete security on the internet is not possible. Sila takes reasonable measures, in line with industry standards, to secure the Services; you are responsible for the security of your own credentials and devices.", "لا يمكن تحقيق الأمان الكامل على الإنترنت. وتتخذ صلة تدابير معقولة وفق معايير القطاع لحماية الخدمات، وأنتم مسؤولون عن أمان بيانات دخولكم وأجهزتكم.", "Полная безопасность в интернете невозможна. Sila принимает разумные меры в соответствии с отраслевыми стандартами для защиты Сервисов; вы отвечаете за безопасность своих учетных данных и устройств.") },
        { p: b("To the fullest extent permitted by law, Sila, its officers, employees and contractors are not liable for any indirect, incidental, special, punitive or consequential damages, or for loss of profits, revenue, data, use or business, arising out of or in connection with the Services, however caused, even if advised of the possibility of such damages. Sila is not liable for the decisions of the customs authority, government agencies, banks, carriers or other parties.",
          "إلى أقصى حد يسمح به القانون، لا تتحمل صلة ولا مسؤولوها ولا موظفوها ولا متعاقدوها المسؤولية عن أي أضرار غير مباشرة أو عرضية أو خاصة أو عقابية أو تبعية، ولا عن فوات الأرباح أو الإيرادات أو البيانات أو الاستخدام أو الأعمال، الناشئة عن الخدمات أو المتصلة بها، أياً كان سببها، ولو أُبلغت بإمكانية وقوعها. ولا تتحمل صلة المسؤولية عن قرارات الجمارك أو الجهات الحكومية أو البنوك أو الناقلين أو غيرهم.", "В максимальной степени, допускаемой законом, Sila, ее руководители, работники и подрядчики не несут ответственности за косвенные, случайные, особые, штрафные или последующие убытки, а также за упущенную прибыль, выручку, утрату данных, возможности использования или деловых возможностей, возникшие из Сервисов или в связи с ними, по какой бы причине они ни возникли, даже если было сообщено о возможности таких убытков. Sila не отвечает за решения таможенного органа, государственных ведомств, банков, перевозчиков или иных сторон.") },
        { p: b("If an exclusion of liability is found unenforceable, in whole or in part, liability is limited to the fullest extent the law allows. Nothing in these GT&C excludes or limits a liability that cannot be excluded or limited by law.", "إذا ثبت أن أي إعفاء من المسؤولية غير قابل للتنفيذ كلياً أو جزئياً، تُحدَّد المسؤولية إلى أقصى حد يسمح به القانون. ولا يستبعد شيء في هذه الشروط أو يحدّ من مسؤولية لا يجوز قانوناً استبعادها أو تحديدها.", "Если исключение ответственности будет признано полностью или частично неисполнимым, ответственность ограничивается в максимальной степени, допускаемой законом. Ничто в настоящих ОУ не исключает и не ограничивает ответственность, которая не может быть исключена или ограничена по закону.") },
        { p: b("Sila is not liable for the Services being unavailable, or for a delay or failure in performance, caused by events beyond its reasonable control.", "لا تتحمل صلة المسؤولية عن عدم توفر الخدمات أو عن أي تأخير أو إخفاق في الأداء بسبب أحداث خارجة عن سيطرتها المعقولة.", "Sila не отвечает за недоступность Сервисов, задержку или неисполнение, вызванные событиями вне ее разумного контроля.") },
      ],
    },
    {
      title: b("Indemnification", "التعويض", "Возмещение"),
      blocks: [
        { p: b("You agree to indemnify Sila against any damages, liabilities, costs, claims and expenses arising out of your breach of these GT&C or your misuse of the Services.", "توافقون على تعويض صلة عن أي أضرار أو التزامات أو تكاليف أو مطالبات أو نفقات تنشأ عن إخلالكم بهذه الشروط أو إساءتكم استخدام الخدمات.", "Вы обязуетесь возместить Sila любой ущерб, обязательства, расходы, требования и издержки, возникшие из нарушения вами настоящих ОУ или злоупотребления Сервисами.") },
      ],
    },
    {
      title: b("Personal data protection", "حماية البيانات الشخصية", "Защита персональных данных"),
      blocks: [
        { p: b("Sila processes personal data in accordance with the [Privacy policy](/privacy/) and the data protection law that applies to it.", "تعالج صلة البيانات الشخصية وفقاً [لسياسة الخصوصية](/privacy/) ولقانون حماية البيانات المنطبق عليها.", "Sila обрабатывает персональные данные в соответствии с [Политикой конфиденциальности](/privacy/) и применимым к ней законодательством о защите данных.") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, Sila processes personal data on behalf of the organisations that submit and release it, which are responsible for having a lawful basis to do so.", "تعمل صلة متحكماً في البيانات بالنسبة لبيانات الحساب والدخول والأمان والتدقيق. أما المحتوى المرفوع، فتعالج صلة ما فيه من بيانات شخصية نيابة عن الجهات التي تقدّمه وتفرج عنه، وهي المسؤولة عن وجود أساس قانوني لذلك.", "В отношении данных учетной записи, входа, безопасности и аудита Sila выступает оператором. В отношении загруженного контента Sila обрабатывает персональные данные по поручению организаций, которые его представляют и открывают и которые отвечают за наличие законного основания для этого.") },
      ],
    },
    {
      title: b("Suspension and termination", "التعليق والإنهاء", "Приостановление и прекращение"),
      blocks: [
        { p: b("Sila may limit, suspend or end a user's or an organisation's access to the Services if:", "يجوز لصلة تقييد وصول المستخدم أو الجهة إلى الخدمات أو تعليقه أو إنهاؤه إذا:", "Sila может ограничить, приостановить или прекратить доступ пользователя или организации к Сервисам, если:") },
        { ul: [
          b("it is necessary to prevent harm to the Services, their users or any system;", "كان ذلك لازماً لمنع الضرر بالخدمات أو بمستخدميها أو بأي نظام؛", "это необходимо для предотвращения вреда Сервисам, их пользователям или какой-либо системе;"),
          b("the user attempts to access or use the Services without authorisation, including any attempt to reach data of other users;", "حاول المستخدم الوصول إلى الخدمات أو استخدامها دون تصريح، بما في ذلك أي محاولة للوصول إلى بيانات المستخدمين الآخرين؛", "пользователь пытается получить доступ к Сервисам или использовать их без разрешения, включая любую попытку добраться до данных других пользователей;"),
          b("the user uses the Services contrary to their purpose or to the law;", "استخدم المستخدم الخدمات بما يخالف الغرض منها أو القانون؛", "пользователь использует Сервисы вопреки их назначению или закону;"),
          b("the user breaches these GT&C.", "أخلّ المستخدم بهذه الشروط.", "пользователь нарушает настоящие ОУ."),
        ] },
        { p: b("You may stop using the Services at any time, and an organisation's administrator may close its workspace. Records that must be kept are kept for the periods set out in the Privacy policy.", "يمكنكم التوقف عن استخدام الخدمات في أي وقت، ويمكن لمسؤول الجهة إغلاق مساحة عملها. وتُحفظ السجلات الواجب حفظها للمدد الواردة في سياسة الخصوصية.", "Вы можете прекратить пользоваться Сервисами в любое время, а администратор организации может закрыть ее рабочее пространство. Записи, которые необходимо хранить, хранятся в течение сроков, указанных в Политике конфиденциальности.") },
      ],
    },
    {
      title: b("Severability", "استقلالية البنود", "Делимость положений"),
      blocks: [
        { p: b("If any provision of these GT&C is void, invalid or unenforceable, the remaining provisions remain in full force and effect.", "إذا كان أي بند من هذه الشروط باطلاً أو غير صحيح أو غير قابل للتنفيذ، تبقى البنود الأخرى سارية ونافذة بالكامل.", "Если какое-либо положение настоящих ОУ ничтожно, недействительно или неисполнимо, остальные положения сохраняют полную силу.") },
      ],
    },
    {
      title: b("Assignment", "التنازل", "Уступка"),
      blocks: [
        { p: b("Sila may assign or transfer its rights and obligations under these GT&C, and subcontract their performance. You may not assign or transfer your rights or obligations under these GT&C without Sila's written consent.", "يجوز لصلة التنازل عن حقوقها والتزاماتها بموجب هذه الشروط أو نقلها، والتعاقد من الباطن على أدائها. ولا يجوز لكم التنازل عن حقوقكم أو التزاماتكم بموجب هذه الشروط أو نقلها دون موافقة صلة الكتابية.", "Sila может уступить или передать свои права и обязанности по настоящим ОУ и поручить их исполнение субподрядчикам. Вы не вправе уступать или передавать свои права или обязанности по настоящим ОУ без письменного согласия Sila.") },
      ],
    },
    {
      title: b("Amendments", "التعديلات", "Изменения"),
      blocks: [
        { p: b("Sila may amend these GT&C. Unless stated otherwise, amended GT&C take effect 30 days after they are published on the Sila website, and Sila notifies users of material changes in the Services or by e-mail. Continuing to use the Services after that date means accepting the amended GT&C.", "يجوز لصلة تعديل هذه الشروط. وما لم يُنص على خلاف ذلك، تسري الشروط المعدّلة بعد 30 يوماً من نشرها على موقع صلة، وتُشعر صلة المستخدمين بالتعديلات الجوهرية داخل الخدمات أو بالبريد الإلكتروني. واستمراركم في استخدام الخدمات بعد ذلك التاريخ قبول للشروط المعدّلة.", "Sila может изменять настоящие ОУ. Если не указано иное, измененные ОУ вступают в силу через 30 дней после их публикации на сайте Sila, и Sila уведомляет пользователей о существенных изменениях в Сервисах или по электронной почте. Продолжение использования Сервисов после этой даты означает принятие измененных ОУ.") },
      ],
    },
    {
      title: b("Governing law and jurisdiction", "القانون الواجب التطبيق والاختصاص القضائي", "Применимое право и подсудность"),
      blocks: [
        { p: b("These GT&C are governed by and interpreted under the laws of the State of Kuwait.", "تخضع هذه الشروط لقوانين دولة الكويت وتُفسَّر وفقاً لها.", "Настоящие ОУ регулируются и толкуются в соответствии с законодательством Государства Кувейт.") },
        { p: b("The courts of the State of Kuwait have exclusive jurisdiction over any dispute arising out of or in connection with these GT&C, including their breach, termination or validity.", "تختص محاكم دولة الكويت حصراً بالنظر في أي نزاع ينشأ عن هذه الشروط أو يتصل بها، بما في ذلك الإخلال بها أو إنهاؤها أو صحتها.", "Суды Государства Кувейт обладают исключительной юрисдикцией в отношении любого спора, возникающего из настоящих ОУ или в связи с ними, включая их нарушение, прекращение или действительность.") },
      ],
    },
    {
      title: b("Disclaimers", "إخلاءات المسؤولية", "Оговорки"),
      blocks: [
        { p: b("Nothing in these GT&C or in the Services is legal advice, or advice of any other kind.", "لا يُعد أي شيء في هذه الشروط أو في الخدمات استشارة قانونية أو استشارة من أي نوع آخر.", "Ничто в настоящих ОУ или в Сервисах не является юридической или иной консультацией.") },
        { p: b("The Services may include links to other websites, provided for convenience. They do not imply that Sila endorses those websites, and Sila is not responsible for their content.", "قد تتضمن الخدمات روابط لمواقع أخرى تُقدَّم للتيسير، ولا تعني أن صلة تؤيد تلك المواقع، ولا تتحمل صلة مسؤولية محتواها.", "Сервисы могут содержать ссылки на другие сайты для удобства. Они не означают, что Sila одобряет эти сайты, и Sila не отвечает за их содержание.") },
        { p: b("For questions about these GT&C, contact us at {email}.", "للاستفسار عن هذه الشروط راسلونا على {email}.", "С вопросами о настоящих ОУ пишите нам по адресу {email}.") },
      ],
    },
  ],
};
