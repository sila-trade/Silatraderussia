import type { Bi } from "./i18n";
import { SANDBOX_BUILD } from "./mode";
import { CONSENT_VERSION } from "./sila/consent";

// Sila's privacy policy and general terms and conditions, in the structure trade-document platforms use (numbered
// sections and clauses, defined terms, retention per kind of data), written from what Sila does. Read by /privacy/ and
// /terms/. In the text, [label](href) is a link and {email} is Sila's contact address.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** A paragraph (`p`), a list (`ul`), a sub-heading (`h`) or defined terms (`dl`). */
export type LegalBlock = { p: Bi } | { ul: Bi[] } | { h: Bi } | { dl: [Bi, Bi][] };
export type LegalSection = { title: Bi; blocks: LegalBlock[] };
/** `clauses`: each paragraph is numbered (1.1, 1.2); otherwise only the sub-headings are. */
export type LegalDoc = { title: Bi; effective: Bi; clauses: boolean; sections: LegalSection[] };

export const EFFECTIVE = b("Effective date: 5 October 2026", "Дата вступления в силу: 5 октября 2026 г.");

export const PRIVACY: LegalDoc = {
  title: b("Privacy policy", "Политика конфиденциальности"),
  effective: EFFECTIVE,
  clauses: false,
  sections: [
    {
      title: b("General", "Общие положения"),
      blocks: [
        // (the operator, as 152-ФЗ ст. 18.1 ч. 2 has the policy name it: Sila's company from its details in «Финансы»)
        { p: b("The operator of personal data: {operator}.", "Оператор персональных данных: {operator}.") },
        { p: b("Sila (\"Sila\", \"we\", \"us\" or \"our\") operates the Services defined in the [General terms and conditions](/terms/): the Sila website, the Sila platform, request links, the public verification page and Sila's interfaces for other systems. This Privacy policy explains how we collect, use, disclose and protect personal data when you use the Services, and the choices you have.", "Sila («Sila», «мы», «нас» или «наш») управляет Сервисами, определенными в [Общих условиях](/terms/): сайтом Sila, платформой Sila, ссылками на запросы, публичной страницей проверки и интерфейсами Sila для других систем. Настоящая Политика конфиденциальности объясняет, как мы собираем, используем, раскрываем и защищаем персональные данные, когда вы пользуетесь Сервисами, и какой у вас есть выбор.") },
        { p: b("By using the Services you agree to the collection and use of information in accordance with this Policy. Terms not defined in this Policy have the meaning given to them in the General terms and conditions.", "Пользуясь Сервисами, вы соглашаетесь на сбор и использование информации в соответствии с настоящей Политикой. Термины, не определенные в настоящей Политике, имеют значение, данное им в Общих условиях.") },
      ],
    },
    {
      title: b("Definitions", "Определения"),
      blocks: [
        { dl: [
          [b("Personal data", "Персональные данные"), b("Information about an identified or identifiable natural person.", "Информация об определенном или определяемом физическом лице.")],
          [b("Data controller", "Оператор персональных данных"), b("The person or body that decides the purposes and means of processing personal data.", "Лицо или орган, определяющие цели и средства обработки персональных данных.")],
          [b("Data processor, service provider", "Лицо, обрабатывающее данные по поручению оператора"), b("A person or body that processes personal data on behalf of a data controller.", "Лицо или орган, обрабатывающие персональные данные по поручению оператора.")],
          [b("Uploaded content", "Загруженный контент"), b("Documents, data entered into forms, messages and any other content submitted to the Services.", "Документы, данные, введенные в формы, сообщения и любой иной контент, представленный в Сервисы.")],
          [b("Usage data", "Данные об использовании"), b("Information on how the Services are accessed and used, collected automatically.", "Автоматически собираемая информация о том, как осуществляется доступ к Сервисам и как они используются.")],
          [b("Security and audit data", "Данные безопасности и аудита"), b("Information recorded to secure the Services and to keep the record of each shipment file, such as sign-ins, IP addresses, signatures and the actions taken.", "Информация, записываемая для защиты Сервисов и ведения учета по каждому досье поставки, например входы, IP-адреса, подписи и совершенные действия.")],
          [b("Ledger", "Реестр"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public distributed ledger.", "Защищенная от незаметного изменения запись действий Sila, отпечатки которой закрепляются в публичном распределенном реестре.")],
          [b("User, you", "Пользователь, вы"), b("The natural person using the Services, or whose personal data is processed through them.", "Физическое лицо, пользующееся Сервисами или чьи персональные данные обрабатываются через них.")],
        ] },
      ],
    },
    {
      title: b("Information we collect", "Какую информацию мы собираем"),
      blocks: [
        { h: b("Data controller and data processor", "Оператор и лицо, обрабатывающее данные по его поручению") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, the organisation that submits it, and the importer that releases it to other parties on a shipment file, decide what is processed and for whom; Sila processes that content on their behalf to provide the Services. For questions about a specific case, contact us at {email}.", "В отношении данных учетной записи, входа, безопасности и аудита Sila выступает оператором персональных данных. В отношении загруженного контента решения о том, что обрабатывается и для кого, принимают организация, которая его представляет, и импортер, который открывает его другим сторонам досье поставки; Sila обрабатывает этот контент по их поручению для предоставления Сервисов. С вопросами по конкретному случаю пишите нам по адресу {email}.") },
        { h: b("Personal data", "Персональные данные") },
        { p: b("While you use the Services we, or the administrator of your organisation's workspace, may ask for personal data that identifies or contacts you, including:", "Пока вы пользуетесь Сервисами, мы или администратор рабочего пространства вашей организации можем запрашивать персональные данные, позволяющие установить вашу личность или связаться с вами, в том числе:") },
        { ul: [
          b("name, position and role in your organisation;", "имя, должность и роль в вашей организации;"),
          b("business e-mail address and phone number;", "рабочий адрес электронной почты и номер телефона;"),
          b("for verifying an organisation: its commercial registration, licences and authorised signatories;", "для проверки организации: ее государственная регистрация, лицензии и уполномоченные подписанты;"),
          b("IP address and browser details, for security.", "IP-адрес и сведения о браузере — для безопасности."),
        ] },
        { p: b("Your e-mail address is used to notify you of events on the shipment files you are part of, such as a document waiting for you or a request link. Your name and role are shown to the other people working on those files and are recorded in each file's audit trail; this cannot be withdrawn while the record exists, because the record depends on it. We send marketing e-mail only if you opt in, and you may opt out at any time.", "Ваш адрес электронной почты используется для уведомлений о событиях в досье поставок, в которых вы участвуете, например о документе, который вас ждет, или о ссылке на запрос. Ваши имя и роль видны другим участникам работы над этими досье и записываются в журнал аудита каждого досье; это нельзя отозвать, пока существует запись, поскольку она от этого зависит. Рекламные письма мы отправляем только с вашего согласия, и вы можете отказаться от них в любое время.") },
        { h: b("Uploaded content", "Загруженный контент") },
        { p: b("Commercial and transport documents (such as invoices, packing lists, certificates, bills of lading, permits and letters of credit), data entered into forms, goods lines and messages. Uploaded content may contain personal data of other people, such as signatories and contact persons. It is processed in accordance with the General terms and conditions.", "Коммерческие и транспортные документы (например, инвойсы, упаковочные листы, сертификаты, коносаменты, разрешения и аккредитивы), данные, введенные в формы, товарные позиции и сообщения. Загруженный контент может содержать персональные данные других лиц, например подписантов и контактных лиц. Он обрабатывается в соответствии с Общими условиями.") },
        { h: b("Usage data", "Данные об использовании") },
        { p: b("Pages visited, the time and date of a visit, browser type and version, and diagnostic data from server logs. Usage data is used in aggregated or pseudonymised form to operate and improve the Services. Sila uses no third-party analytics or advertising trackers.", "Посещенные страницы, время и дата посещения, тип и версия браузера, диагностические данные из журналов сервера. Данные об использовании применяются в агрегированном или псевдонимизированном виде для работы и улучшения Сервисов. Sila не использует сторонние средства аналитики и рекламного отслеживания.") },
        { h: b("Security and audit data", "Данные безопасности и аудита") },
        { p: b("Username, IP address, time, the action taken, the document concerned and its fingerprint, and the evidence of each signature (the method used, such as a passkey or a one-time code). This data is kept in the ledger.", "Имя пользователя, IP-адрес, время, совершенное действие, соответствующий документ и его отпечаток, а также доказательства каждой подписи (использованный способ, например ключ доступа или одноразовый код). Эти данные хранятся в реестре.") },
      ],
    },
    {
      title: b("How we use data", "Как мы используем данные"),
      blocks: [
        { p: b("Sila uses the data it collects to:", "Sila использует собираемые данные, чтобы:") },
        { ul: [
          b("provide and maintain the Services, including shipment files, checks, notifications and request links;", "предоставлять и поддерживать Сервисы, включая досье поставок, проверки, уведомления и ссылки на запросы;"),
          b("read uploaded documents into fields for the sender to confirm (section 6);", "считывать загруженные документы в поля для подтверждения отправителем (раздел 6);"),
          b("verify organisations, and screen the parties on a file against public sanctions lists and registries;", "проверять организации и сверять стороны досье с публичными санкционными списками и реестрами;"),
          b("keep a complete, tamper-evident record of each shipment file;", "вести полную, защищенную от незаметного изменения запись каждого досье поставки;"),
          b("provide support;", "оказывать поддержку;"),
          b("detect, prevent and address security and technical issues;", "выявлять, предотвращать и устранять проблемы безопасности и технические неполадки;"),
          b("comply with legal obligations;", "исполнять обязанности, установленные законом;"),
          b("produce anonymised, aggregated statistics.", "формировать обезличенную агрегированную статистику."),
        ] },
        { p: b("Sila does not rent, sell, trade or lease personal data or uploaded content.", "Sila не сдает в аренду, не продает, не обменивает и не передает во временное пользование персональные данные или загруженный контент.") },
      ],
    },
    {
      title: b("Legal basis for processing", "Правовые основания обработки"),
      blocks: [
        { p: b("Sila processes personal data because:", "Sila обрабатывает персональные данные на следующих основаниях:") },
        { ul: [
          b("it is necessary to perform an agreement to which you are a party or a beneficiary (Federal Law No. 152-FZ on Personal Data, Article 6(1)(5));", "это необходимо для исполнения договора, стороной или выгодоприобретателем по которому вы являетесь (п. 5 ч. 1 ст. 6 Федерального закона № 152-ФЗ «О персональных данных»);"),
          b("it is necessary to perform the operator's duties under the law, such as keeping trade and customs records (Article 6(1)(2));", "это необходимо для исполнения обязанностей, возложенных на оператора законом, например хранить торговую и таможенную документацию (п. 2 ч. 1 ст. 6);"),
          b("it is necessary to exercise the operator's rights and legitimate interests, securing the Services and keeping an accurate record, provided your rights and freedoms are not infringed (Article 6(1)(7));", "это необходимо для осуществления прав и законных интересов оператора — защиты Сервисов и ведения точного учета — при условии, что при этом не нарушаются ваши права и свободы (п. 7 ч. 1 ст. 6);"),
          b("you have given your [consent to the processing of personal data](/consent/), which you may withdraw at any time (Article 6(1)(1), Article 9).", "вы дали [согласие на обработку персональных данных](/consent/), которое можете отозвать в любое время (п. 1 ч. 1 ст. 6, ст. 9)."),
        ] },
      ],
    },
    {
      title: b("Automated reading of documents", "Автоматическое считывание документов"),
      blocks: [
        { p: b("Sila may use an automated reading service to read an uploaded document into fields. The result is shown to the sender, who confirms or corrects any field read with low confidence before it is used. Content sent to the reading service is used only for that reading, not to train models.", "Sila может использовать сервис автоматического считывания, чтобы перенести загруженный документ в поля. Результат показывается отправителю, который подтверждает или исправляет каждое поле, считанное с низкой уверенностью, прежде чем оно будет использовано. Контент, отправленный в сервис считывания, используется только для этого считывания, а не для обучения моделей.") },
        { p: b("Every check, flag and suggestion in Sila is a fixed rule applied to codes and confirmed fields. Sila makes no decision about a person with legal or similarly significant effect by automated means: decisions on a shipment are made by the customs authority, government agencies, banks and carriers in their own systems.", "Каждая проверка, отметка и подсказка в Sila — это фиксированное правило, применяемое к кодам и подтвержденным полям. Sila не принимает автоматизированными средствами решений о лице, порождающих юридические или иные столь же значимые последствия: решения по поставке принимают таможенный орган, государственные ведомства, банки и перевозчики в своих собственных системах.") },
      ],
    },
    // only a sandbox sends its e-mail through Gmail (server/src/config.ts): the release build has no such section
    ...(SANDBOX_BUILD ? [
    {
      title: b("Google API Services", "Сервисы Google API"),
      blocks: [
        { p: b("In the test sandbox only (it takes test addresses only and holds no real company's data, so no participant's personal data goes this way), Sila sends its e-mail, such as notifications and request links, from its own Google account through the Gmail API, with permission to send e-mail only. Sila does not request access to its users' Google accounts, and does not read, store or use the contents of any Gmail mailbox.", "Только в тестовой песочнице (она принимает только тестовые адреса и не содержит данных реальных компаний, поэтому персональные данные участников так не передаются) Sila отправляет свои письма, например уведомления и ссылки на запросы, со своей учетной записи Google через Gmail API с разрешением только на отправку писем. Sila не запрашивает доступа к учетным записям Google своих пользователей и не читает, не хранит и не использует содержимое почтовых ящиков Gmail.") },
        { p: b("Sila's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.", "Использование и передача Sila информации, полученной от Google API, соответствуют [Политике в отношении пользовательских данных сервисов Google API](https://developers.google.com/terms/api-services-user-data-policy), включая требования об ограниченном использовании.") },
      ],
    },
    ] : []),
    {
      title: b("Data retention", "Хранение данных"),
      blocks: [
        { h: b("Personal data", "Персональные данные") },
        { p: b("Personal data is kept while your account is open, and deleted within 30 days after the account is closed or after a valid request for deletion, except where it forms part of a record that must be kept (below). Copies in backups are deleted as those backups expire in their normal cycle.", "Персональные данные хранятся, пока открыта ваша учетная запись, и удаляются в течение 30 дней после закрытия учетной записи или после обоснованного запроса на удаление, за исключением случаев, когда они входят в запись, которую необходимо хранить (см. ниже). Копии в резервных копиях удаляются по мере истечения срока этих копий в обычном цикле.") },
        { h: b("Uploaded content", "Загруженный контент") },
        { p: b("Uploaded content follows the life of the shipment file it belongs to, not the life of the account that uploaded it. It is kept while the file is in use and for five years after the file closes (released or cancelled), the period that trade and customs records must be kept under applicable law. Ninety days before that period ends, the importer is told and can download the file's archive; within 30 days after it ends the file, its documents and their stored files are deleted. In the command log and the ledger's records, names, e-mail addresses and telephone numbers are anonymised; fingerprints and numbers stay, so the evidence still holds.", "Загруженный контент следует сроку жизни досье поставки, к которому он относится, а не сроку жизни загрузившей его учетной записи. Он хранится, пока досье используется, и пять лет после закрытия досье (выпуска или отмены) — в течение срока хранения торговых и таможенных записей по применимому закону. За 90 дней до окончания срока импортер получает уведомление и может выгрузить архив досье; в течение 30 дней после окончания срока досье, его документы и сохраненные файлы удаляются. В журнале команд и записях журнала действий имена, адреса электронной почты и телефоны обезличиваются; отпечатки и номера остаются, поэтому доказательства сохраняют силу.") },
        { h: b("Usage data", "Данные об использовании") },
        { p: b("Usage data is kept for one year after it is collected.", "Данные об использовании хранятся один год с момента их сбора.") },
        { h: b("Security and audit data", "Данные безопасности и аудита") },
        { p: b("Security and audit data follows the record it belongs to: the account, or the shipment file. The fingerprints anchored to a public distributed ledger are permanent and cannot be removed; they contain no personal data and no uploaded content.", "Данные безопасности и аудита следуют записи, к которой они относятся: учетной записи или досье поставки. Отпечатки, закрепленные в публичном распределенном реестре, постоянны и не могут быть удалены; они не содержат персональных данных и загруженного контента.") },
        { h: b("Aggregated data", "Агрегированные данные") },
        { p: b("Anonymised, aggregated data that cannot identify an organisation or a person may be kept indefinitely.", "Обезличенные агрегированные данные, по которым нельзя установить организацию или лицо, могут храниться бессрочно.") },
      ],
    },
    {
      title: b("Transfer of data", "Передача данных"),
      blocks: [
        { p: b("Sila takes all steps reasonably necessary to ensure that data is treated securely and in accordance with this Policy. The personal data of participants in Russia is recorded, stored and processed on servers in Russia and is not passed to services abroad: e-mail goes through a mail server in Russia, and companies in Russia are checked at the Unified State Register of Legal Entities and the register of customs representatives.", "Sila принимает все разумно необходимые меры для безопасной обработки данных в соответствии с настоящей Политикой. Персональные данные участников в России записываются, хранятся и обрабатываются на серверах в России и не передаются сервисам за рубежом: почта отправляется через почтовый сервер в России, а компании в России проверяются по Единому государственному реестру юридических лиц и реестру таможенных представителей.") },
      ],
    },
    {
      title: b("Disclosure of data", "Раскрытие данных"),
      blocks: [
        { h: b("Within the Services", "Внутри Сервисов") },
        { p: b("Each organisation sees only the shipment files it is part of, and on each file only the documents the importer releases to it. The customs authority and approving agencies see a file only when it is shared with them. A bank sees only what the importer shares with it through its exchange space, until that space closes. The public verification page confirms whether a document presented to it matches Sila's record; it does not reveal any document that is not presented to it.", "Каждая организация видит только досье поставок, в которых участвует, и в каждом досье — только документы, которые импортер ей открыл. Таможенный орган и контролирующие органы видят досье, только когда оно им предоставлено. Банк видит только то, чем импортер делится с ним через пространство обмена, пока это пространство не закрыто. Публичная страница проверки подтверждает, совпадает ли предъявленный ей документ с записью Sila; она не раскрывает документы, которые ей не предъявлены.") },
        { h: b("Business transaction", "Корпоративные сделки") },
        { p: b("If Sila is involved in a merger, acquisition or sale of assets, data may be transferred. We will give notice before data is transferred and becomes subject to a different privacy policy.", "Если Sila участвует в слиянии, поглощении или продаже активов, данные могут быть переданы. Мы уведомим вас до того, как данные будут переданы и на них распространится иная политика конфиденциальности.") },
        { h: b("Legal requirements", "Требования закона") },
        { p: b("Sila may disclose data where required by law or in response to a valid request from a court or a public authority, or in the good-faith belief that disclosure is necessary to:", "Sila может раскрыть данные, если этого требует закон, в ответ на обоснованный запрос суда или государственного органа либо при добросовестном убеждении, что раскрытие необходимо, чтобы:") },
        { ul: [
          b("comply with a legal obligation;", "исполнить обязанность, установленную законом;"),
          b("protect and defend the rights or property of Sila;", "защитить права или имущество Sila;"),
          b("prevent or investigate possible wrongdoing in connection with the Services;", "предотвратить или расследовать возможные нарушения, связанные с Сервисами;"),
          b("protect the safety of users of the Services or the public.", "обеспечить безопасность пользователей Сервисов или общества."),
        ] },
      ],
    },
    {
      title: b("Service providers", "Поставщики услуг"),
      blocks: [
        { p: b("Sila engages service providers to deliver the Services: cloud hosting, database and file storage; e-mail delivery; automated document reading; a public distributed ledger network, to which only fingerprints are written; and public registries and sanctions lists, against which the names of organisations are checked. Service providers have access to data only to perform these tasks on Sila's behalf, and are obliged not to disclose or use it for any other purpose.", "Sila привлекает поставщиков услуг для предоставления Сервисов: облачный хостинг, базы данных и хранение файлов; доставка электронной почты; автоматическое считывание документов; сеть публичного распределенного реестра, в которую записываются только отпечатки; публичные реестры и санкционные списки, по которым проверяются наименования организаций. Поставщики услуг имеют доступ к данным только для выполнения этих задач по поручению Sila и обязаны не раскрывать и не использовать их в иных целях.") },
      ],
    },
    {
      title: b("Cookies and \"Do not track\"", "Файлы cookie и сигнал «Do not track»"),
      blocks: [
        { p: b("Sila uses only the cookies the Services need: to keep you signed in securely and to remember your language. It uses no advertising or analytics cookies. Because Sila does not track users across other websites, it does not respond to \"Do not track\" signals.", "Sila использует только файлы cookie, необходимые Сервисам: чтобы безопасно сохранять вход и запоминать ваш язык. Рекламные и аналитические cookie не используются. Поскольку Sila не отслеживает пользователей на других сайтах, она не реагирует на сигналы «Do not track».") },
      ],
    },
    {
      title: b("Security", "Безопасность"),
      blocks: [
        { p: b("Data is encrypted in transit; access follows each person's role; a second factor is offered to everyone and required of no one; consequential acts are signed; and every action is recorded in the ledger. No method of transmission or storage is completely secure, and Sila cannot guarantee absolute security. [How Sila keeps records secure](/platform/security/).", "Данные шифруются при передаче; доступ определяется ролью каждого лица; второй фактор доступен каждому, но не обязателен; значимые действия подписываются; каждое действие записывается в реестр. Ни один способ передачи или хранения не является полностью безопасным, и Sila не может гарантировать абсолютную безопасность. [Как Sila защищает записи](/platform/security/).") },
      ],
    },
    {
      title: b("Your rights", "Ваши права"),
      blocks: [
        { p: b("Subject to applicable law, you have the right to:", "С учетом применимого закона вы вправе:") },
        { ul: [
          b("access the personal data Sila holds about you;", "получить доступ к персональным данным о вас, которые хранит Sila;"),
          b("have inaccurate or incomplete personal data rectified;", "потребовать исправления неточных или неполных персональных данных;"),
          b("have your personal data deleted, except where it forms part of a record Sila must keep;", "потребовать удаления ваших персональных данных, кроме случаев, когда они входят в запись, которую Sila обязана хранить;"),
          b("object to, or ask us to restrict, the processing of your personal data;", "возразить против обработки ваших персональных данных или попросить ее ограничить;"),
          b("receive your personal data in a structured, commonly used, machine-readable format;", "получить ваши персональные данные в структурированном, общепринятом машиночитаемом формате;"),
          b("withdraw your consent at any time, where processing relies on it;", "в любое время отозвать согласие, если обработка на нем основана;"),
          b("complain to the data protection authority where you live.", "обжаловать действия Sila в Роскомнадзоре как уполномоченном органе по защите прав субъектов персональных данных или в суде."),
        ] },
        { p: b("Many details can be corrected in your account settings, or by your organisation's administrator. For anything else, contact us at {email}. We may ask you to verify your identity before responding.", "Многие сведения можно исправить в настройках учетной записи или через администратора вашей организации. По остальным вопросам пишите нам по адресу {email}. Прежде чем ответить, мы можем попросить подтвердить вашу личность.") },
      ],
    },
    {
      title: b("Links to other sites", "Ссылки на другие сайты"),
      blocks: [
        { p: b("The Services may contain links to sites that Sila does not operate. Sila has no control over, and assumes no responsibility for, the content, privacy policies or practices of any third-party site. We advise you to review the privacy policy of every site you visit.", "Сервисы могут содержать ссылки на сайты, которыми Sila не управляет. Sila не контролирует содержание, политики конфиденциальности и практику сторонних сайтов и не несет за них ответственности. Рекомендуем ознакомиться с политикой конфиденциальности каждого посещаемого сайта.") },
      ],
    },
    {
      title: b("Children's privacy", "Персональные данные несовершеннолетних"),
      blocks: [
        { p: b("The Services are for organisations and are not addressed to anyone under the age of 18. Sila does not knowingly collect personal data from anyone under 18; if we learn that we have, we delete it.", "Сервисы предназначены для организаций и не адресованы лицам младше 18 лет. Sila сознательно не собирает персональные данные лиц младше 18 лет; если мы узнаем, что это произошло, мы их удалим.") },
      ],
    },
    {
      title: b("Changes to this Policy", "Изменения настоящей Политики"),
      blocks: [
        { p: b("Sila may update this Policy from time to time. We will notify you of a material change, by e-mail or in the Services, at least 30 days before it takes effect, and the effective date above will change.", "Sila может время от времени обновлять настоящую Политику. О существенном изменении мы сообщим по электронной почте или в Сервисах не менее чем за 30 дней до его вступления в силу, и дата вступления в силу выше изменится.") },
      ],
    },
    {
      title: b("Contact us", "Свяжитесь с нами"),
      blocks: [
        { p: b("For questions about this Policy or your personal data, contact us at {email}.", "С вопросами о настоящей Политике или ваших персональных данных пишите нам по адресу {email}.") },
      ],
    },
  ],
};

const versionDay = (lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(CONSENT_VERSION));

/**
 * The consent to the processing of personal data, a document of its own apart from the terms and the policy (152-ФЗ
 * ст. 9 ч. 1, as amended by 156-ФЗ from 1 September 2025): who gives it and to whom, its purposes, the data, what is
 * done with them, how long it lasts and how it is withdrawn (ст. 9 ч. 4). Read by /consent/ (audit 3 BS-09).
 */
export const CONSENT: LegalDoc = {
  title: b("Consent to the processing of personal data", "Согласие на обработку персональных данных"),
  effective: b(`Version of ${versionDay("en-GB")}`, `Редакция от ${versionDay("ru-RU")}`),
  clauses: true,
  sections: [
    {
      title: b("Who consents, and to whom", "Кто дает согласие и кому"),
      blocks: [
        { p: b("I, the user registering in Sila or accepting an invitation to it, freely, of my own will and in my own interest, consent to the processing of my personal data by the operator: {operator}.", "Я, пользователь, регистрирующийся в Sila или принимающий приглашение в нее, свободно, своей волей и в своем интересе даю согласие на обработку моих персональных данных оператору: {operator}.") },
        { p: b("This consent is a document of its own, apart from the other documents I confirm in Sila (Federal Law No. 152-FZ on Personal Data, Article 9(1)).", "Настоящее согласие оформлено отдельно от иных документов, которые я подтверждаю в Sila (ч. 1 ст. 9 Федерального закона № 152-ФЗ «О персональных данных»).") },
      ],
    },
    {
      title: b("Purposes", "Цели обработки"),
      blocks: [
        { ul: [
          b("registering and keeping my account and my company's account in Sila;", "регистрация и ведение моей учетной записи и учетной записи моей организации в Sila;"),
          b("signing in and securing the account;", "вход в Sila и защита учетной записи;"),
          b("working on shipment files: sending and receiving documents, requests and notifications;", "работа с досье поставок: направление и получение документов, запросов и уведомлений;"),
          b("keeping the record of actions on a file that trade and customs law requires;", "ведение учета действий по досье, которого требует торговое и таможенное законодательство;"),
          b("answering my requests.", "ответы на мои обращения."),
        ] },
      ],
    },
    {
      title: b("The data", "Перечень персональных данных"),
      blocks: [
        { ul: [
          b("surname, first name and patronymic;", "фамилия, имя, отчество;"),
          b("position;", "должность;"),
          b("e-mail address, and telephone number where given;", "адрес электронной почты, номер телефона, если указан;"),
          b("the name and details of the organisation I represent;", "наименование и реквизиты организации, которую я представляю;"),
          b("sign-in and security data: IP address, the time of sign-ins and actions, the method of signing.", "данные входа и безопасности: IP-адрес, время входа и действий, способ подписи."),
        ] },
      ],
    },
    {
      title: b("What is done with the data", "Действия с персональными данными"),
      blocks: [
        { p: b("Collection, recording, systematisation, accumulation, storage, clarification (updating, changing), retrieval, use, transfer (provision, access), depersonalisation, blocking, deletion and destruction, with and without automation.", "Сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, передача (предоставление, доступ), обезличивание, блокирование, удаление, уничтожение, с использованием средств автоматизации и без них.") },
        { p: b("Transfer (provision, access) is to the participants of the shipment files I work on, and to the persons processing data on the operator's behalf named in the [Privacy policy](/privacy/).", "Передача (предоставление, доступ) осуществляется участникам досье поставок, в которых я работаю, и лицам, обрабатывающим данные по поручению оператора, названным в [Политике конфиденциальности](/privacy/).") },
      ],
    },
    {
      title: b("How long it lasts, and withdrawing it", "Срок действия и отзыв"),
      blocks: [
        { p: b("This consent lasts until my account is deleted or the consent is withdrawn. I may withdraw it by writing to the operator at {email} or by deleting my account in Sila (Article 9(2)).", "Согласие действует до удаления моей учетной записи или до его отзыва. Я могу отозвать его, написав оператору по адресу {email} или удалив учетную запись в Sila (ч. 2 ст. 9 Закона).") },
        { p: b("Once it is withdrawn, the operator stops the processing and destroys the data within 30 days, except data the law requires it to keep and where the law allows processing without consent (Articles 9(2) and 21(5)).", "После отзыва оператор прекращает обработку и уничтожает данные в срок до 30 дней, кроме данных, которые закон обязывает хранить, и случаев, когда закон допускает обработку без согласия (ч. 2 ст. 9, ч. 5 ст. 21 Закона).") },
      ],
    },
  ],
};

export const TERMS: LegalDoc = {
  title: b("General terms and conditions", "Общие условия"),
  effective: EFFECTIVE,
  clauses: true,
  sections: [
    {
      title: b("Agreement", "Соглашение"),
      blocks: [
        { p: b("The Sila services (the \"Services\") are offered by Sila (\"Sila\", \"we\", \"us\" or \"our\").", "Сервисы Sila («Сервисы») предоставляются Sila («Sila», «мы», «нас» или «наш»).") },
        { p: b("By using the Services you enter into an agreement with Sila. These General terms and conditions (\"GT&C\"), together with the notices in the Services, the [Privacy policy](/privacy/) and any separate written agreement between Sila and your organisation, form the entire agreement between you and Sila on your use of the Services. Where a separate written agreement conflicts with these GT&C, the separate agreement prevails.", "Пользуясь Сервисами, вы заключаете соглашение с Sila. Настоящие Общие условия («ОУ») вместе с уведомлениями в Сервисах, [Политикой конфиденциальности](/privacy/) и любым отдельным письменным соглашением между Sila и вашей организацией составляют полное соглашение между вами и Sila об использовании Сервисов. Если отдельное письменное соглашение противоречит настоящим ОУ, преимущество имеет отдельное соглашение.") },
        { p: b("\"Services\" means:", "«Сервисы» означают:") },
        { ul: [
          b("the Sila website;", "сайт Sila;"),
          b("the Sila platform and its workspaces;", "платформу Sila и ее рабочие пространства;"),
          b("request links and exchange spaces;", "ссылки на запросы и пространства обмена;"),
          b("the public verification page;", "публичную страницу проверки;"),
          b("Sila's application programming interfaces, including those for electronic bills of lading;", "программные интерфейсы Sila, в том числе для электронных коносаментов;"),
          b("the ledger, and the anchoring of its fingerprints to a public distributed ledger;", "реестр и закрепление его отпечатков в публичном распределенном реестре;"),
          SANDBOX_BUILD
            ? b("sandbox, demonstration and workflow simulation environments.", "песочницу, демонстрационные среды и среды моделирования процессов.")
            : b("demonstration and workflow simulation environments.", "демонстрационные среды и среды моделирования процессов."),
        ] },
        { p: b("The Services are for organisations: businesses, public bodies and the people who work for them. They are not available to anyone under the age of 18 or anyone who lacks legal capacity to contract.", "Сервисы предназначены для организаций: компаний, государственных органов и их работников. Они недоступны лицам младше 18 лет и лицам, не обладающим правоспособностью для заключения договоров.") },
        { p: b("If you accept these GT&C on behalf of an organisation, you warrant that you have the authority to bind it. You must not use the Services if you do not agree with these GT&C.", "Принимая настоящие ОУ от имени организации, вы гарантируете, что вправе ее обязывать. Если вы не согласны с настоящими ОУ, не пользуйтесь Сервисами.") },
      ],
    },
    {
      title: b("Definitions", "Определения"),
      blocks: [
        { dl: [
          [b("Workspace", "Рабочее пространство"), b("An organisation's place in the Services, where the people it adds work in the roles it gives them.", "Место организации в Сервисах, где добавленные ею люди работают в назначенных ею ролях.")],
          [b("Administrator", "Администратор"), b("A user who manages an organisation's workspace: its people, their roles and its settings.", "Пользователь, управляющий рабочим пространством организации: ее людьми, их ролями и настройками.")],
          [b("Shipment file", "Досье поставки"), b("The shared record of one shipment: its parties, its documents, the checks on them, its messages and every action taken on it.", "Общая запись одной поставки: ее стороны, документы, проверки по ним, сообщения и все совершенные по ней действия.")],
          [b("Release", "Открытие документа"), b("The importer's act of making a document on its shipment file available to another party on that file.", "Действие импортера, которым он делает документ в своем досье поставки доступным другой стороне этого досье.")],
          [b("Request link", "Ссылка на запрос"), b("A link e-mailed by Sila that lets a party without an account view what was shared with it and submit what was asked of it.", "Ссылка, присланная Sila по электронной почте, по которой сторона без учетной записи может просмотреть то, чем с ней поделились, и представить то, что у нее запросили.")],
          [b("Exchange space", "Пространство обмена"), b("A request link an importer opens with its bank on one shipment file, for a limited period, to share documents both ways.", "Ссылка на запрос, которую импортер открывает со своим банком по одному досье поставки на ограниченный срок для обмена документами в обе стороны.")],
          [b("Uploaded content", "Загруженный контент"), b("Any content submitted to the Services, including documents, data entered into forms and messages.", "Любой контент, представленный в Сервисы, включая документы, данные, введенные в формы, и сообщения.")],
          [b("Ledger", "Реестр"), b("Sila's tamper-evident record of actions, whose fingerprints are anchored to a public distributed ledger.", "Защищенная от незаметного изменения запись действий Sila, отпечатки которой закрепляются в публичном распределенном реестре.")],
          [b("Electronic bill of lading, eBL", "Электронный коносамент, eBL"), b("A bill of lading issued, held and transferred as an electronic record in the Services or through an interoperable platform.", "Коносамент, выданный, хранимый и передаваемый как электронная запись в Сервисах или через совместимую платформу.")],
        ] },
      ],
    },
    {
      title: b("Accounts and credentials", "Учетные записи и учетные данные"),
      blocks: [
        { p: b("Each natural person must have their own account. You must not rent, sell, lend, transfer or share your credentials with anyone.", "У каждого физического лица должна быть своя учетная запись. Запрещается сдавать в аренду, продавать, одалживать, передавать свои учетные данные кому-либо или делиться ими.") },
        { p: b("Your password, second factor, passkeys and any other credential are confidential. You must keep them so, and tell us at once if you believe they have been used by someone else.", "Ваш пароль, второй фактор, ключи доступа и любые иные учетные данные конфиденциальны. Вы обязаны сохранять их в тайне и немедленно сообщить нам, если считаете, что ими воспользовался кто-то другой.") },
        { p: b("Acts done under your account are attributed to you and to the organisation in whose workspace you act.", "Действия, совершенные под вашей учетной записью, считаются совершенными вами и организацией, в рабочем пространстве которой вы действуете.") },
        { p: b("Sila may verify the identity of organisations and persons, including commercial registrations, licences and authorised signatories, to provide the Services, comply with the law and keep the platform secure. Sila may repeat verification at intervals or when the details change, and shows each organisation's verification status to the other parties on its files.", "Sila может проверять личность организаций и лиц, включая государственную регистрацию, лицензии и уполномоченных подписантов, чтобы предоставлять Сервисы, соблюдать закон и обеспечивать безопасность платформы. Sila может повторять проверку периодически или при изменении сведений и показывает статус проверки каждой организации другим сторонам ее досье.") },
        { p: b("Administrators decide who works in their organisation's workspace and in which role. Each organisation is responsible for the people it adds and for their compliance with these GT&C.", "Администраторы решают, кто работает в рабочем пространстве их организации и в какой роли. Каждая организация отвечает за добавленных ею людей и соблюдение ими настоящих ОУ.") },
        { p: b("You must not impersonate any person or organisation, create false identities or act through multiple entities to mislead.", "Запрещается выдавать себя за другое лицо или организацию, создавать ложные личности или действовать через несколько организаций с целью ввести в заблуждение.") },
      ],
    },
    {
      title: b("Request links and exchange spaces", "Ссылки на запросы и пространства обмена"),
      blocks: [
        { p: b("A request link lets the party it was sent to view what was shared with it and submit what was asked of it, without an account, until the request is done, closed or expires.", "Ссылка на запрос позволяет стороне, которой она отправлена, просмотреть то, чем с ней поделились, и представить запрошенное без учетной записи, пока запрос не выполнен, не закрыт или не истек.") },
        { p: b("Anyone who holds a request link can use it. Send a link only to the party it is meant for, and close it, or tell us, if it reaches anyone else.", "Ссылкой на запрос может воспользоваться любой, у кого она есть. Отправляйте ссылку только той стороне, которой она предназначена, и закройте ее или сообщите нам, если она попала к кому-то еще.") },
        { p: b("An exchange space ends on its expiry date or when the importer closes it. Access to what was shared through it ends with it; what the bank was asked to provide and did not becomes the importer's to provide again.", "Пространство обмена прекращается в дату окончания срока или когда импортер его закрывает. Вместе с ним прекращается доступ к тому, чем через него делились; то, что банк должен был представить и не представил, снова становится обязанностью импортера.") },
      ],
    },
    {
      title: b("Uploaded content", "Загруженный контент"),
      blocks: [
        { p: b("Uploaded content belongs to you or to your organisation. Sila does not rent, sell, trade, lend, lease, publicly display or create derivative works of uploaded content, except as these GT&C provide or as agreed with you.", "Загруженный контент принадлежит вам или вашей организации. Sila не сдает в аренду, не продает, не обменивает, не одалживает, не передает во временное пользование, не демонстрирует публично загруженный контент и не создает на его основе производные произведения, кроме случаев, предусмотренных настоящими ОУ или согласованных с вами.") },
        { p: b("You warrant that, to the best of your knowledge, what you upload is accurate and genuine, that you have the right to upload it, including any personal data it contains, and that it does not infringe anyone's rights.", "Вы гарантируете, что, насколько вам известно, загружаемое вами точно и подлинно, что вы вправе его загружать, включая содержащиеся в нем персональные данные, и что оно не нарушает чьих-либо прав.") },
        { p: b("You grant Sila a non-exclusive, royalty-free, worldwide licence to store, process, transmit, translate and display uploaded content as needed to provide the Services, in line with the releases, sharing and settings of the shipment file it belongs to. The licence ends when the content is deleted, subject to the retention set out in the Privacy policy.", "Вы предоставляете Sila неисключительную безвозмездную всемирную лицензию на хранение, обработку, передачу, перевод и отображение загруженного контента в объеме, необходимом для предоставления Сервисов, в соответствии с открытием, доступом и настройками досье поставки, к которому он относится. Лицензия прекращается при удалении контента с учетом сроков хранения, указанных в Политике конфиденциальности.") },
        { p: b("Uploaded content is shared only under the rules of its shipment file: documents reach the importer first, and other parties only as the importer releases them; the customs authority and approving agencies see a file only when it is shared with them.", "Загруженный контент открывается только по правилам его досье поставки: документы сначала поступают импортеру, а другим сторонам — только по мере открытия их импортером; таможенный орган и контролирующие органы видят досье, только когда оно им предоставлено.") },
        { p: b("Sila does not vouch for uploaded content, its accuracy, validity or fitness for any purpose. A correction adds a new version of a document; earlier versions remain on the record.", "Sila не ручается за загруженный контент, его точность, действительность или пригодность для какой-либо цели. Исправление добавляет новую версию документа; прежние версии остаются в записи.") },
        { p: b("Sila applies automated processing to uploaded content to provide the Services: security checks on files, the reading of a document into fields that its sender confirms, and checks that apply fixed rules to codes and confirmed fields. Uploaded content is not used to train models.", "Sila применяет к загруженному контенту автоматическую обработку для предоставления Сервисов: проверки безопасности файлов, считывание документа в поля, которые подтверждает его отправитель, и проверки, применяющие фиксированные правила к кодам и подтвержденным полям. Загруженный контент не используется для обучения моделей.") },
      ],
    },
    {
      title: b("Decisions of other bodies", "Решения других органов"),
      blocks: [
        { p: b("Sila makes no decision that belongs to the customs authority, a government agency, a bank, a carrier or any other party. Each makes its decision in its own system; Sila carries the request and records the decision with that body's reference.", "Sila не принимает решений, принадлежащих таможенному органу, государственному ведомству, банку, перевозчику или иной стороне. Каждый принимает свое решение в своей собственной системе; Sila передает запрос и записывает решение с номером этого органа.") },
        { p: b("Sila's checks and flags are fixed rules that help the parties prepare. They are not legal, tax, customs or financial advice, and do not guarantee clearance, release, payment or acceptance of any document.", "Проверки и отметки Sila — это фиксированные правила, помогающие сторонам подготовиться. Они не являются юридической, налоговой, таможенной или финансовой консультацией и не гарантируют выпуск товаров, оплату или принятие какого-либо документа.") },
        { p: b("Customs declarations are filed by the declarant or its customs representative in the customs authority's own system, and responsibility for a declaration remains with the declarant.", "Таможенные декларации подает в таможенный орган декларант или его таможенный представитель, и ответственность за декларацию остается за декларантом.") },
        { p: b("Under a documentary credit, the documents are examined by the banks under the credit's terms. Sila carries the documents and the banks' requests; it does not examine documents for a bank.", "При аккредитиве документы проверяют банки в соответствии с условиями аккредитива. Sila передает документы и запросы банков; она не проверяет документы за банк.") },
      ],
    },
    {
      title: b("Electronic signatures and records", "Электронные подписи и записи"),
      blocks: [
        { p: b("Consequential acts in the Services, such as sending a document, releasing it, approving a declaration or transferring an electronic bill of lading, are signed by the person who takes them, and the evidence of each signature is recorded.", "Значимые действия в Сервисах, такие как отправка документа, его открытие, подписание декларации или передача электронного коносамента, подписываются совершающим их лицом, и доказательства каждой подписи записываются.") },
        { p: b("You agree that signatures and records made in the Services may be relied on as evidence of the acts they record, to the extent permitted by the law on electronic transactions that applies to them.", "Вы соглашаетесь, что подписи и записи, сделанные в Сервисах, могут служить доказательством записанных в них действий в той мере, в какой это допускает применимый к ним закон об электронных сделках.") },
        { p: b("Each record is fingerprinted, and its fingerprint is anchored to a public distributed ledger. Fingerprints written to a public distributed ledger are permanent and cannot be removed; they contain no personal data and no uploaded content.", "У каждой записи есть отпечаток, который закрепляется в публичном распределенном реестре. Отпечатки, записанные в публичный распределенный реестр, постоянны и не могут быть удалены; они не содержат персональных данных и загруженного контента.") },
      ],
    },
    {
      title: b("Electronic bills of lading", "Электронные коносаменты"),
      blocks: [
        { p: b("Electronic bills of lading are issued in the Services by carriers and their agents, and title passes as the Services record a transfer from one holder to the next.", "Электронные коносаменты выдаются в Сервисах перевозчиками и их агентами, а права на груз переходят, когда Сервисы записывают передачу от одного держателя к следующему.") },
        { p: b("Sila is not a party to any contract of carriage. The legal effect of an electronic bill of lading depends on the contract of carriage and the law that applies to it.", "Sila не является стороной договора перевозки. Юридическое действие электронного коносамента зависит от договора перевозки и применимого к нему права.") },
        { p: b("Transfers to and from other electronic bill of lading platforms use published interoperability standards. Sila is not responsible for the operation of other platforms.", "Передача на другие платформы электронных коносаментов и с них осуществляется по опубликованным стандартам совместимости. Sila не отвечает за работу других платформ.") },
      ],
    },
    {
      title: b("Restrictions", "Ограничения"),
      blocks: [
        { p: b("Any conduct in connection with the Services that could cause loss, damage or harm to Sila or its users is prohibited, including:", "Запрещается любое поведение в связи с Сервисами, которое может причинить убытки, ущерб или вред Sila или ее пользователям, в том числе:") },
        { ul: [
          b("any unlawful use of the Services;", "любое незаконное использование Сервисов;"),
          b("uploading false, forged or altered documents;", "загрузка ложных, поддельных или измененных документов;"),
          b("any attempt to gain unauthorised access to the Services, or to the data, credentials or accounts of other users;", "любая попытка получить несанкционированный доступ к Сервисам либо к данным, учетным данным или учетным записям других пользователей;"),
          b("any attempt to circumvent the Services' restrictions or protections;", "любая попытка обойти ограничения или средства защиты Сервисов;"),
          b("data mining, scraping or extracting data from the Services with automated tools, except through the interfaces Sila provides for that purpose;", "извлечение и сбор данных из Сервисов автоматизированными средствами, кроме как через интерфейсы, которые Sila предоставляет для этой цели;"),
          b("uploading viruses or other malicious content;", "загрузка вирусов или иного вредоносного контента;"),
          b("using the Services, or their material, in a way that could damage Sila or harm other users.", "использование Сервисов или их материалов таким образом, который может нанести ущерб Sila или вред другим пользователям."),
        ] },
        { p: b("The Services may not be used by, or for the benefit of, persons subject to sanctions administered by the United Nations, the European Union, the United States of America or any authority with jurisdiction over Sila or its users. Sila screens the parties on its files against these lists, and may refuse, suspend or end any use that would breach them.", "Сервисы не могут использоваться лицами, на которых распространяются санкции ООН, Европейского союза, США или любого органа, юрисдикция которого распространяется на Sila или ее пользователей, или в их интересах. Sila проверяет стороны своих досье по этим спискам и может отказать в использовании, приостановить или прекратить любое использование, которое их нарушило бы.") },
      ],
    },
    {
      title: b("Usage data and aggregated data", "Данные об использовании и агрегированные данные"),
      blocks: [
        { p: b("Sila uses usage data and security and audit data to operate, secure and improve the Services, as described in the Privacy policy.", "Sila использует данные об использовании, а также данные безопасности и аудита для работы, защиты и улучшения Сервисов, как описано в Политике конфиденциальности.") },
        { p: b("Sila may compile anonymised, aggregated statistics from the use of the Services, such as the number of files or documents in a period. Aggregated data cannot identify an organisation or a person, and Sila may use it for any purpose.", "Sila может составлять обезличенную агрегированную статистику использования Сервисов, например число досье или документов за период. По агрегированным данным нельзя установить организацию или лицо, и Sila может использовать их для любых целей.") },
      ],
    },
    {
      title: b("Intellectual property", "Интеллектуальная собственность"),
      blocks: [
        { p: b("Sila owns, or is licensed to use, all intellectual property rights in the Services and their material. You receive a limited, non-exclusive, non-transferable right to use the Services in accordance with these GT&C.", "Sila принадлежат все права интеллектуальной собственности на Сервисы и их материалы, или она имеет лицензию на их использование. Вы получаете ограниченное, неисключительное, непередаваемое право пользоваться Сервисами в соответствии с настоящими ОУ.") },
      ],
    },
    {
      title: b("Fees", "Вознаграждение"),
      blocks: [
        { p: b("Some Services are free; others are subject to the fees set out in a separate written agreement or in a price list shown to you before you incur them.", "Некоторые Сервисы бесплатны; другие оплачиваются по тарифам, установленным отдельным письменным соглашением или прейскурантом, показанным вам до возникновения расходов.") },
        { p: b("Sila will give at least 30 days' notice before introducing a fee for a Service you already use free of charge.", "Sila уведомит не менее чем за 30 дней о введении платы за Сервис, которым вы уже пользуетесь бесплатно.") },
      ],
    },
    {
      title: b("Third-party services", "Сервисы третьих лиц"),
      blocks: [
        { p: b("Some functions of the Services rely on third-party services, such as e-mail delivery, public registries and sanctions lists, automated document reading, a public distributed ledger network, other electronic bill of lading platforms and the systems of public authorities. Sila transmits to them only the data each function needs, in accordance with the Privacy policy.", "Некоторые функции Сервисов используют сервисы третьих лиц, такие как доставка электронной почты, публичные реестры и санкционные списки, автоматическое считывание документов, сеть публичного распределенного реестра, другие платформы электронных коносаментов и системы государственных органов. Sila передает им только данные, необходимые для каждой функции, в соответствии с Политикой конфиденциальности.") },
        { p: b("Where Sila selects a third-party service, it exercises due care in that selection, but is not liable for the performance of the service or its outcomes. Where Sila is required by law or circumstance to use a particular service, Sila is not liable for its availability, performance or outcomes.", "Выбирая сервис третьего лица, Sila проявляет должную осмотрительность, но не отвечает за его работу и результаты. Если закон или обстоятельства обязывают Sila использовать определенный сервис, Sila не отвечает за его доступность, работу и результаты.") },
      ],
    },
    {
      title: b("Disclaimer of warranties and limitation of liability", "Отказ от гарантий и ограничение ответственности"),
      blocks: [
        { p: b("To the extent permitted by law, the Services are provided \"as is\" and \"as available\", and Sila makes no express or implied representations or warranties of any kind about them.", "В пределах, допускаемых законом, Сервисы предоставляются «как есть» и «по мере доступности», и Sila не дает в отношении них никаких явных или подразумеваемых заверений или гарантий.") },
        { p: b("Complete security on the internet is not possible. Sila takes reasonable measures, in line with industry standards, to secure the Services; you are responsible for the security of your own credentials and devices.", "Полная безопасность в интернете невозможна. Sila принимает разумные меры в соответствии с отраслевыми стандартами для защиты Сервисов; вы отвечаете за безопасность своих учетных данных и устройств.") },
        { p: b("To the fullest extent permitted by law, Sila, its officers, employees and contractors are not liable for any indirect, incidental, special, punitive or consequential damages, or for loss of profits, revenue, data, use or business, arising out of or in connection with the Services, however caused, even if advised of the possibility of such damages. Sila is not liable for the decisions of the customs authority, government agencies, banks, carriers or other parties.", "В максимальной степени, допускаемой законом, Sila, ее руководители, работники и подрядчики не несут ответственности за косвенные, случайные, особые, штрафные или последующие убытки, а также за упущенную прибыль, выручку, утрату данных, возможности использования или деловых возможностей, возникшие из Сервисов или в связи с ними, по какой бы причине они ни возникли, даже если было сообщено о возможности таких убытков. Sila не отвечает за решения таможенного органа, государственных ведомств, банков, перевозчиков или иных сторон.") },
        { p: b("If an exclusion of liability is found unenforceable, in whole or in part, liability is limited to the fullest extent the law allows. Nothing in these GT&C excludes or limits a liability that cannot be excluded or limited by law.", "Если исключение ответственности будет признано полностью или частично неисполнимым, ответственность ограничивается в максимальной степени, допускаемой законом. Ничто в настоящих ОУ не исключает и не ограничивает ответственность, которая не может быть исключена или ограничена по закону.") },
        { p: b("Sila is not liable for the Services being unavailable, or for a delay or failure in performance, caused by events beyond its reasonable control.", "Sila не отвечает за недоступность Сервисов, задержку или неисполнение, вызванные событиями вне ее разумного контроля.") },
      ],
    },
    {
      title: b("Indemnification", "Возмещение"),
      blocks: [
        { p: b("You agree to indemnify Sila against any damages, liabilities, costs, claims and expenses arising out of your breach of these GT&C or your misuse of the Services.", "Вы обязуетесь возместить Sila любой ущерб, обязательства, расходы, требования и издержки, возникшие из нарушения вами настоящих ОУ или злоупотребления Сервисами.") },
      ],
    },
    {
      title: b("Personal data protection", "Защита персональных данных"),
      blocks: [
        { p: b("Sila processes personal data in accordance with the [Privacy policy](/privacy/) and the data protection law that applies to it.", "Sila обрабатывает персональные данные в соответствии с [Политикой конфиденциальности](/privacy/) и применимым к ней законодательством о защите данных.") },
        { p: b("For account, sign-in, security and audit data, Sila acts as data controller. For uploaded content, Sila processes personal data on behalf of the organisations that submit and release it, which are responsible for having a lawful basis to do so.", "В отношении данных учетной записи, входа, безопасности и аудита Sila выступает оператором. В отношении загруженного контента Sila обрабатывает персональные данные по поручению организаций, которые его представляют и открывают и которые отвечают за наличие законного основания для этого.") },
      ],
    },
    {
      title: b("Suspension and termination", "Приостановление и прекращение"),
      blocks: [
        { p: b("Sila may limit, suspend or end a user's or an organisation's access to the Services if:", "Sila может ограничить, приостановить или прекратить доступ пользователя или организации к Сервисам, если:") },
        { ul: [
          b("it is necessary to prevent harm to the Services, their users or any system;", "это необходимо для предотвращения вреда Сервисам, их пользователям или какой-либо системе;"),
          b("the user attempts to access or use the Services without authorisation, including any attempt to reach data of other users;", "пользователь пытается получить доступ к Сервисам или использовать их без разрешения, включая любую попытку добраться до данных других пользователей;"),
          b("the user uses the Services contrary to their purpose or to the law;", "пользователь использует Сервисы вопреки их назначению или закону;"),
          b("the user breaches these GT&C.", "пользователь нарушает настоящие ОУ."),
        ] },
        { p: b("You may stop using the Services at any time, and an organisation's administrator may close its workspace. Records that must be kept are kept for the periods set out in the Privacy policy.", "Вы можете прекратить пользоваться Сервисами в любое время, а администратор организации может закрыть ее рабочее пространство. Записи, которые необходимо хранить, хранятся в течение сроков, указанных в Политике конфиденциальности.") },
      ],
    },
    {
      title: b("Severability", "Делимость положений"),
      blocks: [
        { p: b("If any provision of these GT&C is void, invalid or unenforceable, the remaining provisions remain in full force and effect.", "Если какое-либо положение настоящих ОУ ничтожно, недействительно или неисполнимо, остальные положения сохраняют полную силу.") },
      ],
    },
    {
      title: b("Assignment", "Уступка"),
      blocks: [
        { p: b("Sila may assign or transfer its rights and obligations under these GT&C, and subcontract their performance. You may not assign or transfer your rights or obligations under these GT&C without Sila's written consent.", "Sila может уступить или передать свои права и обязанности по настоящим ОУ и поручить их исполнение субподрядчикам. Вы не вправе уступать или передавать свои права или обязанности по настоящим ОУ без письменного согласия Sila.") },
      ],
    },
    {
      title: b("Amendments", "Изменения"),
      blocks: [
        { p: b("Sila may amend these GT&C. Unless stated otherwise, amended GT&C take effect 30 days after they are published on the Sila website, and Sila notifies users of material changes in the Services or by e-mail. Continuing to use the Services after that date means accepting the amended GT&C.", "Sila может изменять настоящие ОУ. Если не указано иное, измененные ОУ вступают в силу через 30 дней после их публикации на сайте Sila, и Sila уведомляет пользователей о существенных изменениях в Сервисах или по электронной почте. Продолжение использования Сервисов после этой даты означает принятие измененных ОУ.") },
      ],
    },
    {
      title: b("Governing law and jurisdiction", "Применимое право и подсудность"),
      blocks: [
        { p: b("These GT&C are governed by and interpreted under the laws of the Russian Federation.", "Настоящие ОУ регулируются и толкуются в соответствии с законодательством Российской Федерации.") },
        { p: b("The Arbitrazh Court of the City of Moscow has exclusive jurisdiction over any dispute arising out of or in connection with these GT&C, including their breach, termination or validity.", "Любой спор, возникающий из настоящих ОУ или в связи с ними, включая их нарушение, прекращение или действительность, подлежит рассмотрению в Арбитражном суде города Москвы.") },
      ],
    },
    {
      title: b("Disclaimers", "Оговорки"),
      blocks: [
        { p: b("Nothing in these GT&C or in the Services is legal advice, or advice of any other kind.", "Ничто в настоящих ОУ или в Сервисах не является юридической или иной консультацией.") },
        { p: b("The Services may include links to other websites, provided for convenience. They do not imply that Sila endorses those websites, and Sila is not responsible for their content.", "Сервисы могут содержать ссылки на другие сайты для удобства. Они не означают, что Sila одобряет эти сайты, и Sila не отвечает за их содержание.") },
        { p: b("For questions about these GT&C, contact us at {email}.", "С вопросами о настоящих ОУ пишите нам по адресу {email}.") },
      ],
    },
  ],
};
