import type { Bi } from "./i18n";

// Sila's privacy policy and general terms and conditions, in the structure trade-document platforms use (numbered
// sections and clauses, defined terms, retention per kind of data), written from what Sila does. Read by /privacy/ and
// /terms/. In the text, [label](href) is a link and {email} is Sila's contact address.

const b = (en: string, ar: string): Bi => ({ en, ar });

/** A paragraph (`p`), a list (`ul`), a sub-heading (`h`) or defined terms (`dl`). */
export type LegalBlock = { p: Bi } | { ul: Bi[] } | { h: Bi } | { dl: [Bi, Bi][] };
export type LegalSection = { title: Bi; blocks: LegalBlock[] };
/** `clauses`: each paragraph is numbered (1.1, 1.2); otherwise only the sub-headings are. */
export type LegalDoc = { title: Bi; effective: Bi; clauses: boolean; sections: LegalSection[] };

export const EFFECTIVE = b("Effective date: 5 October 2026", "تاريخ السريان: 5 أكتوبر 2026");

export const PRIVACY: LegalDoc = {
  title: b("Privacy policy", "سياسة الخصوصية"),
  effective: EFFECTIVE,
  clauses: false,
  sections: [
    {
      title: b("General", "أحكام عامة"),
      blocks: [
        { p: b("Sila (\"Sila\", \"we\", \"us\" or \"our\") operates the Services defined in the [General terms and conditions](/terms/): the Sila website, the Sila platform, request links, the public verification page and Sila's interfaces for other systems. This Privacy policy explains how we collect, use, disclose and protect personal data when you use the Services, and the choices you have.",
          "تدير صلة (\"صلة\" أو \"نحن\") الخدمات المعرّفة في [الشروط والأحكام العامة](/terms/): موقع صلة، ومنصة صلة، وروابط الطلب، وصفحة التحقق العامة، وواجهات صلة للأنظمة الأخرى. وتوضح سياسة الخصوصية هذه كيف نجمع البيانات الشخصية ونستخدمها ونفصح عنها ونحميها عند استخدامكم للخدمات، والخيارات المتاحة لكم.") },
        { p: b("By using the Services you agree to the collection and use of information in accordance with this Policy. Terms not defined in this Policy have the meaning given to them in the General terms and conditions.",
          "باستخدامكم للخدمات فإنكم توافقون على جمع المعلومات واستخدامها وفقاً لهذه السياسة. وللمصطلحات غير المعرّفة في هذه السياسة المعنى الوارد لها في الشروط والأحكام العامة.") },
      ],
    },
    {
      title: b("Definitions", "التعريفات"),
      blocks: [
        { dl: [
          [b("Personal data", "البيانات الشخصية"), b("Information about an identified or identifiable natural person.", "أي معلومات تتعلق بشخص طبيعي محدد أو يمكن تحديده.")],
          [b("Data controller", "المتحكم في البيانات"), b("The person or body that decides the purposes and means of processing personal data.", "الشخص أو الجهة التي تحدد أغراض معالجة البيانات الشخصية ووسائلها.")],
          [b("Data processor, service provider", "معالج البيانات، مزوّد الخدمة"), b("A person or body that processes personal data on behalf of a data controller.", "الشخص أو الجهة التي تعالج البيانات الشخصية نيابة عن المتحكم فيها.")],
          [b("Uploaded content", "المحتوى المرفوع"), b("Documents, data entered into forms, messages and any other content submitted to the Services.", "المستندات والبيانات المدخلة في النماذج والرسائل وأي محتوى آخر يُقدَّم إلى الخدمات.")],
          [b("Usage data", "بيانات الاستخدام"), b("Information on how the Services are accessed and used, collected automatically.", "معلومات عن كيفية الوصول إلى الخدمات واستخدامها، تُجمع تلقائياً.")],
          [b("Security and audit data", "بيانات الأمان والتدقيق"), b("Information recorded to secure the Services and to keep the record of each shipment file, such as sign-ins, IP addresses, signatures and the actions taken.", "المعلومات المسجلة لحماية الخدمات وحفظ سجل كل ملف شحن، مثل عمليات الدخول وعناوين IP والتوقيعات والإجراءات المتخذة.")],
          [b("Ledger", "السجل الموثّق"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public blockchain.", "سجل صلة للإجراءات الذي يكشف أي عبث به، وتُثبَّت بصماته على سلسلة كتل عامة.")],
          [b("User, you", "المستخدم، أنتم"), b("The natural person using the Services, or whose personal data is processed through them.", "الشخص الطبيعي الذي يستخدم الخدمات أو تُعالج بياناته الشخصية من خلالها.")],
        ] },
      ],
    },
    {
      title: b("Information we collect", "المعلومات التي نجمعها"),
      blocks: [
        { h: b("Data controller and data processor", "المتحكم في البيانات ومعالجها") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, the organisation that submits it, and the importer that releases it to other parties on a shipment file, decide what is processed and for whom; Sila processes that content on their behalf to provide the Services. For questions about a specific case, contact us at {email}.",
          "تعمل صلة متحكماً في البيانات بالنسبة لبيانات الحساب والدخول والأمان والتدقيق. أما المحتوى المرفوع، فالجهة التي تقدّمه، والمستورد الذي يفرج عنه لأطراف ملف الشحن الآخرين، هم من يحددون ما يُعالج ولمن، وتعالجه صلة نيابة عنهم لتقديم الخدمات. وللاستفسار عن حالة محددة راسلونا على {email}.") },
        { h: b("Personal data", "البيانات الشخصية") },
        { p: b("While you use the Services we, or the administrator of your organisation's workspace, may ask for personal data that identifies or contacts you, including:", "قد نطلب منكم، أو يطلب منكم مسؤول مساحة عمل جهتكم، أثناء استخدام الخدمات بيانات شخصية تعرّف بكم أو تتيح التواصل معكم، منها:") },
        { ul: [
          b("name, position and role in your organisation;", "الاسم والمنصب والدور في جهتكم؛"),
          b("business e-mail address and phone number;", "البريد الإلكتروني للعمل ورقم الهاتف؛"),
          b("for verifying an organisation: its commercial registration, licences and authorised signatories;", "للتحقق من الجهة: سجلها التجاري وتراخيصها والمفوضون بالتوقيع عنها؛"),
          b("IP address and browser details, for security.", "عنوان IP وبيانات المتصفح، لأغراض الأمان."),
        ] },
        { p: b("Your e-mail address is used to notify you of events on the shipment files you are part of, such as a document waiting for you or a request link. Your name and role are shown to the other people working on those files and are recorded in each file's audit trail; this cannot be withdrawn while the record exists, because the record depends on it. We send marketing e-mail only if you opt in, and you may opt out at any time.",
          "يُستخدم بريدكم الإلكتروني لإشعاركم بالأحداث في ملفات الشحن التي أنتم طرف فيها، مثل مستند ينتظركم أو رابط طلب. ويظهر اسمكم ودوركم لبقية العاملين على تلك الملفات ويُسجَّلان في سجل تدقيق كل ملف، ولا يمكن سحبهما ما دام السجل قائماً لأنه يعتمد عليهما. ولا نرسل رسائل تسويقية إلا إذا اشتركتم فيها، ويمكنكم إلغاء الاشتراك في أي وقت.") },
        { h: b("Uploaded content", "المحتوى المرفوع") },
        { p: b("Commercial and transport documents (such as invoices, packing lists, certificates, bills of lading, permits and letters of credit), data entered into forms, goods lines and messages. Uploaded content may contain personal data of other people, such as signatories and contact persons. It is processed in accordance with the General terms and conditions.",
          "المستندات التجارية ومستندات النقل (مثل الفواتير وقوائم التعبئة والشهادات وسندات الشحن والتصاريح والاعتمادات المستندية)، والبيانات المدخلة في النماذج، وبنود البضائع، والرسائل. وقد يتضمن المحتوى المرفوع بيانات شخصية لأشخاص آخرين، كالمفوضين بالتوقيع وجهات الاتصال. ويُعالج وفقاً للشروط والأحكام العامة.") },
        { h: b("Usage data", "بيانات الاستخدام") },
        { p: b("Pages visited, the time and date of a visit, browser type and version, and diagnostic data from server logs. Usage data is used in aggregated or pseudonymised form to operate and improve the Services. Sila uses no third-party analytics or advertising trackers.",
          "الصفحات التي تزورها ووقت الزيارة وتاريخها ونوع المتصفح وإصداره وبيانات التشخيص من سجلات الخوادم. وتُستخدم بيانات الاستخدام بصورة مجمّعة أو مستعارة لتشغيل الخدمات وتحسينها. ولا تستخدم صلة أدوات تحليل أو تتبع إعلاني من أطراف أخرى.") },
        { h: b("Security and audit data", "بيانات الأمان والتدقيق") },
        { p: b("Username, IP address, time, the action taken, the document concerned and its fingerprint, and the evidence of each signature (the method used, such as a passkey or a one-time code). This data is kept in the ledger.",
          "اسم المستخدم وعنوان IP والوقت والإجراء المتخذ والمستند المعني وبصمته، ودليل كل توقيع (الطريقة المستخدمة، كمفتاح المرور أو الرمز لمرة واحدة). وتُحفظ هذه البيانات في السجل الموثّق.") },
      ],
    },
    {
      title: b("How we use data", "كيف نستخدم البيانات"),
      blocks: [
        { p: b("Sila uses the data it collects to:", "تستخدم صلة البيانات التي تجمعها من أجل:") },
        { ul: [
          b("provide and maintain the Services, including shipment files, checks, notifications and request links;", "تقديم الخدمات والمحافظة عليها، بما في ذلك ملفات الشحن والفحوص والإشعارات وروابط الطلب؛"),
          b("read uploaded documents into fields for the sender to confirm (section 6);", "قراءة المستندات المرفوعة إلى حقول يؤكدها المرسل (البند 6)؛"),
          b("verify organisations, and screen the parties on a file against public sanctions lists and registries;", "التحقق من الجهات، وفحص أطراف الملف مقابل قوائم العقوبات والسجلات العامة؛"),
          b("keep a complete, tamper-evident record of each shipment file;", "حفظ سجل كامل يكشف أي عبث لكل ملف شحن؛"),
          b("provide support;", "تقديم الدعم؛"),
          b("detect, prevent and address security and technical issues;", "اكتشاف المشكلات الأمنية والتقنية ومنعها ومعالجتها؛"),
          b("comply with legal obligations;", "الوفاء بالالتزامات القانونية؛"),
          b("produce anonymised, aggregated statistics.", "إعداد إحصاءات مجمّعة ومجهّلة الهوية."),
        ] },
        { p: b("Sila does not rent, sell, trade or lease personal data or uploaded content.", "لا تؤجر صلة البيانات الشخصية أو المحتوى المرفوع ولا تبيعه ولا تتاجر به.") },
      ],
    },
    {
      title: b("Legal basis for processing", "الأساس القانوني للمعالجة"),
      blocks: [
        { p: b("Sila processes personal data because:", "تعالج صلة البيانات الشخصية للأسباب التالية:") },
        { ul: [
          b("it is necessary to perform our agreement with you or your organisation;", "لأنها لازمة لتنفيذ اتفاقنا معكم أو مع جهتكم؛"),
          b("it is necessary to comply with the law, such as the duty to keep trade and customs records;", "لأنها لازمة للامتثال للقانون، كواجب حفظ السجلات التجارية والجمركية؛"),
          b("it is in our legitimate interest to secure the Services and keep an accurate record, and that interest is not overridden by your rights;", "لأن لنا مصلحة مشروعة في حماية الخدمات وحفظ سجل دقيق، ولا تتقدم عليها حقوقكم؛"),
          b("you have given your consent, which you may withdraw at any time.", "لأنكم أعطيتم موافقتكم، ويمكنكم سحبها في أي وقت."),
        ] },
      ],
    },
    {
      title: b("Automated reading of documents", "القراءة الآلية للمستندات"),
      blocks: [
        { p: b("Sila may use an automated reading service to read an uploaded document into fields. The result is shown to the sender, who confirms or corrects any field read with low confidence before it is used. Content sent to the reading service is used only for that reading, not to train models.",
          "قد تستخدم صلة خدمة قراءة آلية لقراءة المستند المرفوع إلى حقول. وتُعرض النتيجة على المرسل، فيؤكد أو يصحح أي حقل قُرئ بثقة منخفضة قبل استخدامه. ولا يُستخدم المحتوى المرسل إلى خدمة القراءة إلا لتلك القراءة، ولا يُستخدم لتدريب النماذج.") },
        { p: b("Every check, flag and suggestion in Sila is a fixed rule applied to codes and confirmed fields. Sila makes no decision about a person with legal or similarly significant effect by automated means: decisions on a shipment are made by the customs authority, government agencies, banks and carriers in their own systems.",
          "كل فحص وتنبيه واقتراح في صلة قاعدة ثابتة تُطبَّق على الرموز والحقول المؤكدة. ولا تتخذ صلة بوسائل آلية أي قرار بشأن شخص يترتب عليه أثر قانوني أو أثر مماثل في أهميته، فالقرارات المتعلقة بالشحنة تتخذها الجمارك والجهات الحكومية والبنوك والناقلون في أنظمتهم.") },
      ],
    },
    {
      title: b("Google API Services", "خدمات Google API"),
      blocks: [
        { p: b("Sila sends its e-mail, such as notifications and request links, from its own Google account through the Gmail API, with permission to send e-mail only. Sila does not request access to its users' Google accounts, and does not read, store or use the contents of any Gmail mailbox.",
          "ترسل صلة بريدها، كالإشعارات وروابط الطلب، من حساب Google الخاص بها عبر واجهة Gmail البرمجية، بإذن إرسال البريد فقط. ولا تطلب صلة الوصول إلى حسابات Google الخاصة بمستخدميها، ولا تقرأ محتوى أي صندوق بريد في Gmail ولا تخزنه ولا تستخدمه.") },
        { p: b("Sila's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.",
          "يلتزم استخدام صلة للمعلومات الواردة من واجهات Google البرمجية ونقلها [بسياسة بيانات المستخدمين لخدمات Google API](https://developers.google.com/terms/api-services-user-data-policy)، بما في ذلك متطلبات الاستخدام المحدود.") },
      ],
    },
    {
      title: b("Data retention", "الاحتفاظ بالبيانات"),
      blocks: [
        { h: b("Personal data", "البيانات الشخصية") },
        { p: b("Personal data is kept while your account is open, and deleted within 30 days after the account is closed or after a valid request for deletion, except where it forms part of a record that must be kept (below). Copies in backups are deleted as those backups expire in their normal cycle.",
          "تُحفظ البيانات الشخصية ما دام حسابكم مفتوحاً، وتُحذف خلال 30 يوماً من إغلاق الحساب أو من تقديم طلب حذف صحيح، إلا إذا كانت جزءاً من سجل يجب حفظه (كما يلي). وتُحذف النسخ الموجودة في النسخ الاحتياطية عند انتهاء صلاحيتها في دورتها المعتادة.") },
        { h: b("Uploaded content", "المحتوى المرفوع") },
        { p: b("Uploaded content follows the life of the shipment file it belongs to, not the life of the account that uploaded it. It is kept while the file is in use and afterwards for the period that trade and customs records must be kept under applicable law, then deleted.",
          "يتبع المحتوى المرفوع عمر ملف الشحن الذي ينتمي إليه، لا عمر الحساب الذي رفعه. ويُحفظ ما دام الملف قيد الاستخدام، ثم طوال المدة التي يوجب القانون المعمول به حفظ السجلات التجارية والجمركية خلالها، ثم يُحذف.") },
        { h: b("Usage data", "بيانات الاستخدام") },
        { p: b("Usage data is kept for one year after it is collected.", "تُحفظ بيانات الاستخدام لمدة سنة واحدة من تاريخ جمعها.") },
        { h: b("Security and audit data", "بيانات الأمان والتدقيق") },
        { p: b("Security and audit data follows the record it belongs to: the account, or the shipment file. The fingerprints anchored to a public blockchain are permanent and cannot be removed; they contain no personal data and no uploaded content.",
          "تتبع بيانات الأمان والتدقيق السجل الذي تنتمي إليه: الحساب أو ملف الشحن. أما البصمات المثبّتة على سلسلة الكتل العامة فدائمة ولا يمكن إزالتها، ولا تتضمن أي بيانات شخصية أو محتوى مرفوع.") },
        { h: b("Aggregated data", "البيانات المجمّعة") },
        { p: b("Anonymised, aggregated data that cannot identify an organisation or a person may be kept indefinitely.", "يجوز الاحتفاظ دون حد زمني بالبيانات المجمّعة المجهّلة التي لا يمكن أن تحدد جهة أو شخصاً.") },
      ],
    },
    {
      title: b("Transfer of data", "نقل البيانات"),
      blocks: [
        { p: b("Sila takes all steps reasonably necessary to ensure that data is treated securely and in accordance with this Policy. Data, including personal data, may be processed and stored on servers outside your country, including in the European Union, by Sila's service providers, under safeguards that protect it. Where the law requires an organisation's data to be held in a particular country, Sila agrees that with the organisation in writing.",
          "تتخذ صلة جميع الخطوات اللازمة بشكل معقول لضمان التعامل مع البيانات بأمان ووفقاً لهذه السياسة. وقد تُعالج البيانات، بما فيها البيانات الشخصية، وتُخزن على خوادم خارج بلدكم، بما في ذلك في الاتحاد الأوروبي، لدى مزودي خدمات صلة وبضمانات تحميها. وحيث يوجب القانون حفظ بيانات جهة ما في بلد معين، تتفق صلة على ذلك مع الجهة كتابةً.") },
      ],
    },
    {
      title: b("Disclosure of data", "الإفصاح عن البيانات"),
      blocks: [
        { h: b("Within the Services", "داخل الخدمات") },
        { p: b("Each organisation sees only the shipment files it is part of, and on each file only the documents the importer releases to it. The customs authority and approving agencies see a file only when it is shared with them. A bank sees only what the importer shares with it through its exchange space, until that space closes. The public verification page confirms whether a document presented to it matches Sila's record; it does not reveal any document that is not presented to it.",
          "لا ترى كل جهة إلا ملفات الشحن التي هي طرف فيها، ولا ترى في كل ملف إلا المستندات التي يفرج عنها المستورد لها. ولا ترى الجمارك والجهات المعتمِدة الملف إلا إذا شورك معها. ولا يرى البنك إلا ما يشاركه المستورد معه عبر مساحة التبادل حتى تُغلق. وتؤكد صفحة التحقق العامة ما إذا كان المستند المقدَّم إليها مطابقاً لسجل صلة، ولا تكشف أي مستند لم يُقدَّم إليها.") },
        { h: b("Business transaction", "الصفقات التجارية") },
        { p: b("If Sila is involved in a merger, acquisition or sale of assets, data may be transferred. We will give notice before data is transferred and becomes subject to a different privacy policy.",
          "إذا كانت صلة طرفاً في اندماج أو استحواذ أو بيع أصول، فقد تُنقل البيانات. وسنُشعركم قبل نقلها وقبل أن تخضع لسياسة خصوصية مختلفة.") },
        { h: b("Legal requirements", "المتطلبات القانونية") },
        { p: b("Sila may disclose data where required by law or in response to a valid request from a court or a public authority, or in the good-faith belief that disclosure is necessary to:",
          "يجوز لصلة الإفصاح عن البيانات حيث يوجب القانون ذلك، أو استجابة لطلب صحيح من محكمة أو جهة عامة، أو إذا اعتقدت بحسن نية أن الإفصاح ضروري من أجل:") },
        { ul: [
          b("comply with a legal obligation;", "الامتثال لالتزام قانوني؛"),
          b("protect and defend the rights or property of Sila;", "حماية حقوق صلة أو ممتلكاتها والدفاع عنها؛"),
          b("prevent or investigate possible wrongdoing in connection with the Services;", "منع أي مخالفة محتملة تتصل بالخدمات أو التحقيق فيها؛"),
          b("protect the safety of users of the Services or the public.", "حماية سلامة مستخدمي الخدمات أو الجمهور."),
        ] },
      ],
    },
    {
      title: b("Service providers", "مزودو الخدمات"),
      blocks: [
        { p: b("Sila engages service providers to deliver the Services: cloud hosting, database and file storage; e-mail delivery; automated document reading; a public blockchain network, to which only fingerprints are written; and public registries and sanctions lists, against which the names of organisations are checked. Service providers have access to data only to perform these tasks on Sila's behalf, and are obliged not to disclose or use it for any other purpose.",
          "تستعين صلة بمزودي خدمات لتقديم الخدمات: الاستضافة السحابية وقاعدة البيانات وتخزين الملفات؛ وإرسال البريد الإلكتروني؛ والقراءة الآلية للمستندات؛ وشبكة سلسلة كتل عامة لا يُكتب عليها إلا البصمات؛ والسجلات العامة وقوائم العقوبات التي تُفحص أسماء الجهات مقابلها. ولا يصل مزودو الخدمات إلى البيانات إلا لأداء هذه المهام نيابة عن صلة، ويلتزمون بعدم الإفصاح عنها أو استخدامها لأي غرض آخر.") },
      ],
    },
    {
      title: b("Cookies and \"Do not track\"", "ملفات تعريف الارتباط وخاصية \"عدم التتبع\""),
      blocks: [
        { p: b("Sila uses only the cookies the Services need: to keep you signed in securely and to remember your language. It uses no advertising or analytics cookies. Because Sila does not track users across other websites, it does not respond to \"Do not track\" signals.",
          "لا تستخدم صلة إلا ملفات تعريف الارتباط التي تحتاجها الخدمات: لإبقائكم مسجّلين للدخول بأمان ولتذكّر لغتكم، ولا تستخدم ملفات إعلانية أو تحليلية. ولأن صلة لا تتتبع المستخدمين عبر المواقع الأخرى، فإنها لا تستجيب لإشارات \"عدم التتبع\".") },
      ],
    },
    {
      title: b("Security", "الأمان"),
      blocks: [
        { p: b("Data is encrypted in transit; access follows each person's role; Sila's staff and customs officers sign in with a second factor; consequential acts are signed; and every action is recorded in the ledger. No method of transmission or storage is completely secure, and Sila cannot guarantee absolute security. [How Sila keeps records secure](/platform/security/).",
          "تُشفَّر البيانات أثناء نقلها، ويتبع الوصول دور كل شخص، ويسجّل موظفو صلة وموظفو الجمارك دخولهم بعامل تحقق ثانٍ، وتُوقَّع الإجراءات المهمة، ويُسجَّل كل إجراء في السجل الموثّق. ولا توجد وسيلة نقل أو تخزين آمنة تماماً، ولا تستطيع صلة ضمان الأمان المطلق. [كيف تحمي صلة السجلات](/platform/security/).") },
      ],
    },
    {
      title: b("Your rights", "حقوقكم"),
      blocks: [
        { p: b("Subject to applicable law, you have the right to:", "مع مراعاة القانون المعمول به، يحق لكم:") },
        { ul: [
          b("access the personal data Sila holds about you;", "الاطلاع على بياناتكم الشخصية التي تحتفظ بها صلة؛"),
          b("have inaccurate or incomplete personal data rectified;", "تصحيح بياناتكم الشخصية غير الدقيقة أو غير المكتملة؛"),
          b("have your personal data deleted, except where it forms part of a record Sila must keep;", "حذف بياناتكم الشخصية، إلا إذا كانت جزءاً من سجل يجب على صلة حفظه؛"),
          b("object to, or ask us to restrict, the processing of your personal data;", "الاعتراض على معالجة بياناتكم الشخصية أو طلب تقييدها؛"),
          b("receive your personal data in a structured, commonly used, machine-readable format;", "الحصول على بياناتكم الشخصية بصيغة منظمة وشائعة الاستخدام وقابلة للقراءة آلياً؛"),
          b("withdraw your consent at any time, where processing relies on it;", "سحب موافقتكم في أي وقت، حيث تعتمد المعالجة عليها؛"),
          b("complain to the data protection authority where you live.", "تقديم شكوى إلى جهة حماية البيانات في بلدكم."),
        ] },
        { p: b("Many details can be corrected in your account settings, or by your organisation's administrator. For anything else, contact us at {email}. We may ask you to verify your identity before responding.",
          "يمكن تصحيح كثير من البيانات من إعدادات حسابكم أو عن طريق مسؤول جهتكم. ولأي طلب آخر راسلونا على {email}. وقد نطلب منكم التحقق من هويتكم قبل الرد.") },
      ],
    },
    {
      title: b("Links to other sites", "روابط المواقع الأخرى"),
      blocks: [
        { p: b("The Services may contain links to sites that Sila does not operate. Sila has no control over, and assumes no responsibility for, the content, privacy policies or practices of any third-party site. We advise you to review the privacy policy of every site you visit.",
          "قد تتضمن الخدمات روابط لمواقع لا تديرها صلة. ولا سيطرة لصلة على محتوى أي موقع لطرف آخر أو سياسات الخصوصية فيه أو ممارساته، ولا تتحمل أي مسؤولية عنها. وننصحكم بمراجعة سياسة الخصوصية لكل موقع تزورونه.") },
      ],
    },
    {
      title: b("Children's privacy", "خصوصية الأطفال"),
      blocks: [
        { p: b("The Services are for organisations and are not addressed to anyone under the age of 18. Sila does not knowingly collect personal data from anyone under 18; if we learn that we have, we delete it.",
          "الخدمات موجهة للجهات وليست موجهة لمن هم دون الثامنة عشرة. ولا تجمع صلة عن علم بيانات شخصية لمن هم دون الثامنة عشرة، وإن علمنا بذلك حذفناها.") },
      ],
    },
    {
      title: b("Changes to this Policy", "تعديل هذه السياسة"),
      blocks: [
        { p: b("Sila may update this Policy from time to time. We will notify you of a material change, by e-mail or in the Services, at least 30 days before it takes effect, and the effective date above will change.",
          "يجوز لصلة تحديث هذه السياسة من وقت لآخر. وسنُشعركم بأي تعديل جوهري، بالبريد الإلكتروني أو داخل الخدمات، قبل 30 يوماً على الأقل من سريانه، ويتغير تاريخ السريان أعلاه.") },
      ],
    },
    {
      title: b("Contact us", "تواصلوا معنا"),
      blocks: [
        { p: b("For questions about this Policy or your personal data, contact us at {email}.", "للاستفسار عن هذه السياسة أو عن بياناتكم الشخصية، راسلونا على {email}.") },
      ],
    },
  ],
};

export const TERMS: LegalDoc = {
  title: b("General terms and conditions", "الشروط والأحكام العامة"),
  effective: EFFECTIVE,
  clauses: true,
  sections: [
    {
      title: b("Agreement", "الاتفاق"),
      blocks: [
        { p: b("The Sila services (the \"Services\") are offered by Sila (\"Sila\", \"we\", \"us\" or \"our\").", "تقدّم صلة (\"صلة\" أو \"نحن\") خدمات صلة (\"الخدمات\").") },
        { p: b("By using the Services you enter into an agreement with Sila. These General terms and conditions (\"GT&C\"), together with the notices in the Services, the [Privacy policy](/privacy/) and any separate written agreement between Sila and your organisation, form the entire agreement between you and Sila on your use of the Services. Where a separate written agreement conflicts with these GT&C, the separate agreement prevails.",
          "باستخدامكم للخدمات فإنكم تدخلون في اتفاق مع صلة. وتشكّل هذه الشروط والأحكام العامة (\"الشروط\")، مع الإشعارات الواردة في الخدمات و[سياسة الخصوصية](/privacy/) وأي اتفاق مكتوب منفصل بين صلة وجهتكم، الاتفاق الكامل بينكم وبين صلة بشأن استخدامكم للخدمات. وإذا تعارض اتفاق مكتوب منفصل مع هذه الشروط، يُقدَّم الاتفاق المنفصل.") },
        { p: b("\"Services\" means:", "يُقصد بـ\"الخدمات\":") },
        { ul: [
          b("the Sila website;", "موقع صلة؛"),
          b("the Sila platform and its workspaces;", "منصة صلة ومساحات العمل فيها؛"),
          b("request links and exchange spaces;", "روابط الطلب ومساحات التبادل؛"),
          b("the public verification page;", "صفحة التحقق العامة؛"),
          b("Sila's application programming interfaces, including those for electronic bills of lading;", "الواجهات البرمجية لصلة، بما فيها واجهات سندات الشحن الإلكترونية؛"),
          b("the ledger, and the anchoring of its fingerprints to a public blockchain;", "السجل الموثّق، وتثبيت بصماته على سلسلة كتل عامة؛"),
          b("sandbox, demonstration and workflow simulation environments.", "بيئات التجربة والعرض ومحاكاة سير العمل."),
        ] },
        { p: b("The Services are for organisations: businesses, public bodies and the people who work for them. They are not available to anyone under the age of 18 or anyone who lacks legal capacity to contract.",
          "الخدمات موجهة للجهات: الشركات والجهات العامة والعاملين فيها. ولا تتاح لمن هم دون الثامنة عشرة أو لمن لا يتمتع بالأهلية القانونية للتعاقد.") },
        { p: b("If you accept these GT&C on behalf of an organisation, you warrant that you have the authority to bind it. You must not use the Services if you do not agree with these GT&C.",
          "إذا قبلتم هذه الشروط نيابة عن جهة، فإنكم تضمنون أن لديكم صلاحية إلزامها. ولا يجوز لكم استخدام الخدمات إذا لم توافقوا على هذه الشروط.") },
      ],
    },
    {
      title: b("Definitions", "التعريفات"),
      blocks: [
        { dl: [
          [b("Workspace", "مساحة العمل"), b("An organisation's place in the Services, where the people it adds work in the roles it gives them.", "مكان الجهة في الخدمات، حيث يعمل الأشخاص الذين تضيفهم بالأدوار التي تمنحها لهم.")],
          [b("Administrator", "المسؤول"), b("A user who manages an organisation's workspace: its people, their roles and its settings.", "مستخدم يدير مساحة عمل الجهة: الأشخاص فيها وأدوارهم وإعداداتها.")],
          [b("Shipment file", "ملف الشحنة"), b("The shared record of one shipment: its parties, its documents, the checks on them, its messages and every action taken on it.", "السجل المشترك لشحنة واحدة: أطرافها ومستنداتها والفحوص عليها ورسائلها وكل إجراء اتُّخذ فيها.")],
          [b("Release", "الإفراج"), b("The importer's act of making a document on its shipment file available to another party on that file.", "إتاحة المستورد مستنداً في ملف شحنته لطرف آخر في ذلك الملف.")],
          [b("Request link", "رابط الطلب"), b("A link e-mailed by Sila that lets a party without an account view what was shared with it and submit what was asked of it.", "رابط ترسله صلة بالبريد الإلكتروني يتيح لطرف ليس لديه حساب الاطلاع على ما شورك معه وتقديم ما طُلب منه.")],
          [b("Exchange space", "مساحة التبادل"), b("A request link an importer opens with its bank on one shipment file, for a limited period, to share documents both ways.", "رابط طلب يفتحه المستورد مع بنكه على ملف شحن واحد ولمدة محدودة، لتبادل المستندات في الاتجاهين.")],
          [b("Uploaded content", "المحتوى المرفوع"), b("Any content submitted to the Services, including documents, data entered into forms and messages.", "أي محتوى يُقدَّم إلى الخدمات، بما في ذلك المستندات والبيانات المدخلة في النماذج والرسائل.")],
          [b("Ledger", "السجل الموثّق"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public blockchain.", "سجل صلة للإجراءات الذي يكشف أي عبث به، وتُثبَّت بصماته على سلسلة كتل عامة.")],
          [b("Electronic bill of lading, eBL", "سند الشحن الإلكتروني"), b("A bill of lading issued, held and transferred as an electronic record in the Services or through an interoperable platform.", "سند شحن يُصدر ويُحمل ويُنقل كسجل إلكتروني في الخدمات أو عبر منصة متوافقة معها.")],
        ] },
      ],
    },
    {
      title: b("Accounts and credentials", "الحسابات وبيانات الدخول"),
      blocks: [
        { p: b("Each natural person must have their own account. You must not rent, sell, lend, transfer or share your credentials with anyone.", "يجب أن يكون لكل شخص طبيعي حسابه الخاص. ولا يجوز لكم تأجير بيانات دخولكم أو بيعها أو إعارتها أو نقلها أو مشاركتها مع أي شخص.") },
        { p: b("Your password, second factor, passkeys and any other credential are confidential. You must keep them so, and tell us at once if you believe they have been used by someone else.", "كلمة المرور وعامل التحقق الثاني ومفاتيح المرور وأي بيانات دخول أخرى سرية، وعليكم المحافظة على سريتها وإبلاغنا فوراً إذا اعتقدتم أن غيركم استخدمها.") },
        { p: b("Acts done under your account are attributed to you and to the organisation in whose workspace you act.", "تُنسب الإجراءات المتخذة من حسابكم إليكم وإلى الجهة التي تعملون في مساحة عملها.") },
        { p: b("Sila may verify the identity of organisations and persons, including commercial registrations, licences and authorised signatories, to provide the Services, comply with the law and keep the platform secure. Sila may repeat verification at intervals or when the details change, and shows each organisation's verification status to the other parties on its files.",
          "يجوز لصلة التحقق من هوية الجهات والأشخاص، بما في ذلك السجلات التجارية والتراخيص والمفوضون بالتوقيع، لتقديم الخدمات والامتثال للقانون وحماية المنصة. ويجوز لها إعادة التحقق على فترات أو عند تغيّر البيانات، وتعرض حالة التحقق من كل جهة لبقية الأطراف في ملفاتها.") },
        { p: b("Administrators decide who works in their organisation's workspace and in which role. Each organisation is responsible for the people it adds and for their compliance with these GT&C.", "يحدد المسؤولون من يعمل في مساحة عمل جهتهم وبأي دور. وكل جهة مسؤولة عن الأشخاص الذين تضيفهم وعن التزامهم بهذه الشروط.") },
        { p: b("You must not impersonate any person or organisation, create false identities or act through multiple entities to mislead.", "لا يجوز لكم انتحال صفة أي شخص أو جهة، أو إنشاء هويات مزيفة، أو العمل من خلال جهات متعددة بقصد التضليل.") },
      ],
    },
    {
      title: b("Request links and exchange spaces", "روابط الطلب ومساحات التبادل"),
      blocks: [
        { p: b("A request link lets the party it was sent to view what was shared with it and submit what was asked of it, without an account, until the request is done, closed or expires.", "يتيح رابط الطلب للطرف المرسل إليه الاطلاع على ما شورك معه وتقديم ما طُلب منه دون حساب، حتى يُنجز الطلب أو يُغلق أو تنتهي مدته.") },
        { p: b("Anyone who holds a request link can use it. Send a link only to the party it is meant for, and close it, or tell us, if it reaches anyone else.", "يستطيع كل من يحمل رابط الطلب استخدامه. فلا ترسلوا الرابط إلا للطرف المقصود، وأغلقوه أو أبلغونا إذا وصل إلى غيره.") },
        { p: b("An exchange space ends on its expiry date or when the importer closes it. Access to what was shared through it ends with it; what the bank was asked to provide and did not becomes the importer's to provide again.", "تنتهي مساحة التبادل في تاريخ انتهائها أو عندما يغلقها المستورد، وينتهي معها الوصول إلى ما شورك من خلالها، ويعود ما طُلب من البنك تقديمه ولم يقدّمه ليكون على المستورد تقديمه.") },
      ],
    },
    {
      title: b("Uploaded content", "المحتوى المرفوع"),
      blocks: [
        { p: b("Uploaded content belongs to you or to your organisation. Sila does not rent, sell, trade, lend, lease, publicly display or create derivative works of uploaded content, except as these GT&C provide or as agreed with you.", "المحتوى المرفوع ملك لكم أو لجهتكم. ولا تؤجر صلة المحتوى المرفوع ولا تبيعه ولا تتاجر به ولا تعيره ولا تعرضه علناً ولا تنشئ منه أعمالاً مشتقة، إلا وفق ما تنص عليه هذه الشروط أو ما يُتفق عليه معكم.") },
        { p: b("You warrant that, to the best of your knowledge, what you upload is accurate and genuine, that you have the right to upload it, including any personal data it contains, and that it does not infringe anyone's rights.", "تضمنون أن ما ترفعونه، حسب علمكم، صحيح وأصلي، وأن لديكم الحق في رفعه بما في ذلك أي بيانات شخصية يتضمنها، وأنه لا يتعدى على حقوق أحد.") },
        { p: b("You grant Sila a non-exclusive, royalty-free, worldwide licence to store, process, transmit, translate and display uploaded content as needed to provide the Services, in line with the releases, sharing and settings of the shipment file it belongs to. The licence ends when the content is deleted, subject to the retention set out in the Privacy policy.",
          "تمنحون صلة ترخيصاً غير حصري ومجانياً وعالمياً لتخزين المحتوى المرفوع ومعالجته ونقله وترجمته وعرضه بالقدر اللازم لتقديم الخدمات، وفق عمليات الإفراج والمشاركة والإعدادات في ملف الشحن الذي ينتمي إليه. وينتهي الترخيص عند حذف المحتوى، مع مراعاة مدد الاحتفاظ الواردة في سياسة الخصوصية.") },
        { p: b("Uploaded content is shared only under the rules of its shipment file: documents reach the importer first, and other parties only as the importer releases them; the customs authority and approving agencies see a file only when it is shared with them.", "لا يُشارك المحتوى المرفوع إلا وفق قواعد ملف الشحن الذي ينتمي إليه: تصل المستندات إلى المستورد أولاً، ولا تصل إلى الأطراف الأخرى إلا بإفراجه عنها، ولا ترى الجمارك والجهات المعتمِدة الملف إلا إذا شورك معها.") },
        { p: b("Sila does not vouch for uploaded content, its accuracy, validity or fitness for any purpose. A correction adds a new version of a document; earlier versions remain on the record.", "لا تضمن صلة المحتوى المرفوع ولا دقته ولا صحته ولا ملاءمته لأي غرض. ويضيف التصحيح نسخة جديدة من المستند، وتبقى النسخ السابقة في السجل.") },
        { p: b("Sila applies automated processing to uploaded content to provide the Services: security checks on files, the reading of a document into fields that its sender confirms, and checks that apply fixed rules to codes and confirmed fields. Uploaded content is not used to train models.", "تُجري صلة معالجة آلية على المحتوى المرفوع لتقديم الخدمات: فحوص أمان الملفات، وقراءة المستند إلى حقول يؤكدها مرسله، وفحوص تطبق قواعد ثابتة على الرموز والحقول المؤكدة. ولا يُستخدم المحتوى المرفوع لتدريب النماذج.") },
      ],
    },
    {
      title: b("Decisions of other bodies", "قرارات الجهات الأخرى"),
      blocks: [
        { p: b("Sila makes no decision that belongs to the customs authority, a government agency, a bank, a carrier or any other party. Each makes its decision in its own system; Sila carries the request and records the decision with that body's reference.", "لا تتخذ صلة أي قرار يعود إلى الجمارك أو جهة حكومية أو بنك أو ناقل أو أي طرف آخر. فكل جهة تتخذ قرارها في نظامها، وتنقل صلة الطلب وتسجل القرار بمرجع تلك الجهة.") },
        { p: b("Sila's checks and flags are fixed rules that help the parties prepare. They are not legal, tax, customs or financial advice, and do not guarantee clearance, release, payment or acceptance of any document.", "فحوص صلة وتنبيهاتها قواعد ثابتة تساعد الأطراف على الاستعداد، وليست استشارة قانونية أو ضريبية أو جمركية أو مالية، ولا تضمن التخليص أو الإفراج أو الدفع أو قبول أي مستند.") },
        { p: b("Customs declarations are filed by licensed customs brokers in the customs authority's own system, and responsibility for a declaration remains with the declarant.", "يقدّم المخلّصون الجمركيون المرخّصون البيانات الجمركية في النظام الجمركي، وتبقى المسؤولية عن البيان على مقدّمه.") },
        { p: b("Under a documentary credit, the documents are examined by the banks under the credit's terms. Sila carries the documents and the banks' requests; it does not examine documents for a bank.", "في الاعتماد المستندي تفحص البنوك المستندات وفق شروط الاعتماد. وتنقل صلة المستندات وطلبات البنوك، ولا تفحص المستندات نيابة عن أي بنك.") },
      ],
    },
    {
      title: b("Electronic signatures and records", "التوقيعات والسجلات الإلكترونية"),
      blocks: [
        { p: b("Consequential acts in the Services, such as sending a document, releasing it, approving a declaration or transferring an electronic bill of lading, are signed by the person who takes them, and the evidence of each signature is recorded.", "تُوقَّع الإجراءات المهمة في الخدمات، مثل إرسال مستند أو الإفراج عنه أو اعتماد بيان أو نقل سند شحن إلكتروني، من الشخص الذي يتخذها، ويُسجَّل دليل كل توقيع.") },
        { p: b("You agree that signatures and records made in the Services may be relied on as evidence of the acts they record, to the extent permitted by the law on electronic transactions that applies to them.", "توافقون على جواز الاعتماد على التوقيعات والسجلات التي تتم في الخدمات دليلاً على الإجراءات التي تسجلها، في الحدود التي يسمح بها قانون المعاملات الإلكترونية المنطبق عليها.") },
        { p: b("Each record is fingerprinted, and its fingerprint is anchored to a public blockchain. Fingerprints written to a public blockchain are permanent and cannot be removed; they contain no personal data and no uploaded content.", "تُستخرج بصمة لكل سجل وتُثبَّت على سلسلة كتل عامة. والبصمات المكتوبة على سلسلة الكتل العامة دائمة ولا يمكن إزالتها، ولا تتضمن أي بيانات شخصية أو محتوى مرفوع.") },
      ],
    },
    {
      title: b("Electronic bills of lading", "سندات الشحن الإلكترونية"),
      blocks: [
        { p: b("Electronic bills of lading are issued in the Services by carriers and their agents, and title passes as the Services record a transfer from one holder to the next.", "يصدر الناقلون ووكلاؤهم سندات الشحن الإلكترونية في الخدمات، وتنتقل الملكية بتسجيل الخدمات لنقلها من حامل إلى الحامل التالي.") },
        { p: b("Sila is not a party to any contract of carriage. The legal effect of an electronic bill of lading depends on the contract of carriage and the law that applies to it.", "صلة ليست طرفاً في أي عقد نقل. ويتوقف الأثر القانوني لسند الشحن الإلكتروني على عقد النقل والقانون المنطبق عليه.") },
        { p: b("Transfers to and from other electronic bill of lading platforms use published interoperability standards. Sila is not responsible for the operation of other platforms.", "يتم النقل من منصات سندات الشحن الإلكترونية الأخرى وإليها وفق معايير توافق منشورة، ولا تتحمل صلة مسؤولية تشغيل المنصات الأخرى.") },
      ],
    },
    {
      title: b("Restrictions", "القيود"),
      blocks: [
        { p: b("Any conduct in connection with the Services that could cause loss, damage or harm to Sila or its users is prohibited, including:", "يُحظر أي سلوك يتصل بالخدمات قد يسبب خسارة أو ضرراً لصلة أو لمستخدميها، ومن ذلك:") },
        { ul: [
          b("any unlawful use of the Services;", "أي استخدام غير مشروع للخدمات؛"),
          b("uploading false, forged or altered documents;", "رفع مستندات كاذبة أو مزورة أو معدّلة؛"),
          b("any attempt to gain unauthorised access to the Services, or to the data, credentials or accounts of other users;", "أي محاولة للوصول غير المصرح به إلى الخدمات أو إلى بيانات المستخدمين الآخرين أو بيانات دخولهم أو حساباتهم؛"),
          b("any attempt to circumvent the Services' restrictions or protections;", "أي محاولة للتحايل على قيود الخدمات أو وسائل حمايتها؛"),
          b("data mining, scraping or extracting data from the Services with automated tools, except through the interfaces Sila provides for that purpose;", "التنقيب في البيانات أو استخراجها من الخدمات بأدوات آلية، إلا عبر الواجهات التي توفرها صلة لهذا الغرض؛"),
          b("uploading viruses or other malicious content;", "رفع الفيروسات أو أي محتوى ضار آخر؛"),
          b("using the Services, or their material, in a way that could damage Sila or harm other users.", "استخدام الخدمات أو موادها بطريقة قد تضر بصلة أو بالمستخدمين الآخرين."),
        ] },
        { p: b("The Services may not be used by, or for the benefit of, persons subject to sanctions administered by the United Nations, the European Union, the United States of America or any authority with jurisdiction over Sila or its users. Sila screens the parties on its files against these lists, and may refuse, suspend or end any use that would breach them.",
          "لا يجوز استخدام الخدمات من قبل الأشخاص الخاضعين لعقوبات تفرضها الأمم المتحدة أو الاتحاد الأوروبي أو الولايات المتحدة الأمريكية أو أي جهة ذات اختصاص على صلة أو مستخدميها، ولا لمصلحتهم. وتفحص صلة أطراف ملفاتها مقابل هذه القوائم، ويجوز لها رفض أي استخدام يخالفها أو تعليقه أو إنهاؤه.") },
      ],
    },
    {
      title: b("Usage data and aggregated data", "بيانات الاستخدام والبيانات المجمّعة"),
      blocks: [
        { p: b("Sila uses usage data and security and audit data to operate, secure and improve the Services, as described in the Privacy policy.", "تستخدم صلة بيانات الاستخدام وبيانات الأمان والتدقيق لتشغيل الخدمات وحمايتها وتحسينها، على النحو الوارد في سياسة الخصوصية.") },
        { p: b("Sila may compile anonymised, aggregated statistics from the use of the Services, such as the number of files or documents in a period. Aggregated data cannot identify an organisation or a person, and Sila may use it for any purpose.", "يجوز لصلة إعداد إحصاءات مجمّعة ومجهّلة من استخدام الخدمات، كعدد الملفات أو المستندات في فترة ما. ولا يمكن أن تحدد البيانات المجمّعة جهة أو شخصاً، ويجوز لصلة استخدامها لأي غرض.") },
      ],
    },
    {
      title: b("Intellectual property", "الملكية الفكرية"),
      blocks: [
        { p: b("Sila owns, or is licensed to use, all intellectual property rights in the Services and their material. You receive a limited, non-exclusive, non-transferable right to use the Services in accordance with these GT&C.", "تملك صلة جميع حقوق الملكية الفكرية في الخدمات وموادها، أو تملك ترخيصاً باستخدامها. وتحصلون على حق محدود وغير حصري وغير قابل للنقل في استخدام الخدمات وفقاً لهذه الشروط.") },
      ],
    },
    {
      title: b("Fees", "الرسوم"),
      blocks: [
        { p: b("Some Services are free; others are subject to the fees set out in a separate written agreement or in a price list shown to you before you incur them.", "بعض الخدمات مجانية، وبعضها يخضع للرسوم المحددة في اتفاق مكتوب منفصل أو في قائمة أسعار تُعرض عليكم قبل تحمّلها.") },
        { p: b("Sila will give at least 30 days' notice before introducing a fee for a Service you already use free of charge.", "تُشعركم صلة قبل 30 يوماً على الأقل من فرض رسوم على خدمة تستخدمونها مجاناً.") },
      ],
    },
    {
      title: b("Third-party services", "خدمات الأطراف الأخرى"),
      blocks: [
        { p: b("Some functions of the Services rely on third-party services, such as e-mail delivery, public registries and sanctions lists, automated document reading, a public blockchain network, other electronic bill of lading platforms and the systems of public authorities. Sila transmits to them only the data each function needs, in accordance with the Privacy policy.",
          "تعتمد بعض وظائف الخدمات على خدمات أطراف أخرى، مثل إرسال البريد الإلكتروني والسجلات العامة وقوائم العقوبات والقراءة الآلية للمستندات وشبكة سلسلة الكتل العامة ومنصات سندات الشحن الإلكترونية الأخرى وأنظمة الجهات العامة. ولا ترسل صلة إليها إلا البيانات التي تحتاجها كل وظيفة، وفقاً لسياسة الخصوصية.") },
        { p: b("Where Sila selects a third-party service, it exercises due care in that selection, but is not liable for the performance of the service or its outcomes. Where Sila is required by law or circumstance to use a particular service, Sila is not liable for its availability, performance or outcomes.",
          "حين تختار صلة خدمة لطرف آخر فإنها تبذل العناية الواجبة في اختيارها، لكنها لا تتحمل المسؤولية عن أداء تلك الخدمة أو نتائجها. وحين يُلزم القانون أو الظروف صلة باستخدام خدمة معينة، فلا تتحمل صلة المسؤولية عن توفرها أو أدائها أو نتائجها.") },
      ],
    },
    {
      title: b("Disclaimer of warranties and limitation of liability", "إخلاء المسؤولية عن الضمانات وتحديد المسؤولية"),
      blocks: [
        { p: b("To the extent permitted by law, the Services are provided \"as is\" and \"as available\", and Sila makes no express or implied representations or warranties of any kind about them.", "في الحدود التي يسمح بها القانون، تُقدَّم الخدمات \"كما هي\" و\"حسب توفرها\"، ولا تقدّم صلة بشأنها أي إقرارات أو ضمانات صريحة أو ضمنية من أي نوع.") },
        { p: b("Complete security on the internet is not possible. Sila takes reasonable measures, in line with industry standards, to secure the Services; you are responsible for the security of your own credentials and devices.", "لا يمكن تحقيق الأمان الكامل على الإنترنت. وتتخذ صلة تدابير معقولة وفق معايير القطاع لحماية الخدمات، وأنتم مسؤولون عن أمان بيانات دخولكم وأجهزتكم.") },
        { p: b("To the fullest extent permitted by law, Sila, its officers, employees and contractors are not liable for any indirect, incidental, special, punitive or consequential damages, or for loss of profits, revenue, data, use or business, arising out of or in connection with the Services, however caused, even if advised of the possibility of such damages. Sila is not liable for the decisions of the customs authority, government agencies, banks, carriers or other parties.",
          "إلى أقصى حد يسمح به القانون، لا تتحمل صلة ولا مسؤولوها ولا موظفوها ولا متعاقدوها المسؤولية عن أي أضرار غير مباشرة أو عرضية أو خاصة أو عقابية أو تبعية، ولا عن فوات الأرباح أو الإيرادات أو البيانات أو الاستخدام أو الأعمال، الناشئة عن الخدمات أو المتصلة بها، أياً كان سببها، ولو أُبلغت بإمكانية وقوعها. ولا تتحمل صلة المسؤولية عن قرارات الجمارك أو الجهات الحكومية أو البنوك أو الناقلين أو غيرهم.") },
        { p: b("If an exclusion of liability is found unenforceable, in whole or in part, liability is limited to the fullest extent the law allows. Nothing in these GT&C excludes or limits a liability that cannot be excluded or limited by law.", "إذا ثبت أن أي إعفاء من المسؤولية غير قابل للتنفيذ كلياً أو جزئياً، تُحدَّد المسؤولية إلى أقصى حد يسمح به القانون. ولا يستبعد شيء في هذه الشروط أو يحدّ من مسؤولية لا يجوز قانوناً استبعادها أو تحديدها.") },
        { p: b("Sila is not liable for the Services being unavailable, or for a delay or failure in performance, caused by events beyond its reasonable control.", "لا تتحمل صلة المسؤولية عن عدم توفر الخدمات أو عن أي تأخير أو إخفاق في الأداء بسبب أحداث خارجة عن سيطرتها المعقولة.") },
      ],
    },
    {
      title: b("Indemnification", "التعويض"),
      blocks: [
        { p: b("You agree to indemnify Sila against any damages, liabilities, costs, claims and expenses arising out of your breach of these GT&C or your misuse of the Services.", "توافقون على تعويض صلة عن أي أضرار أو التزامات أو تكاليف أو مطالبات أو نفقات تنشأ عن إخلالكم بهذه الشروط أو إساءتكم استخدام الخدمات.") },
      ],
    },
    {
      title: b("Personal data protection", "حماية البيانات الشخصية"),
      blocks: [
        { p: b("Sila processes personal data in accordance with the [Privacy policy](/privacy/) and the data protection law that applies to it.", "تعالج صلة البيانات الشخصية وفقاً [لسياسة الخصوصية](/privacy/) ولقانون حماية البيانات المنطبق عليها.") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, Sila processes personal data on behalf of the organisations that submit and release it, which are responsible for having a lawful basis to do so.", "تعمل صلة متحكماً في البيانات بالنسبة لبيانات الحساب والدخول والأمان والتدقيق. أما المحتوى المرفوع، فتعالج صلة ما فيه من بيانات شخصية نيابة عن الجهات التي تقدّمه وتفرج عنه، وهي المسؤولة عن وجود أساس قانوني لذلك.") },
      ],
    },
    {
      title: b("Suspension and termination", "التعليق والإنهاء"),
      blocks: [
        { p: b("Sila may limit, suspend or end a user's or an organisation's access to the Services if:", "يجوز لصلة تقييد وصول المستخدم أو الجهة إلى الخدمات أو تعليقه أو إنهاؤه إذا:") },
        { ul: [
          b("it is necessary to prevent harm to the Services, their users or any system;", "كان ذلك لازماً لمنع الضرر بالخدمات أو بمستخدميها أو بأي نظام؛"),
          b("the user attempts to access or use the Services without authorisation, including any attempt to reach data of other users;", "حاول المستخدم الوصول إلى الخدمات أو استخدامها دون تصريح، بما في ذلك أي محاولة للوصول إلى بيانات المستخدمين الآخرين؛"),
          b("the user uses the Services contrary to their purpose or to the law;", "استخدم المستخدم الخدمات بما يخالف الغرض منها أو القانون؛"),
          b("the user breaches these GT&C.", "أخلّ المستخدم بهذه الشروط."),
        ] },
        { p: b("You may stop using the Services at any time, and an organisation's administrator may close its workspace. Records that must be kept are kept for the periods set out in the Privacy policy.", "يمكنكم التوقف عن استخدام الخدمات في أي وقت، ويمكن لمسؤول الجهة إغلاق مساحة عملها. وتُحفظ السجلات الواجب حفظها للمدد الواردة في سياسة الخصوصية.") },
      ],
    },
    {
      title: b("Severability", "استقلالية البنود"),
      blocks: [
        { p: b("If any provision of these GT&C is void, invalid or unenforceable, the remaining provisions remain in full force and effect.", "إذا كان أي بند من هذه الشروط باطلاً أو غير صحيح أو غير قابل للتنفيذ، تبقى البنود الأخرى سارية ونافذة بالكامل.") },
      ],
    },
    {
      title: b("Assignment", "التنازل"),
      blocks: [
        { p: b("Sila may assign or transfer its rights and obligations under these GT&C, and subcontract their performance. You may not assign or transfer your rights or obligations under these GT&C without Sila's written consent.", "يجوز لصلة التنازل عن حقوقها والتزاماتها بموجب هذه الشروط أو نقلها، والتعاقد من الباطن على أدائها. ولا يجوز لكم التنازل عن حقوقكم أو التزاماتكم بموجب هذه الشروط أو نقلها دون موافقة صلة الكتابية.") },
      ],
    },
    {
      title: b("Amendments", "التعديلات"),
      blocks: [
        { p: b("Sila may amend these GT&C. Unless stated otherwise, amended GT&C take effect 30 days after they are published on the Sila website, and Sila notifies users of material changes in the Services or by e-mail. Continuing to use the Services after that date means accepting the amended GT&C.", "يجوز لصلة تعديل هذه الشروط. وما لم يُنص على خلاف ذلك، تسري الشروط المعدّلة بعد 30 يوماً من نشرها على موقع صلة، وتُشعر صلة المستخدمين بالتعديلات الجوهرية داخل الخدمات أو بالبريد الإلكتروني. واستمراركم في استخدام الخدمات بعد ذلك التاريخ قبول للشروط المعدّلة.") },
      ],
    },
    {
      title: b("Governing law and jurisdiction", "القانون الواجب التطبيق والاختصاص القضائي"),
      blocks: [
        { p: b("These GT&C are governed by and interpreted under the laws of the State of Kuwait.", "تخضع هذه الشروط لقوانين دولة الكويت وتُفسَّر وفقاً لها.") },
        { p: b("The courts of the State of Kuwait have exclusive jurisdiction over any dispute arising out of or in connection with these GT&C, including their breach, termination or validity.", "تختص محاكم دولة الكويت حصراً بالنظر في أي نزاع ينشأ عن هذه الشروط أو يتصل بها، بما في ذلك الإخلال بها أو إنهاؤها أو صحتها.") },
      ],
    },
    {
      title: b("Disclaimers", "إخلاءات المسؤولية"),
      blocks: [
        { p: b("Nothing in these GT&C or in the Services is legal advice, or advice of any other kind.", "لا يُعد أي شيء في هذه الشروط أو في الخدمات استشارة قانونية أو استشارة من أي نوع آخر.") },
        { p: b("The Services may include links to other websites, provided for convenience. They do not imply that Sila endorses those websites, and Sila is not responsible for their content.", "قد تتضمن الخدمات روابط لمواقع أخرى تُقدَّم للتيسير، ولا تعني أن صلة تؤيد تلك المواقع، ولا تتحمل صلة مسؤولية محتواها.") },
        { p: b("For questions about these GT&C, contact us at {email}.", "للاستفسار عن هذه الشروط راسلونا على {email}.") },
      ],
    },
  ],
};
