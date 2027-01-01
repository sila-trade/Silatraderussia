# Message catalogue

Every notice and e-mail Sila sends about a file, by who is told. Generated from `server/test/spec/messages.json`
(`scripts/messages/merge.mjs`), which every walk is checked against. `{file}`, `{goods}`, `{name}`, `{ref}`, `{date}` and `{n}` stand
for the file's particulars.

## To the agent (38)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive | {name} просит вас выдать документ «коносамент» в {name}; также выдайте деливери-ордер по прибытии товаров | notice only |
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive · {file} | {name} просит вас выдать документ «коносамент» в {name}; также выдайте деливери-ордер по прибытии товаров · {file} | bill_of_lading |
| {name} asks you to send the bill of lading; you also issue the delivery order once the goods arrive | {name} просит вас отправить документ «коносамент»; также выдайте деливери-ордер по прибытии товаров | notice only |
| {name} asks you to send the bill of lading; you also issue the delivery order once the goods arrive · {file} | {name} просит вас отправить документ «коносамент»; также выдайте деливери-ордер по прибытии товаров · {file} | documents_asked |
| {name} asks you to send the sea waybill; you also issue the delivery order once the goods arrive | {name} просит вас отправить документ «морская накладная»; также выдайте деливери-ордер по прибытии товаров | notice only |
| {name} asks you to send the sea waybill; you also issue the delivery order once the goods arrive · {file} | {name} просит вас отправить документ «морская накладная»; также выдайте деливери-ордер по прибытии товаров · {file} | documents_asked |
| {name} corrected the shipment's details · {file} | Компания {name} исправила сведения о поставке · {file} | update |
| {name} declined the order · {file} | Компания {name} отклонила заказ · {file} | decision, declined |
| {name} endorsed the bill of lading to {name} · {file} | {name} индоссировал документ «коносамент» в пользу компании {name} · {file} | update |
| {name} gave its release to you for {name} · {file} | {name} передал распоряжение о выдаче груза вам для компании {name} · {file} | update |
| {name} gave its release to you for Kolos Foods, Russia · {file} | {name} передал распоряжение о выдаче груза вам для компании Kolos Foods, Russia · {file} | update |
| {name} had the bill of lading released by telex · {file} | Компания {name} оформила телекс-релиз: коносамент · {file} | update |
| {name} handed you an original bill of lading · {file} | Компания {name} передала вам оригинал документа «коносамент» · {file} | update |
| {name} issued a shipping guarantee for {name} · {file} | {name} выдал гарантию на выдачу груза по просьбе компании {name} · {file} | update |
| {name} names you as the forwarder's agent at the port | Компания {name} указала вас в досье. Роль: агент экспедитора в порту | notice only |
| {name} names you as the forwarder's agent at the port · {file} | Компания {name} указала вас в досье. Роль: агент экспедитора в порту · {file} | documents_asked |
| {name} names you as the shipping agent | Компания {name} указала вас в досье. Роль: морской агент | notice only |
| {name} names you as the shipping agent · {file} | Компания {name} указала вас в досье. Роль: морской агент · {file} | documents_asked |
| {name} needs your bill of lading | {name} запрашивает у вас документ «коносамент» | notice only |
| {name} needs your bill of lading · {file} | {name} запрашивает у вас документ «коносамент» · {file} | documents_asked, update |
| {name} needs your delivery order | {name} запрашивает у вас документ «деливери-ордер» | notice only |
| {name} needs your delivery order · {file} | {name} запрашивает у вас документ «деливери-ордер» · {file} | documents_asked |
| {name} needs your sea waybill | {name} запрашивает у вас документ «морская накладная» | notice only |
| {name} needs your sea waybill · {file} | {name} запрашивает у вас документ «морская накладная» · {file} | documents_asked |
| {name}'s bank issued a shipping guarantee · {file} | Банк компании {name} выдал гарантию на выдачу груза · {file} | update |
| Bill of lading amended · {file} | Коносамент: внесены изменения · {file} | bill_of_lading |
| Cancelled · {file} | Досье отменено · {file} | update |
| Codes confirmed · {file} | Коды подтверждены · {file} | notice only |
| Draft eBL approved · {file} | Проект электронного коносамента согласован · {file} | bill_of_lading |
| eBL endorsed · {file} | Электронный коносамент: индоссирован · {file} | notice only |
| eBL handed over · {file} | Электронный коносамент: вручен · {file} | notice only |
| eBL not taken by WAVE · {file} | Платформа WAVE не приняла электронный коносамент · {file} | notice only |
| eBL now held on WAVE · {file} | Электронный коносамент теперь находится на платформе WAVE · {file} | notice only |
| eBL surrendered to you for delivery · {file} | Вам сдан электронный коносамент для выдачи груза · {file} | ebl |
| eBL switched to paper · {file} | eBL переведен на бумажный носитель · {file} | bank |
| eBL transferred · {file} | Электронный коносамент: передан · {file} | notice only |
| Original bills of lading received · {file} | Оригиналы коносаментов получены · {file} | update |
| Paper originals asked · {file} | Запрошены бумажные оригиналы · {file} | notice only |

## To the asked (1)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you for a document · {file} | {name} запрашивает у вас документ · {file} | documents_asked |

## To the broker (185)

| English | Russian | E-mail |
|---|---|---|
| {name} accepted the order | Компания {name} приняла заказ | notice only |
| {name} accepted the order · {file} | Компания {name} приняла заказ · {file} | update |
| {name} asks for {n} documents | {name} запрашивает: {n} документа | notice only |
| {name} asks for {n} documents · {file} | {name} запрашивает: {n} документа · {file} | question |
| {name} asks for the amended commercial invoice | {name} запрашивает: «Измененный документ: коммерческий инвойс» | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} запрашивает: «Измененный документ: коммерческий инвойс» · {file} | question |
| {name} asks you to clear shipment {file} | {name} просит вас оформить поставку {file} | appointment_asked |
| {name} confirmed your payment arrived · {file} | Компания {name} подтвердила поступление вашего платежа · {file} | update |
| {name} corrected the shipment's details · {file} | Компания {name} исправила сведения о поставке · {file} | update |
| {name} declined the bill of lading · {file} | {name}: отказ — коносамент · {file} | declined |
| {name} declined the booking · {file} | {name}: отказ — бронирование · {file} | declined |
| {name} declined the delivery order · {file} | {name}: отказ — деливери-ордер · {file} | declined |
| {name} declined the order · {file} | Компания {name} отклонила заказ · {file} | decision, declined |
| {name} declined the sea waybill · {file} | {name}: отказ — морская накладная · {file} | declined |
| {name} gave the shipment to a new broker · {file} | Компания {name} передала поставку новому таможенному представителю · {file} | appointment_answered |
| {name} had the bill of lading released by telex · {file} | Компания {name} оформила телекс-релиз: коносамент · {file} | update |
| {name} is active on {name} again · {file} | Доступ компании {name} к {name} восстановлен · {file} | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Список Совета Безопасности ООН · {file} | update |
| {name} is suspended on {name} · {file} | Доступ компании {name} к {name} приостановлен · {file} | update |
| {name} marked the goods released by customs · {file} | Компания {name} отметила выпуск товаров · {file} | goods_released, update |
| {name} needs {n} documents | {name} запрашивает {n} документа / {name} запрашивает {n} документов | notice only |
| {name} needs {n} documents · {file} | {name} запрашивает {n} документа · {file} / {name} запрашивает {n} документов · {file} | documents_asked, update |
| {name} needs your {name} contract | {name} запрашивает у вас документ «внешнеторговый контракт» | notice only |
| {name} needs your {name} contract · {file} | {name} запрашивает у вас документ «внешнеторговый контракт» · {file} | update |
| {name} needs your air waybill | {name} запрашивает у вас документ «авиагрузовая накладная» | notice only |
| {name} needs your air waybill · {file} | {name} запрашивает у вас документ «авиагрузовая накладная» · {file} | documents_asked, update |
| {name} needs your bill of lading | {name} запрашивает у вас документ «коносамент» | notice only |
| {name} needs your bill of lading · {file} | {name} запрашивает у вас документ «коносамент» · {file} | documents_asked, update |
| {name} needs your delivery order | {name} запрашивает у вас документ «деливери-ордер» | notice only |
| {name} needs your delivery order · {file} | {name} запрашивает у вас документ «деливери-ордер» · {file} | documents_asked |
| {name} needs your freight invoice | {name} запрашивает у вас документ «счет за фрахт» | notice only |
| {name} needs your freight invoice · {file} | {name} запрашивает у вас документ «счет за фрахт» · {file} | documents_asked, update |
| {name} needs your import permit ({name}) | {name} запрашивает у вас документ «разрешение на ввоз ({name})» | notice only |
| {name} needs your import permit ({name}) · {file} | {name} запрашивает у вас документ «разрешение на ввоз ({name})» · {file} | update |
| {name} needs your sales contract | {name} запрашивает у вас документ «внешнеторговый контракт» | notice only |
| {name} needs your sales contract · {file} | {name} запрашивает у вас документ «внешнеторговый контракт» · {file} | update |
| {name} recorded goods returned after processing abroad · {file} | Компания {name} внесла в досье: товары после переработки вне таможенной территории · {file} | update |
| {name} recorded the charter capital contribution exemption · {file} | Компания {name} внесла в досье: вклад в уставный капитал · {file} | update |
| {name} recorded the defence and security exemption · {file} | Компания {name} внесла в досье: освобождение для нужд обороны и безопасности · {file} | update |
| {name} recorded the diplomatic exemption · {file} | Компания {name} внесла в досье: дипломатическое освобождение · {file} | update |
| {name} recorded the VAT exemption for process equipment · {file} | Компания {name} внесла в досье: освобождение от НДС: технологическое оборудование без российских аналогов · {file} | update |
| {name} sent the {named} you asked for · {file} | Компания {name} направила запрошенный вами документ «{named}» · {file} | update |
| {name} sent the original bills of lading back · {file} | Компания {name} вернула оригиналы коносамента · {file} | update |
| {name} sent the originals · {file} | Компания {name} направила оригиналы · {file} | bank_act, update |
| {name} sent you {n} documents · {file} | Компания {name} направила вам {n} документа · {file} / Компания {name} направила вам {n} документов · {file} | released |
| {name} sent you the {name} contract · {file} | Компания {name} направила вам документ «внешнеторговый контракт» · {file} | released |
| {name} sent you the {named} · {file} | Компания {name} направила вам документ «{named}» · {file} | released |
| {name} sent you the air waybill · {file} | Компания {name} направила вам документ «авиагрузовая накладная» · {file} | released |
| {name} sent you the bank transfer confirmation ({ref}) · {file} | Компания {name} направила вам документ «подтверждение банковского перевода ({ref})» · {file} | released |
| {name} sent you the bill of lading · {file} | Компания {name} направила вам документ «коносамент» · {file} | released |
| {name} sent you the certificate of conformity (EAEU technical regulations) · {file} | Компания {name} направила вам документ «сертификат соответствия (технические регламенты ЕАЭС)» · {file} | released |
| {name} sent you the certificate of origin · {file} | Компания {name} направила вам документ «сертификат о происхождении товара» · {file} | released |
| {name} sent you the certificate of origin, form {ref} · {file} | Компания {name} направила вам документ «сертификат о происхождении товара формы {ref}» · {file} | released |
| {name} sent you the certificate of origin, form A · {file} | Компания {name} направила вам документ «сертификат о происхождении товара формы «А»» · {file} | released |
| {name} sent you the certificate of origin, form EAE · {file} | Компания {name} направила вам документ «сертификат о происхождении товара формы EAE» · {file} | released |
| {name} sent you the certificate of origin, form EAM · {file} | Компания {name} направила вам документ «сертификат о происхождении товара формы EAM» · {file} | released |
| {name} sent you the certificate of origin, form EAV · {file} | Компания {name} направила вам документ «сертификат о происхождении товара формы EAV» · {file} | released |
| {name} sent you the certificate of state registration ({name}) · {file} | Компания {name} направила вам документ «свидетельство о государственной регистрации ({name})» · {file} | released |
| {name} sent you the charter party bill of lading · {file} | Компания {name} направила вам документ «чартерный коносамент» · {file} | released |
| {name} sent you the CITES permit · {file} | Компания {name} направила вам документ «разрешение СИТЕС» · {file} | released |
| {name} sent you the classification decision for goods in disassembled form · {file} | Компания {name} направила вам документ «решение о классификации товара в несобранном или разобранном виде» · {file} | released |
| {name} sent you the commercial invoice · {file} | Компания {name} направила вам документ «коммерческий инвойс» · {file} | released |
| {name} sent you the contract of carriage · {file} | Компания {name} направила вам документ «договор перевозки груза» · {file} | released |
| {name} sent you the corrected air waybill · {file} | Компания {name} направила вам исправленный документ «авиагрузовая накладная» · {file} | released |
| {name} sent you the corrected bank transfer confirmation · {file} | Компания {name} направила вам исправленный документ «подтверждение банковского перевода» · {file} | released |
| {name} sent you the corrected bank transfer confirmation ({ref}) · {file} | Компания {name} направила вам исправленный документ «подтверждение банковского перевода ({ref})» · {file} | released |
| {name} sent you the corrected bill of lading · {file} | Компания {name} направила вам исправленный документ «коносамент» · {file} | released |
| {name} sent you the corrected certificate of conformity (EAEU technical regulations) · {file} | Компания {name} направила вам исправленный документ «сертификат соответствия (технические регламенты ЕАЭС)» · {file} | released |
| {name} sent you the corrected certificate of origin, form EAV · {file} | Компания {name} направила вам исправленный документ «сертификат о происхождении товара формы EAV» · {file} | released |
| {name} sent you the corrected commercial invoice · {file} | Компания {name} направила вам исправленный документ «коммерческий инвойс» · {file} | released |
| {name} sent you the corrected declaration of conformity (EAEU technical regulations) · {file} | Компания {name} направила вам исправленный документ «декларация о соответствии (технические регламенты ЕАЭС)» · {file} | released |
| {name} sent you the corrected proforma invoice (no commercial value) · {file} | Компания {name} направила вам исправленный документ «проформа-инвойс (без коммерческой ценности)» · {file} | released |
| {name} sent you the corrected rail consignment note (CIM / SMGS) · {file} | Компания {name} направила вам исправленный документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | released |
| {name} sent you the corrected road consignment note (CMR) · {file} | Компания {name} направила вам исправленный документ «международная товарно-транспортная накладная (CMR)» · {file} | released |
| {name} sent you the corrected sales contract · {file} | Компания {name} направила вам исправленный документ «внешнеторговый контракт» · {file} | released |
| {name} sent you the corrected sea waybill · {file} | Компания {name} направила вам исправленный документ «морская накладная» · {file} | released |
| {name} sent you the declaration of conformity (EAEU technical regulations) · {file} | Компания {name} направила вам документ «декларация о соответствии (технические регламенты ЕАЭС)» · {file} | released |
| {name} sent you the documents of direct delivery: route, transshipment, through transport document · {file} | Компания {name} направила вам документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | released |
| {name} sent you the electronic bill of lading (eBL) · {file} | Компания {name} направила вам документ «электронный коносамент (eBL)» · {file} | released |
| {name} sent you the freight forwarding contract · {file} | Компания {name} направила вам документ «договор транспортной экспедиции» · {file} | released |
| {name} sent you the freight invoice · {file} | Компания {name} направила вам документ «счет за фрахт» · {file} | released |
| {name} sent you the import permit ({name}) · {file} | Компания {name} направила вам документ «разрешение на ввоз ({name})» · {file} | released |
| {name} sent you the inspection certificate · {file} | Компания {name} направила вам документ «сертификат инспекции» · {file} | released |
| {name} sent you the insurance certificate or policy · {file} | Компания {name} направила вам документ «страховой сертификат или полис» · {file} | released |
| {name} sent you the multimodal bill of lading · {file} | Компания {name} направила вам документ «мультимодальный коносамент» · {file} | released |
| {name} sent you the packing list · {file} | Компания {name} направила вам документ «упаковочный лист» · {file} | released |
| {name} sent you the phytosanitary certificate · {file} | Компания {name} направила вам документ «фитосанитарный сертификат» · {file} | released |
| {name} sent you the proforma invoice (no commercial value) · {file} | Компания {name} направила вам документ «проформа-инвойс (без коммерческой ценности)» · {file} | released |
| {name} sent you the rail consignment note (CIM / SMGS) · {file} | Компания {name} направила вам документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | released |
| {name} sent you the registration certificate (medicine or medical device) · {file} | Компания {name} направила вам документ «регистрационное удостоверение (лекарственный препарат или медицинское изделие)» · {file} | released |
| {name} sent you the road consignment note (CMR) · {file} | Компания {name} направила вам документ «международная товарно-транспортная накладная (CMR)» · {file} | released |
| {name} sent you the sales contract · {file} | Компания {name} направила вам документ «внешнеторговый контракт» · {file} | released |
| {name} sent you the sea waybill · {file} | Компания {name} направила вам документ «морская накладная» · {file} | released |
| {name} sent you the TIR carnet · {file} | Компания {name} направила вам документ «книжка МДП» · {file} | released |
| {name} sent you the TIR certificate of approval of the vehicle · {file} | Компания {name} направила вам документ «свидетельство о допущении транспортного средства к перевозке под таможенными пломбами» · {file} | released |
| {name} sent you the vehicle lease agreement · {file} | Компания {name} направила вам документ «договор аренды транспортного средства» · {file} | released |
| {name} sent you the vehicle registration documents · {file} | Компания {name} направила вам документы на транспортное средство · {file} | released |
| {name} sent you the vehicle type approval (ОТТС) or design safety certificate (СБКТС) · {file} | Компания {name} направила вам документ «одобрение типа транспортного средства (ОТТС) или СБКТС» · {file} | released |
| {name} sent you the veterinary certificate · {file} | Компания {name} направила вам документ «ветеринарный сертификат» · {file} | released |
| {name} sent you the weight certificate · {file} | Компания {name} направила вам документ «сертификат веса» · {file} | released |
| {name} was removed from {name} · {file} | Компания {name} удалена из {name} · {file} | update |
| {name}'s bank issued a shipping guarantee · {file} | Банк компании {name} выдал гарантию на выдачу груза · {file} | update |
| Air waybill submitted · {file} | Представлено: авиагрузовая накладная · {file} | received |
| Air waybill: {name} sends it | Авиагрузовая накладная: направляет {name} | notice only |
| Air waybill: {name} sends it · {file} | Авиагрузовая накладная: направляет {name} · {file} | update |
| Amended commercial invoice: {name} sends it | Измененный документ: коммерческий инвойс: направляет {name} | notice only |
| Amended commercial invoice: {name} sends it · {file} | Измененный документ: коммерческий инвойс: направляет {name} · {file} | update |
| Amendment {n} to letter of credit {ref} from {name} · {file} | Изменение № {n} к документу «аккредитив» {ref} от банка {name} · {file} | bank_decision, update |
| Beneficiary's certificate submitted · {file} | Представлено: сертификат бенефициара · {file} | received |
| Bill of exchange submitted · {file} | Представлено: переводной вексель · {file} | received |
| Bill of lading amended · {file} | Коносамент: внесены изменения · {file} | bill_of_lading |
| Bill of lading submitted · {file} | Представлено: коносамент · {file} | received |
| Bill of lading: {name} issues it in {name} · {file} | Коносамент: выдает {name} в {name} · {file} | notice only |
| Bill of lading: {name} sends it | Коносамент: направляет {name} | notice only |
| Bill of lading: {name} sends it · {file} | Коносамент: направляет {name} · {file} | update |
| Cancelled · {file} | Досье отменено · {file} | update |
| Certificate of origin submitted · {file} | Представлено: сертификат о происхождении товара · {file} | received |
| Certificate of origin, form {ref} submitted · {file} | Представлено: сертификат о происхождении товара формы {ref} · {file} | received |
| Certificate of origin, form A submitted · {file} | Представлено: сертификат о происхождении товара формы «А» · {file} | received |
| Charter party bill of lading: {name} sends it | Чартерный коносамент: направляет {name} | notice only |
| Charter party bill of lading: {name} sends it · {file} | Чартерный коносамент: направляет {name} · {file} | update |
| Commercial invoice corrected · {file} | Исправлено: коммерческий инвойс · {file} | update |
| Commercial invoice: {name} sends it | Коммерческий инвойс: направляет {name} | notice only |
| Commercial invoice: {name} sends it · {file} | Коммерческий инвойс: направляет {name} · {file} | update |
| Contract of carriage submitted · {file} | Представлено: договор перевозки груза · {file} | received |
| Customs asks · {file} | Таможня: новый вопрос · {file} | question |
| Customs replied · {file} | Получен ответ: Таможня · {file} | question |
| Delivery order submitted · {file} | Представлено: деливери-ордер · {file} | received |
| Delivery order: {name} sends it | Деливери-ордер: направляет {name} | notice only |
| Delivery order: {name} sends it · {file} | Деливери-ордер: направляет {name} · {file} | update |
| Documents needed changed · {file} | Изменился перечень необходимых документов · {file} | notice only |
| Documents of direct delivery: route, transshipment, through transport document submitted · {file} | Представлено: документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | received |
| Documents of direct delivery: route, transshipment, through transport document: {name} sends it | Документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ: направляет {name} | notice only |
| eBL endorsed · {file} | Электронный коносамент: индоссирован · {file} | notice only |
| eBL handed over · {file} | Электронный коносамент: вручен · {file} | notice only |
| eBL not taken by WAVE · {file} | Платформа WAVE не приняла электронный коносамент · {file} | notice only |
| eBL now held on WAVE · {file} | Электронный коносамент теперь находится на платформе WAVE · {file} | notice only |
| eBL surrender accepted · {file} | Сдача электронного коносамента принята · {file} | ebl |
| eBL surrendered for delivery · {file} | Электронный коносамент сдан для выдачи груза · {file} | notice only |
| eBL surrendered to {name} · {file} | Электронный коносамент сдан: {name} · {file} | notice only |
| eBL switched to paper · {file} | eBL переведен на бумажный носитель · {file} | bank |
| eBL transferred · {file} | Электронный коносамент: передан · {file} | notice only |
| Forwarder: {name} sends the transport document · {file} | Экспедитор: {name} отправляет транспортный документ · {file} | notice only |
| Freight forwarding contract submitted · {file} | Представлено: договор транспортной экспедиции · {file} | received |
| Freight invoice submitted · {file} | Представлено: счет за фрахт · {file} | received |
| Freight invoice: {name} sends it | Счет за фрахт: направляет {name} | notice only |
| Freight invoice: {name} sends it · {file} | Счет за фрахт: направляет {name} · {file} | update |
| How the goods travel · {file} | Способ перевозки · {file} | update |
| Import ban lifted: {name} act {ref} · {file} | Снято: Запрет ввоза (решение {name} {ref}) · {file} | update |
| Import ban on the goods: {name} act {ref} · {file} | Запрет ввоза в отношении товаров: решение {name} {ref} · {file} | update |
| Inspection certificate submitted · {file} | Представлено: сертификат инспекции · {file} | received |
| Insurance certificate submitted · {file} | Представлено: страховой сертификат · {file} | received |
| Letter of credit {ref} issued by {name} · {file} | Аккредитив {ref} открыт банком {name} · {file} | bank_decision, update |
| Message from {name} · {file} | Сообщение от компании {name} · {file} | message |
| Multimodal bill of lading: {name} sends it | Мультимодальный коносамент: направляет {name} | notice only |
| Multimodal bill of lading: {name} sends it · {file} | Мультимодальный коносамент: направляет {name} · {file} | update |
| New dates · {file} | Новые даты · {file} | update |
| Original bills of lading received · {file} | Оригиналы коносаментов получены · {file} | update |
| Packing list submitted · {file} | Представлено: упаковочный лист · {file} | received |
| Paper originals asked · {file} | Запрошены бумажные оригиналы · {file} | notice only |
| Phytosanitary certificate submitted · {file} | Представлено: фитосанитарный сертификат · {file} | received |
| Precautionary measure on the goods: {name} act {ref} · {file} | Мера предосторожности в отношении товаров: решение {name} {ref} · {file} | update |
| Proforma invoice (no commercial value) corrected · {file} | Исправлено: проформа-инвойс (без коммерческой ценности) · {file} | update |
| Proforma invoice (no commercial value) submitted · {file} | Представлено: проформа-инвойс (без коммерческой ценности) · {file} | received |
| Proforma invoice (no commercial value): {name} sends it | Проформа-инвойс (без коммерческой ценности): направляет {name} | notice only |
| Proforma invoice (no commercial value): {name} sends it · {file} | Проформа-инвойс (без коммерческой ценности): направляет {name} · {file} | update |
| Proforma invoice submitted · {file} | Представлено: проформа-инвойс · {file} | received |
| Rail consignment note (CIM / SMGS) submitted · {file} | Представлено: железнодорожная накладная (ЦИМ / СМГС) · {file} | received |
| Rail consignment note (CIM / SMGS): {name} sends it | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} | notice only |
| Rail consignment note (CIM / SMGS): {name} sends it · {file} | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} · {file} | update |
| Ready to declare · {file} | Готово к декларированию · {file} | ready |
| Road consignment note (CMR) submitted · {file} | Представлено: международная товарно-транспортная накладная (CMR) · {file} | received |
| Road consignment note (CMR): {name} sends it | Международная товарно-транспортная накладная (CMR): направляет {name} | notice only |
| Road consignment note (CMR): {name} sends it · {file} | Международная товарно-транспортная накладная (CMR): направляет {name} · {file} | update |
| Sea waybill submitted · {file} | Представлено: морская накладная · {file} | received |
| Sea waybill: {name} sends it | Морская накладная: направляет {name} | notice only |
| Sea waybill: {name} sends it · {file} | Морская накладная: направляет {name} · {file} | update |
| The goods arrived: notify customs of their placement · {file} | Товары прибыли: уведомите таможню о размещении · {file} | reminder |
| TIR carnet submitted · {file} | Представлено: книжка МДП · {file} | received |
| TIR certificate of approval of the vehicle submitted · {file} | Представлено: свидетельство о допущении транспортного средства к перевозке под таможенными пломбами · {file} | received |
| Transit declaration: {name} sends it | Транзитная декларация: направляет {name} | notice only |
| Transit declaration: {name} sends it · {file} | Транзитная декларация: направляет {name} · {file} | update |
| Vehicle lease agreement submitted · {file} | Представлено: договор аренды транспортного средства · {file} | received |
| Vehicle registration documents submitted · {file} | Представлено: документы на транспортное средство · {file} | received |
| Veterinary certificate submitted · {file} | Представлено: ветеринарный сертификат · {file} | received |

## To the clearance (3)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to arrange the customs clearance | {name} просит вас организовать таможенное оформление | notice only |
| {name} asks you to arrange the customs clearance · {file} | {name} просит вас организовать таможенное оформление · {file} | clearance_asked |
| Cancelled · {file} | Досье отменено · {file} | update |

## To the customs (12)

| English | Russian | E-mail |
|---|---|---|
| {name} sent the file to you again · {file} | Компания {name} снова направила вам досье · {file} | notice only |
| {name} withdrew the file · {file} | Компания {name} отозвала досье · {file} | notice only |
| Cancelled · {file} | Досье отменено · {file} | update |
| Changed after the review · {file} | Изменено после проверки · {file} | notice only |
| Declaration approved · {file} | Декларация утверждена к подаче · {file} | update |
| Filed in the customs system · {file} | Подана в таможенную систему · {file} | notice only |
| New file sent in | Поступило новое досье | notice only |
| Release recorded · {file} | Выпуск товаров отмечен · {file} | notice only |
| The document you asked for is in | Запрошенный вами документ получен | notice only |
| The document you asked for is in · {file} | Запрошенный вами документ получен · {file} | answered |
| Your question was answered | На ваш вопрос ответили | notice only |
| Your question was answered · {file} | На ваш вопрос ответили · {file} | answered |

## To the forwarder (85)

| English | Russian | E-mail |
|---|---|---|
| {n} overdue on {file} | {file}: {n} документ не представлен в срок / {file}: {n} документа не представлены в срок | reminder |
| {name} asks for the contract of carriage · {file} | {name} запрашивает документ «договор перевозки груза» · {file} | documents_asked |
| {name} asks for the documents of direct delivery: route, transshipment, through transport document | {name} запрашивает документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ | notice only |
| {name} asks for the documents of direct delivery: route, transshipment, through transport document · {file} | {name} запрашивает документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | documents_asked |
| {name} asks for the freight forwarding contract · {file} | {name} запрашивает документ «договор транспортной экспедиции» · {file} | documents_asked |
| {name} asks for the sea bill of lading (sea leg) | {name} запрашивает документ «морской коносамент (морское плечо)» | notice only |
| {name} asks for the sea bill of lading (sea leg) · {file} | {name} запрашивает документ «морской коносамент (морское плечо)» · {file} | documents_asked |
| {name} asks for the TIR carnet · {file} | {name} запрашивает документ «книжка МДП» · {file} | documents_asked |
| {name} asks for the TIR certificate of approval of the vehicle · {file} | {name} запрашивает документ «свидетельство о допущении транспортного средства к перевозке под таможенными пломбами» · {file} | documents_asked |
| {name} asks for the vehicle lease agreement · {file} | {name} запрашивает документ «договор аренды транспортного средства» · {file} | documents_asked |
| {name} asks for the vehicle registration documents · {file} | {name} запрашивает документы на транспортное средство · {file} | documents_asked |
| {name} asks you to arrange the customs clearance | {name} просит вас организовать таможенное оформление | notice only |
| {name} asks you to arrange the customs clearance · {file} | {name} просит вас организовать таможенное оформление · {file} | clearance_asked |
| {name} corrected the shipment's details · {file} | Компания {name} исправила сведения о поставке · {file} | update |
| {name} declined the order · {file} | Компания {name} отклонила заказ · {file} | decision, declined |
| {name} endorsed the bill of lading to {name} · {file} | {name} индоссировал документ «коносамент» в пользу компании {name} · {file} | update |
| {name} gave its release to you for {name} · {file} | {name} передал распоряжение о выдаче груза вам для компании {name} · {file} | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Список Совета Безопасности ООН · {file} | update |
| {name} is waiting for {n} document · {file} | {name} ожидает: {n} документ · {file} | reminder |
| {name} needs {n} document | {name} запрашивает {n} документ | notice only |
| {name} needs {n} document · {file} | {name} запрашивает {n} документ · {file} | documents_asked, update |
| {name} needs {n} documents | {name} запрашивает {n} документа / {name} запрашивает {n} документов | notice only |
| {name} needs {n} documents · {file} | {name} запрашивает {n} документа · {file} / {name} запрашивает {n} документов · {file} | documents_asked, update |
| {name} needs your air waybill | {name} запрашивает у вас документ «авиагрузовая накладная» | notice only |
| {name} needs your air waybill · {file} | {name} запрашивает у вас документ «авиагрузовая накладная» · {file} | documents_asked, update |
| {name} needs your bill of lading | {name} запрашивает у вас документ «коносамент» | notice only |
| {name} needs your bill of lading · {file} | {name} запрашивает у вас документ «коносамент» · {file} | documents_asked, update |
| {name} needs your charter party bill of lading · {file} | {name} запрашивает у вас документ «чартерный коносамент» · {file} | documents_asked |
| {name} needs your delivery order | {name} запрашивает у вас документ «деливери-ордер» | notice only |
| {name} needs your delivery order · {file} | {name} запрашивает у вас документ «деливери-ордер» · {file} | documents_asked |
| {name} needs your documents of direct delivery: route, transshipment, through transport document | {name} запрашивает у вас документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ | notice only |
| {name} needs your documents of direct delivery: route, transshipment, through transport document · {file} | {name} запрашивает у вас документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | documents_asked |
| {name} needs your freight invoice | {name} запрашивает у вас документ «счет за фрахт» | notice only |
| {name} needs your freight invoice · {file} | {name} запрашивает у вас документ «счет за фрахт» · {file} | documents_asked, update |
| {name} needs your multimodal bill of lading | {name} запрашивает у вас документ «мультимодальный коносамент» | notice only |
| {name} needs your multimodal bill of lading · {file} | {name} запрашивает у вас документ «мультимодальный коносамент» · {file} | documents_asked |
| {name} needs your rail consignment note (CIM / SMGS) | {name} запрашивает у вас документ «железнодорожная накладная (ЦИМ / СМГС)» | notice only |
| {name} needs your rail consignment note (CIM / SMGS) · {file} | {name} запрашивает у вас документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | documents_asked |
| {name} needs your road consignment note (CMR) | {name} запрашивает у вас документ «международная товарно-транспортная накладная (CMR)» | notice only |
| {name} needs your road consignment note (CMR) · {file} | {name} запрашивает у вас документ «международная товарно-транспортная накладная (CMR)» · {file} | documents_asked |
| {name} needs your sea waybill | {name} запрашивает у вас документ «морская накладная» | notice only |
| {name} needs your sea waybill · {file} | {name} запрашивает у вас документ «морская накладная» · {file} | documents_asked |
| {name} needs your transit declaration | {name} запрашивает у вас документ «транзитная декларация» | notice only |
| {name} needs your transit declaration · {file} | {name} запрашивает у вас документ «транзитная декларация» · {file} | documents_asked |
| {name} sent the {named} you asked for · {file} | Компания {name} направила запрошенный вами документ «{named}» · {file} | update |
| {name} sent you the commercial invoice · {file} | Компания {name} направила вам документ «коммерческий инвойс» · {file} | released |
| {name} sent you the corrected commercial invoice · {file} | Компания {name} направила вам исправленный документ «коммерческий инвойс» · {file} | released |
| {name} sent you the packing list · {file} | Компания {name} направила вам документ «упаковочный лист» · {file} | released |
| {name} sent you the proforma invoice (no commercial value) · {file} | Компания {name} направила вам документ «проформа-инвойс (без коммерческой ценности)» · {file} | released |
| {name} shared the {named} with you · {file} | Компания {name} открыла вам доступ к документу «{named}» · {file} | received |
| {name} was removed from {name} · {file} | Компания {name} удалена из {name} · {file} | update |
| Air waybill needs correction · {file} | Требуется исправление: Авиагрузовая накладная · {file} | correction, update |
| Air waybill: an amended copy is asked · {file} | Авиагрузовая накладная: запрошена исправленная копия · {file} | correction |
| Also needed: Documents of direct delivery: route, transshipment, through transport document · {file} | Требуется также: Документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | documents_asked |
| Amendment asked on bill of lading {ref} | Запрошено изменение: коносамент {ref} | notice only |
| Amendment asked on bill of lading {ref} · {file} | Запрошено изменение: коносамент {ref} · {file} | bill_of_lading |
| B/L needs correction · {file} | Требуется исправление: Коносамент · {file} | correction |
| B/L: an amended copy is asked · {file} | Коносамент: запрошена исправленная копия · {file} | correction |
| Book the carriage | Забронируйте перевозку | notice only |
| Book the carriage · {file} | Забронируйте перевозку · {file} | update |
| Cancelled · {file} | Досье отменено · {file} | update |
| Codes confirmed · {file} | Коды подтверждены · {file} | notice only |
| Draft eBL approved · {file} | Проект электронного коносамента согласован · {file} | bill_of_lading |
| eBL endorsed · {file} | Электронный коносамент: индоссирован · {file} | notice only |
| eBL handed over · {file} | Электронный коносамент: вручен · {file} | notice only |
| eBL not taken by WAVE · {file} | Платформа WAVE не приняла электронный коносамент · {file} | notice only |
| eBL now held on WAVE · {file} | Электронный коносамент теперь находится на платформе WAVE · {file} | notice only |
| eBL surrender accepted · {file} | Сдача электронного коносамента принята · {file} | ebl |
| eBL surrendered for delivery · {file} | Электронный коносамент сдан для выдачи груза · {file} | notice only |
| eBL surrendered to you for delivery · {file} | Вам сдан электронный коносамент для выдачи груза · {file} | ebl |
| eBL transferred · {file} | Электронный коносамент: передан · {file} | notice only |
| How the goods travel · {file} | Способ перевозки · {file} | update |
| New dates · {file} | Новые даты · {file} | update |
| Original bills of lading received · {file} | Оригиналы коносаментов получены · {file} | update |
| Paper originals asked of you · {file} | У вас запрошены бумажные оригиналы · {file} | ebl |
| Rail consignment note needs correction · {file} | Требуется исправление: Железнодорожная накладная · {file} | correction |
| Rail consignment note: an amended copy is asked · {file} | Железнодорожная накладная: запрошена исправленная копия · {file} | correction |
| Ready to issue the eBL · {file} | Электронный коносамент готов к выдаче · {file} | bill_of_lading |
| Request the carriage from the railway | Подайте заявку на перевозку | notice only |
| Request the carriage from the railway · {file} | Подайте заявку на перевозку · {file} | update |
| Road consignment note needs correction · {file} | Требуется исправление: Накладная CMR · {file} | correction |
| Road consignment note: an amended copy is asked · {file} | Накладная CMR: запрошена исправленная копия · {file} | correction |
| Sea waybill needs correction · {file} | Требуется исправление: Морская накладная · {file} | correction, update |
| Sea waybill: an amended copy is asked · {file} | Морская накладная: запрошена исправленная копия · {file} | correction |
| The goods changed: revise the draft eBL · {file} | Изменились сведения о товарах: исправьте проект электронного коносамента · {file} | bill_of_lading |

## To the forwarder's agent (6)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} | Компания {name} просит вас отправлять ее документы · {file} | documents_asked, update |
| {name} needs your air waybill · {file} | {name} запрашивает у вас документ «авиагрузовая накладная» · {file} | documents_asked, update |
| {name} needs your bill of lading · {file} | {name} запрашивает у вас документ «коносамент» · {file} | documents_asked, update |
| {name} needs your rail consignment note (CIM / SMGS) · {file} | {name} запрашивает у вас документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | documents_asked |
| {name} needs your road consignment note (CMR) · {file} | {name} запрашивает у вас документ «международная товарно-транспортная накладная (CMR)» · {file} | documents_asked |
| {name} needs your sea waybill · {file} | {name} запрашивает у вас документ «морская накладная» · {file} | documents_asked |

## To the importer (213)

| English | Russian | E-mail |
|---|---|---|
| {name} accepted amendment {n} · {file} | {name}: изменение № {n} принято · {file} | update |
| {name} accepted shipment {file} | Компания {name} приняла поставку {file} к оформлению | appointment_answered |
| {name} accepted the documents as complying · {file} | {name} признал документы соответствующими условиям аккредитива · {file} | decision |
| {name} accepted the order | Компания {name} приняла заказ | notice only |
| {name} accepted the order · {file} | Компания {name} приняла заказ · {file} | update |
| {name} accepted your appointment | Компания {name} согласилась стать вашим таможенным представителем | notice only |
| {name} accepted your appointment · {file} | Компания {name} согласилась стать вашим таможенным представителем · {file} | appointment_answered |
| {name} agreed to handle the collection · {file} | {name} принял инкассо к исполнению · {file} | bank_decision, update |
| {name} agrees to cancel letter of credit {ref} · {file} | Компания {name} согласна на аннулирование: аккредитив {ref} · {file} | decision |
| {name} asks for {n} documents | {name} запрашивает: {n} документа | notice only |
| {name} asks for {n} documents · {file} | {name} запрашивает: {n} документа · {file} | question |
| {name} asks for a correction to the air waybill · {file} | {name} просит исправить документ «авиагрузовая накладная» · {file} | correction |
| {name} asks for a correction to the bill of lading · {file} | {name} просит исправить документ «коносамент» · {file} | correction |
| {name} asks for a correction to the electronic bill of lading (eBL) · {file} | {name} просит исправить документ «электронный коносамент (eBL)» · {file} | correction |
| {name} asks for a correction to the rail consignment note (CIM / SMGS) · {file} | {name} просит исправить документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | correction |
| {name} asks for a correction to the road consignment note (CMR) · {file} | {name} просит исправить документ «международная товарно-транспортная накладная (CMR)» · {file} | correction |
| {name} asks for a correction to the sea waybill · {file} | {name} просит исправить документ «морская накладная» · {file} | correction |
| {name} asks for the amended commercial invoice | {name} запрашивает: «Измененный документ: коммерческий инвойс» | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} запрашивает: «Измененный документ: коммерческий инвойс» · {file} | question |
| {name} asks you for a document · {file} | {name} запрашивает у вас документ · {file} | documents_asked |
| {name} asks you to accept the draft for USD {n}{ref} · {file} | {name} просит вас акцептовать тратту на сумму {n} USD · {file} | presented |
| {name} asks you to accept the draft for USD {ref} · {file} | {name} просит вас акцептовать тратту на сумму {n} USD · {file} | presented |
| {name} asks you to pay USD {n}{ref} for {name}'s documents · {file} | {name} просит вас оплатить {n} USD за документы компании {name} · {file} | presented |
| {name} asks you to pay USD {ref} for {name}'s documents · {file} | {name} просит вас оплатить {n} USD за документы компании {name} · {file} | presented |
| {name} cancelled its shipping guarantee · {file} | {name} аннулировал свою гарантию на выдачу груза · {file} | update |
| {name} confirmed your payment arrived · {file} | Компания {name} подтвердила поступление вашего платежа · {file} | update |
| {name} declined shipment {file} | Компания {name} отказалась от оформления поставки {file} | appointment_answered |
| {name} declined the amendment to the letter of credit · {file} | {name} отклонил изменение условий документа «аккредитив» · {file} | bank_decision, decision |
| {name} declined the bill of lading · {file} | {name}: отказ — коносамент · {file} | declined |
| {name} declined the booking · {file} | {name}: отказ — бронирование · {file} | declined |
| {name} declined the collection · {file} | {name} отказался принять инкассо · {file} | bank_decision, update |
| {name} declined the delivery order · {file} | {name}: отказ — деливери-ордер · {file} | declined |
| {name} declined the letter of credit · {file} | {name} отклонил заявление на аккредитив · {file} | bank_decision, update |
| {name} declined the order · {file} | Компания {name} отклонила заказ · {file} | decision, declined |
| {name} declined the sea waybill · {file} | {name}: отказ — морская накладная · {file} | declined |
| {name} declined your appointment | Компания {name} отказалась стать вашим таможенным представителем | notice only |
| {name} declined your appointment · {file} | Компания {name} отказалась стать вашим таможенным представителем · {file} | appointment_answered |
| {name} filed the declaration in the customs system · {file} | {name}: декларация подана в таможенную систему · {file} | filed, update |
| {name} gave its release to {name} for Kolos Foods, Russia · {file} | {name} передал распоряжение о выдаче груза агенту, выдающему груз ({name}), для компании Kolos Foods, Russia · {file} | update |
| {name} gave the carrier its release for Kolos Foods, Russia · {file} | {name} дал перевозчику разрешение на выдачу груза компании Kolos Foods, Russia · {file} | update |
| {name} grants the financing · {file} | {name} предоставляет финансирование · {file} | bank_decision, update |
| {name} had the bill of lading released by telex · {file} | Компания {name} оформила телекс-релиз: коносамент · {file} | update |
| {name} honours {name}'s documents under the credit: settle EUR {n}{ref} · {file} | {name} исполняет аккредитив по документам компании {name}: возместите банку {n} EUR · {file} | presented |
| {name} honours {name}'s documents under the credit: settle USD {n}{ref} · {file} | {name} исполняет аккредитив по документам компании {name}: возместите банку {n} USD · {file} | presented |
| {name} honours {name}'s documents under the credit: settle USD {ref} · {file} | {name} исполняет аккредитив по документам компании {name}: возместите банку {n} USD · {file} | presented |
| {name} honours {name}'s documents under the credit: sign its drawdown request for USD {n}{ref} · {file} | {name} исполняет аккредитив по документам компании {name}: подпишите заявление на выдачу транша на сумму {n} USD · {file} | presented |
| {name} is active on {name} again · {file} | Доступ компании {name} к {name} восстановлен · {file} | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Список Совета Безопасности ООН · {file} | update |
| {name} is suspended on {name} · {file} | Доступ компании {name} к {name} приостановлен · {file} | update |
| {name} keeps letter of credit {ref} · {file} | Компания {name} оставляет в силе: аккредитив {ref} · {file} | decision |
| {name} named {name} to clear the shipment | Компания {name} выбрала таможенного представителя для оформления поставки: {name} | notice only |
| {name} named {name} to clear the shipment · {file} | Компания {name} выбрала таможенного представителя для оформления поставки: {name} · {file} | update |
| {name} pays for {name}'s documents from your import loan: USD {n}{ref} · {file} | {name} оплачивает документы компании {name} за счет вашего импортного кредита: {n} USD · {file} | presented |
| {name} presented the documents to {name} · {file} | Компания {name} представила документы в банк {name} · {file} | update |
| {name} received the originals · {file} | {name} получил оригиналы · {file} | update |
| {name} refused the documents · {file} | {name} отказал в принятии документов · {file} | correction, presented |
| {name} rejected amendment {n} · {file} | {name}: изменение № {n} отклонено · {file} | update |
| {name} released the documents to another party · {file} | {name} выдал документы другой стороне · {file} | bank_decision, decision |
| {name} sends the documents for {name} · {file} | {name} отправляет документы от имени компании {name} · {file} | notice only |
| {name} sent the cancellation of the credit · {file} | {name}: запрос на аннулирование аккредитива направлен · {file} | notice only |
| {name} sent the documents for collection to {name} · {file} | Компания {name} направила документы на инкассо в банк {name} · {file} | update |
| {name} sent the originals · {file} | Компания {name} направила оригиналы · {file} | bank_act, update |
| {name} sent the originals to {name} · {file} | Компания {name} направила оригиналы в банк {name} · {file} | update |
| {name} took up the documents on your waiver · {file} | {name} принял документы на основании вашего отказа от возражений по расхождениям · {file} | decision |
| {name} was removed from {name} · {file} | Компания {name} удалена из {name} · {file} | update |
| {name}: documents released to you · {file} | {name}: документы выданы импортеру · {file} | bank_decision, update |
| {name}: documents returned to the presenter · {file} | {name}: документы возвращены представляющему лицу · {file} | bank_decision, update |
| {name}: documents returned to the seller · {file} | {name}: документы возвращены продавцу · {file} | bank_decision, update |
| {name}: draft accepted, documents released to you · {file} | {name}: тратта акцептована, документы выданы импортеру · {file} | bank_decision, update |
| {name}: draft accepted: collect the original documents at the bank · {file} | {name}: тратта акцептована: получите оригиналы документов в банке · {file} | bank_decision, update |
| {name}: draft not accepted by you · {file} | {name}: импортер не акцептовал тратту · {file} | bank_decision, update |
| {name}: draft not paid at maturity · {file} | {name}: тратта не оплачена в срок · {file} | bank_decision, decision, update |
| {name}: draft paid · {file} | {name}: тратта оплачена · {file} | bank_decision, update |
| {name}: draft protested, documents returned to the seller · {file} | {name}: тратта опротестована, документы возвращены продавцу · {file} | bank_decision, update |
| {name}: not paid by you · {file} | {name}: импортер не оплатил · {file} | bank_decision, update |
| {name}: paid, documents released to you · {file} | {name}: оплачено, документы выданы импортеру · {file} | bank_decision, update |
| {name}: paid: collect the original documents at the bank · {file} | {name}: оплачено: получите оригиналы документов в банке · {file} | bank_decision, update |
| {name}: proceeds remitted to the seller · {file} | {name}: выручка переведена продавцу · {file} | bank_decision, update |
| Air waybill corrected · {file} | Исправлено: авиагрузовая накладная · {file} | update |
| Air waybill needs correction · {file} | Требуется исправление: Авиагрузовая накладная · {file} | correction, update |
| Air waybill sent back to {name} · {file} | Авиагрузовая накладная: возвращено компании {name} · {file} | notice only |
| Air waybill submitted · {file} | Представлено: авиагрузовая накладная · {file} | received |
| Air waybill: {name} sends it | Авиагрузовая накладная: направляет {name} | notice only |
| Air waybill: {name} sends it · {file} | Авиагрузовая накладная: направляет {name} · {file} | update |
| Also needed: Certificate of state registration ({name}) · {file} | Требуется также: Свидетельство о государственной регистрации ({name}) · {file} | documents_asked |
| Also needed: Registration certificate (medicine or medical device) · {file} | Требуется также: Регистрационное удостоверение (лекарственный препарат или медицинское изделие) · {file} | documents_asked |
| Amendment {n} to letter of credit {ref} from {name} · {file} | Изменение № {n} к документу «аккредитив» {ref} от банка {name} · {file} | bank_decision, update |
| Beneficiary's certificate submitted · {file} | Представлено: сертификат бенефициара · {file} | received |
| Bill of exchange corrected · {file} | Исправлено: переводной вексель · {file} | update |
| Bill of exchange submitted · {file} | Представлено: переводной вексель · {file} | received |
| Bill of lading amended · {file} | Коносамент: внесены изменения · {file} | bill_of_lading |
| Bill of lading corrected · {file} | Исправлено: коносамент · {file} | update |
| Bill of lading needs correction · {file} | Требуется исправление: Коносамент · {file} | update |
| Bill of lading submitted · {file} | Представлено: коносамент · {file} | received |
| Bill of lading: {name} issues it in {name} · {file} | Коносамент: выдает {name} в {name} · {file} | notice only |
| Bill of lading: {name} sends it | Коносамент: направляет {name} | notice only |
| Bill of lading: {name} sends it · {file} | Коносамент: направляет {name} · {file} | update |
| Cancelled · {file} | Досье отменено · {file} | update |
| Certificate of conformity needs correction · {file} | Требуется исправление: Сертификат соответствия · {file} | correction |
| Certificate of origin submitted · {file} | Представлено: сертификат о происхождении товара · {file} | received |
| Certificate of origin, form {ref} submitted · {file} | Представлено: сертификат о происхождении товара формы {ref} · {file} | received |
| Certificate of origin, form A submitted · {file} | Представлено: сертификат о происхождении товара формы «А» · {file} | received |
| Certificate of origin, form EAE submitted · {file} | Представлено: сертификат о происхождении товара формы EAE · {file} | notice only |
| Certificate of origin, form EAM submitted · {file} | Представлено: сертификат о происхождении товара формы EAM · {file} | notice only |
| Certificate of origin, form EAV corrected · {file} | Исправлено: сертификат о происхождении товара формы EAV · {file} | update |
| Certificate of origin, form EAV submitted · {file} | Представлено: сертификат о происхождении товара формы EAV · {file} | notice only |
| Charter party bill of lading submitted · {file} | Представлено: чартерный коносамент · {file} | notice only |
| Charter party bill of lading: {name} sends it | Чартерный коносамент: направляет {name} | notice only |
| Charter party bill of lading: {name} sends it · {file} | Чартерный коносамент: направляет {name} · {file} | update |
| Choose a broker for {file} | Выберите таможенного представителя для досье {file} | update |
| CITES permit submitted · {file} | Представлено: разрешение СИТЕС · {file} | notice only |
| Codes confirmed · {file} | Коды подтверждены · {file} | notice only |
| Commercial invoice corrected · {file} | Исправлено: коммерческий инвойс · {file} | update |
| Commercial invoice needs correction · {file} | Требуется исправление: Коммерческий инвойс · {file} | update |
| Commercial invoice submitted · {file} | Представлено: коммерческий инвойс · {file} | received |
| Commercial invoice: {name} sends it | Коммерческий инвойс: направляет {name} | notice only |
| Commercial invoice: {name} sends it · {file} | Коммерческий инвойс: направляет {name} · {file} | update |
| Contract of carriage submitted · {file} | Представлено: договор перевозки груза · {file} | received |
| Customs asks · {file} | Таможня: новый вопрос · {file} | question |
| Customs replied · {file} | Получен ответ: Таможня · {file} | question |
| Declaration approved · {file} | Декларация утверждена к подаче · {file} | update |
| Declaration of conformity needs correction · {file} | Требуется исправление: Декларация о соответствии · {file} | correction |
| Delivery order submitted · {file} | Представлено: деливери-ордер · {file} | received |
| Delivery order: {name} sends it | Деливери-ордер: направляет {name} | notice only |
| Delivery order: {name} sends it · {file} | Деливери-ордер: направляет {name} · {file} | update |
| Documents for the declaration still missing, the goods are in · {file} | Документы для декларации еще не готовы, товары прибыли · {file} | reminder |
| Documents for the declaration still missing, the goods arrive in {n} day · {file} | Документы для декларации еще не готовы, товары прибывают через {n} день · {file} | reminder |
| Documents for the declaration still missing, the goods arrive in {n} days · {file} | Документы для декларации еще не готовы, товары прибывают через {n} дней · {file} / Документы для декларации еще не готовы, товары прибывают через {n} дня · {file} | reminder |
| Documents for the declaration still missing, the goods arrive today · {file} | Документы для декларации еще не готовы, товары прибывают сегодня · {file} | reminder |
| Documents needed changed · {file} | Изменился перечень необходимых документов · {file} | notice only |
| Documents of direct delivery: route, transshipment, through transport document submitted · {file} | Представлено: документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | received |
| eBL {ref} from {name} | Электронный коносамент {ref} от {name} | notice only |
| eBL {ref} from {name} · {file} | Электронный коносамент {ref} от {name} · {file} | ebl |
| eBL endorsed · {file} | Электронный коносамент: индоссирован · {file} | notice only |
| eBL handed over · {file} | Электронный коносамент: вручен · {file} | notice only |
| eBL issued · {file} | Выдано: eBL · {file} | bill_of_lading |
| eBL not taken by WAVE · {file} | Платформа WAVE не приняла электронный коносамент · {file} | notice only |
| eBL now held on WAVE · {file} | Электронный коносамент теперь находится на платформе WAVE · {file} | notice only |
| eBL surrender accepted · {file} | Сдача электронного коносамента принята · {file} | ebl |
| eBL surrendered to {name} · {file} | Электронный коносамент сдан: {name} · {file} | notice only |
| eBL switched to paper · {file} | eBL переведен на бумажный носитель · {file} | bank |
| Forwarder: {name} sends the transport document · {file} | Экспедитор: {name} отправляет транспортный документ · {file} | notice only |
| Freight forwarding contract submitted · {file} | Представлено: договор транспортной экспедиции · {file} | received |
| Freight invoice submitted · {file} | Представлено: счет за фрахт · {file} | received |
| How the goods travel · {file} | Способ перевозки · {file} | update |
| Import ban lifted: {name} act {ref} · {file} | Снято: Запрет ввоза (решение {name} {ref}) · {file} | update |
| Import ban on the goods: {name} act {ref} · {file} | Запрет ввоза в отношении товаров: решение {name} {ref} · {file} | update |
| Inspection certificate submitted · {file} | Представлено: сертификат инспекции · {file} | received |
| Insurance certificate corrected · {file} | Исправлено: страховой сертификат · {file} | update |
| Insurance certificate submitted · {file} | Представлено: страховой сертификат · {file} | received |
| Insurance certificate: {name} sends it | Страховой сертификат: направляет {name} | notice only |
| Insurance certificate: {name} sends it · {file} | Страховой сертификат: направляет {name} · {file} | update |
| Invoice sent back to {name} · {file} | Инвойс: возвращено компании {name} · {file} | notice only |
| Letter of credit {ref} issued by {name} · {file} | Аккредитив {ref} открыт банком {name} · {file} | bank_decision, update |
| Letter of credit {ref} stands · {file} | Аккредитив {ref} остается в силе · {file} | bank_decision, decision |
| Message from {name} · {file} | Сообщение от компании {name} · {file} | message |
| Multimodal bill of lading submitted · {file} | Представлено: мультимодальный коносамент · {file} | notice only |
| Multimodal bill of lading: {name} sends it | Мультимодальный коносамент: направляет {name} | notice only |
| Multimodal bill of lading: {name} sends it · {file} | Мультимодальный коносамент: направляет {name} · {file} | update |
| New dates · {file} | Новые даты · {file} | update |
| Notification of planned supplies submitted · {file} | Представлено: уведомление о планируемых поставках · {file} | notice only |
| Packing list submitted · {file} | Представлено: упаковочный лист · {file} | received |
| Paper originals asked · {file} | Запрошены бумажные оригиналы · {file} | notice only |
| Phytosanitary certificate submitted · {file} | Представлено: фитосанитарный сертификат · {file} | received |
| Precautionary measure on the goods: {name} act {ref} · {file} | Мера предосторожности в отношении товаров: решение {name} {ref} · {file} | update |
| Proforma invoice (no commercial value) corrected · {file} | Исправлено: проформа-инвойс (без коммерческой ценности) · {file} | update |
| Proforma invoice (no commercial value) needs correction · {file} | Требуется исправление: Проформа-инвойс (без коммерческой ценности) · {file} | update |
| Proforma invoice (no commercial value) submitted · {file} | Представлено: проформа-инвойс (без коммерческой ценности) · {file} | received |
| Proforma invoice (no commercial value): {name} sends it | Проформа-инвойс (без коммерческой ценности): направляет {name} | notice only |
| Proforma invoice (no commercial value): {name} sends it · {file} | Проформа-инвойс (без коммерческой ценности): направляет {name} · {file} | update |
| Proforma invoice added · {file} | Добавлено: проформа-инвойс · {file} | received |
| Proforma invoice corrected · {file} | Исправлено: проформа-инвойс · {file} | update |
| Proforma invoice sent back to {name} · {file} | Проформа-инвойс: возвращено компании {name} · {file} | notice only |
| Proforma invoice submitted · {file} | Представлено: проформа-инвойс · {file} | received |
| Rail consignment note (CIM / SMGS) corrected · {file} | Исправлено: железнодорожная накладная (ЦИМ / СМГС) · {file} | update |
| Rail consignment note (CIM / SMGS) needs correction · {file} | Требуется исправление: Железнодорожная накладная (ЦИМ / СМГС) · {file} | update |
| Rail consignment note (CIM / SMGS) submitted · {file} | Представлено: железнодорожная накладная (ЦИМ / СМГС) · {file} | received |
| Rail consignment note (CIM / SMGS): {name} sends it | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} | notice only |
| Rail consignment note (CIM / SMGS): {name} sends it · {file} | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} · {file} | update |
| Rail consignment note sent back to {name} · {file} | Железнодорожная накладная: возвращено компании {name} · {file} | notice only |
| Road consignment note (CMR) corrected · {file} | Исправлено: международная товарно-транспортная накладная (CMR) · {file} | update |
| Road consignment note (CMR) needs correction · {file} | Требуется исправление: Международная товарно-транспортная накладная (CMR) · {file} | update |
| Road consignment note (CMR) submitted · {file} | Представлено: международная товарно-транспортная накладная (CMR) · {file} | received |
| Road consignment note (CMR): {name} sends it | Международная товарно-транспортная накладная (CMR): направляет {name} | notice only |
| Road consignment note (CMR): {name} sends it · {file} | Международная товарно-транспортная накладная (CMR): направляет {name} · {file} | update |
| Road consignment note sent back to {name} · {file} | Накладная CMR: возвращено компании {name} · {file} | notice only |
| Sales contract needs correction · {file} | Требуется исправление: Контракт · {file} | correction |
| Sea bill of lading (sea leg) submitted · {file} | Представлено: морской коносамент (морское плечо) · {file} | notice only |
| Sea waybill corrected · {file} | Исправлено: морская накладная · {file} | update |
| Sea waybill needs correction · {file} | Требуется исправление: Морская накладная · {file} | correction, update |
| Sea waybill sent back to {name} · {file} | Морская накладная: возвращено компании {name} · {file} | notice only |
| Sea waybill submitted · {file} | Представлено: морская накладная · {file} | received |
| Sea waybill: {name} sends it | Морская накладная: направляет {name} | notice only |
| Sea waybill: {name} sends it · {file} | Морская накладная: направляет {name} · {file} | update |
| Specification of the components submitted · {file} | Представлено: спецификация компонентов · {file} | notice only |
| The air waybill consigns the goods to {name} · {file} | Авиагрузовая накладная: грузополучатель — {name} · {file} | update |
| The draft for USD {n}{ref} falls due on {date} · {file} | Срок оплаты тратты на сумму {n} USD наступает {date} · {file} | reminder |
| The draft for USD {ref} falls due on {date} · {file} | Срок оплаты тратты на сумму {n} USD наступает {date} · {file} | reminder |
| The rail consignment note consigns the goods to {name} · {file} | Железнодорожная накладная: грузополучатель — {name} · {file} | update |
| The road consignment note consigns the goods to {name} · {file} | Накладная CMR: грузополучатель — {name} · {file} | update |
| The sea waybill consigns the goods to {name} · {file} | Морская накладная: грузополучатель — {name} · {file} | update |
| TIR carnet submitted · {file} | Представлено: книжка МДП · {file} | received |
| TIR certificate of approval of the vehicle submitted · {file} | Представлено: свидетельство о допущении транспортного средства к перевозке под таможенными пломбами · {file} | received |
| Transfer confirmation needs correction · {file} | Требуется исправление: Подтверждение перевода · {file} | correction |
| Transit declaration submitted · {file} | Представлено: транзитная декларация · {file} | notice only |
| Transit declaration: {name} sends it | Транзитная декларация: направляет {name} | notice only |
| Transit declaration: {name} sends it · {file} | Транзитная декларация: направляет {name} · {file} | update |
| Vehicle lease agreement submitted · {file} | Представлено: договор аренды транспортного средства · {file} | received |
| Vehicle registration documents submitted · {file} | Представлено: документы на транспортное средство · {file} | received |
| Veterinary certificate submitted · {file} | Представлено: ветеринарный сертификат · {file} | received |
| Weight certificate added · {file} | Добавлено: сертификат веса · {file} | received |
| Weight certificate submitted · {file} | Представлено: сертификат веса · {file} | notice only |
| You hold the eBL · {file} | Электронный коносамент у вас · {file} | bank, ebl |

## To the importer's bank (41)

| English | Russian | E-mail |
|---|---|---|
| {name} accepted amendment {n} · {file} | {name}: изменение № {n} принято · {file} | update |
| {name} agrees to cancel letter of credit {ref} · {file} | Компания {name} согласна на аннулирование: аккредитив {ref} · {file} | decision |
| {name} asks for an amendment to the letter of credit · {file} | {name} просит изменить документ «аккредитив» · {file} | correction |
| {name} asks you for the letter of credit, against proforma invoice {ref} · {file} | {name} запрашивает у вас: аккредитив, по проформе-инвойсу {ref} · {file} | bank |
| {name} asks you to cancel letter of credit {ref} · {file} | {name} просит вас аннулировать аккредитив {ref} · {file} | update |
| {name} asks you to finance the goods · {file} | {name} просит вас предоставить финансирование под товары · {file} | update |
| {name} doesn't waive the discrepancies · {file} | {name} не отказывается от возражений по расхождениям · {file} | bank_act, bank_decision, decision |
| {name} keeps letter of credit {ref} · {file} | Компания {name} оставляет в силе: аккредитив {ref} · {file} | decision |
| {name} marked the accepted draft paid · {file} | Компания {name} отметила акцептованную тратту как оплаченную · {file} | bank_act |
| {name} marked the draft accepted · {file} | Компания {name} отметила акцепт тратты · {file} | bank_act |
| {name} marked your request {ref} as paid · {file} | Компания {name} отметила ваш запрос {ref} как оплаченный · {file} | bank_act |
| {name} marked your request {ref} as settled · {file} | Компания {name} отметила ваше требование {ref} как исполненное · {file} | bank_act |
| {name} names you as its bank for the collection · {file} | Компания {name} указала вас своим банком по инкассо · {file} | collection_asked |
| {name} refuses the documents · {file} | Компания {name} отказывается от документов · {file} | bank_act |
| {name} refuses to accept the draft · {file} | Компания {name} отказывается акцептовать тратту · {file} | bank_act |
| {name} rejected amendment {n} · {file} | {name}: изменение № {n} отклонено · {file} | update |
| {name} returned your shipping guarantee · {file} | Компания {name} вернула вашу гарантию на выдачу груза · {file} | update |
| {name} sent the originals · {file} | Компания {name} направила оригиналы · {file} | bank_act, update |
| {name} sent the sales contract you asked for · {file} | Компания {name} направила запрошенный вами документ «внешнеторговый контракт» · {file} | bank |
| {name} sent you the corrected proforma invoice · {file} | Компания {name} направила вам исправленный документ «проформа-инвойс» · {file} | bank |
| {name} waives the discrepancies · {file} | {name} отказывается от возражений по расхождениям · {file} | bank_act, bank_decision, decision |
| {name} won't pay the accepted draft when it falls due · {file} | Компания {name} не оплатит акцептованную тратту в срок · {file} | bank_act |
| {name}: have the accepted draft protested and return it · {file} | {name}: опротестовать акцептованную тратту и вернуть ее · {file} | bank_act |
| {name}: have the draft protested and return the documents · {file} | {name}: опротестовать тратту и вернуть документы · {file} | bank_act |
| {name}: hold the accepted draft while the importer may still pay it · {file} | {name}: хранить акцептованную тратту, пока импортер еще может ее оплатить · {file} | bank_act |
| {name}: hold the documents while the importer may still pay · {file} | {name}: хранить документы, пока импортер еще может заплатить · {file} | bank_act |
| {name}: present the documents again for USD {ref} · {file} | {name}: повторно представить документы на {n} USD · {file} | bank_act |
| {name}: release the documents and the goods consigned to it to Kolos Foods, Russia, against payment of USD {ref} · {file} | {name}: выдать документы и отгруженные на его имя товары получателю Kolos Foods, Russia, против платежа {n} USD · {file} | bank_act |
| {name}: release the documents and the goods consigned to it to Kolos Foods, Russia, free of payment · {file} | {name}: выдать документы и отгруженные на его имя товары получателю Kolos Foods, Russia, без платежа · {file} | bank_act |
| {name}: release the documents to Kolos Foods, Russia, against payment of USD {ref} · {file} | {name}: выдать документы получателю Kolos Foods, Russia, против платежа {n} USD · {file} | bank_act |
| {name}: release the documents to Kolos Foods, Russia, free of payment · {file} | {name}: выдать документы получателю Kolos Foods, Russia, без платежа · {file} | bank_act |
| {name}: release the goods consigned to it to Kolos Foods, Russia · {file} | {name}: выдать отгруженные на его имя товары получателю Kolos Foods, Russia · {file} | bank_act |
| {name}: return the documents · {file} | {name}: вернуть документы · {file} | bank_act |
| Cancelled · {file} | Досье отменено · {file} | update |
| Documents presented under the letter of credit · {file} | Документы представлены по документу «аккредитив» · {file} | bank_act |
| Documents sent for collection · {file} | Документы направлены на инкассо · {file} | bank_act |
| eBL switched to paper · {file} | eBL переведен на бумажный носитель · {file} | bank |
| No instruction on the unpaid documents · {file} | Нет указаний по неоплаченным документам · {file} | bank_act |
| Original bill of lading handed in · {file} | Оригинал документа «коносамент» сдан · {file} | update |
| The accepted draft fell due on {date} · {file} | Срок оплаты акцептованной тратты наступил {date} · {file} | bank_act |
| You hold the eBL · {file} | Электронный коносамент у вас · {file} | bank, ebl |

## To the line (4)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive | {name} просит вас выдать документ «коносамент» в {name}; также выдайте деливери-ордер по прибытии товаров | notice only |
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive · {file} | {name} просит вас выдать документ «коносамент» в {name}; также выдайте деливери-ордер по прибытии товаров · {file} | bill_of_lading |
| Draft eBL approved · {file} | Проект электронного коносамента согласован · {file} | bill_of_lading |
| eBL surrendered to you for delivery · {file} | Вам сдан электронный коносамент для выдачи груза · {file} | ebl |

## To the supplier (126)

| English | Russian | E-mail |
|---|---|---|
| {n} overdue on {file} | {file}: {n} документ не представлен в срок / {file}: {n} документа не представлены в срок | reminder |
| {name} agreed to handle the collection · {file} | {name} принял инкассо к исполнению · {file} | bank_decision, update |
| {name} asks for the amended commercial invoice | {name} запрашивает: «Измененный документ: коммерческий инвойс» | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} запрашивает: «Измененный документ: коммерческий инвойс» · {file} | question |
| {name} asks for the documents of direct delivery: route, transshipment, through transport document | {name} запрашивает документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ | notice only |
| {name} asks for the documents of direct delivery: route, transshipment, through transport document · {file} | {name} запрашивает документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ · {file} | documents_asked |
| {name} asks to cancel letter of credit {ref} · {file} | {name} просит аннулировать аккредитив {ref} · {file} | update |
| {name} asks you for a document · {file} | {name} запрашивает у вас документ · {file} | documents_asked |
| {name} changed its order · {file} | Компания {name} изменила свой заказ · {file} | order_change |
| {name} corrected the shipment's details · {file} | Компания {name} исправила сведения о поставке · {file} | update |
| {name} declined the bill of lading · {file} | {name}: отказ — коносамент · {file} | declined |
| {name} declined the collection · {file} | {name} отказался принять инкассо · {file} | bank_decision, update |
| {name} declined the sea waybill · {file} | {name}: отказ — морская накладная · {file} | declined |
| {name} doesn't waive the discrepancies · {file} | {name} не отказывается от возражений по расхождениям · {file} | bank_act, bank_decision, decision |
| {name} has your proforma · {file} | Компания {name} получила вашу проформу-инвойс · {file} | documents_asked, update |
| {name} is waiting for {n} document | {name} ожидает: {n} документ | notice only |
| {name} is waiting for {n} document · {file} | {name} ожидает: {n} документ · {file} | reminder |
| {name} is waiting for {n} documents | {name} ожидает: {n} документа | notice only |
| {name} is waiting for {n} documents · {file} | {name} ожидает: {n} документа · {file} | reminder |
| {name} needs {n} documents | {name} запрашивает {n} документа / {name} запрашивает {n} документов | notice only |
| {name} needs {n} documents · {file} | {name} запрашивает {n} документа · {file} / {name} запрашивает {n} документов · {file} | documents_asked, update |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} | {name} запрашивает {n} документа, из них {n} требуются по аккредитиву {ref} / {name} запрашивает {n} документов, из них {n} требуются по аккредитиву {ref} | notice only |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} · {file} | {name} запрашивает {n} документа, из них {n} требуются по аккредитиву {ref} · {file} / {name} запрашивает {n} документов, из них {n} требуются по аккредитиву {ref} · {file} | documents_asked, update |
| {name} needs {n} documents, called for by letter of credit {ref} | {name} запрашивает {n} документа по аккредитиву {ref} / {name} запрашивает {n} документов по аккредитиву {ref} | notice only |
| {name} needs {n} documents, called for by letter of credit {ref} · {file} | {name} запрашивает {n} документа по аккредитиву {ref} · {file} / {name} запрашивает {n} документов по аккредитиву {ref} · {file} | documents_asked |
| {name} needs your air waybill | {name} запрашивает у вас документ «авиагрузовая накладная» | notice only |
| {name} needs your air waybill · {file} | {name} запрашивает у вас документ «авиагрузовая накладная» · {file} | documents_asked, update |
| {name} needs your amended commercial invoice | {name} запрашивает у вас документ «измененный документ: коммерческий инвойс» | notice only |
| {name} needs your amended commercial invoice · {file} | {name} запрашивает у вас документ «измененный документ: коммерческий инвойс» · {file} | documents_asked |
| {name} needs your bill of lading | {name} запрашивает у вас документ «коносамент» | notice only |
| {name} needs your bill of lading · {file} | {name} запрашивает у вас документ «коносамент» · {file} | documents_asked, update |
| {name} needs your certificate of origin | {name} запрашивает у вас документ «сертификат о происхождении товара» | notice only |
| {name} needs your certificate of origin · {file} | {name} запрашивает у вас документ «сертификат о происхождении товара» · {file} | documents_asked |
| {name} needs your certificate of origin, form EAV | {name} запрашивает у вас документ «сертификат о происхождении товара формы EAV» | notice only |
| {name} needs your certificate of origin, form EAV · {file} | {name} запрашивает у вас документ «сертификат о происхождении товара формы EAV» · {file} | documents_asked |
| {name} needs your commercial invoice | {name} запрашивает у вас документ «коммерческий инвойс» | notice only |
| {name} needs your commercial invoice · {file} | {name} запрашивает у вас документ «коммерческий инвойс» · {file} | documents_asked |
| {name} needs your sea waybill | {name} запрашивает у вас документ «морская накладная» | notice only |
| {name} needs your sea waybill · {file} | {name} запрашивает у вас документ «морская накладная» · {file} | documents_asked |
| {name} needs your veterinary certificate | {name} запрашивает у вас документ «ветеринарный сертификат» | notice only |
| {name} needs your veterinary certificate · {file} | {name} запрашивает у вас документ «ветеринарный сертификат» · {file} | documents_asked |
| {name} needs your weight certificate | {name} запрашивает у вас документ «сертификат веса» | notice only |
| {name} paid against your proforma invoice | Компания {name} произвела оплату по документу «проформа-инвойс» | notice only |
| {name} paid against your proforma invoice · {file} | Компания {name} произвела оплату по документу «проформа-инвойс» · {file} | paid |
| {name} received the originals · {file} | {name} получил оригиналы · {file} | update |
| {name} refused the documents · {file} | {name} отказал в принятии документов · {file} | correction, presented |
| {name} says it paid · {file} | {name} сообщает об оплате · {file} | update |
| {name} sends the documents for {name} · {file} | {name} отправляет документы от имени компании {name} · {file} | notice only |
| {name} sends you an order | {name} направляет вам заказ | notice only |
| {name} sends you an order · {file} | {name} направляет вам заказ · {file} | order |
| {name} sent the {named} you asked for · {file} | Компания {name} направила запрошенный вами документ «{named}» · {file} | update |
| {name} sent the original bills of lading back · {file} | Компания {name} вернула оригиналы коносамента · {file} | update |
| {name} sent you the import permit ({name}) · {file} | Компания {name} направила вам документ «разрешение на ввоз ({name})» · {file} | released |
| {name} waives the discrepancies · {file} | {name} отказывается от возражений по расхождениям · {file} | bank_act, bank_decision, decision |
| {name} was removed from {name} · {file} | Компания {name} удалена из {name} · {file} | update |
| {name}: complying presentation, honoured · {file} | {name}: соответствующее представление, аккредитив исполнен · {file} | bank_decision, update |
| {name}: documents not as listed · {file} | {name}: документы не соответствуют перечню · {file} | correction |
| {name}: documents released to the importer · {file} | {name}: документы выданы импортеру · {file} | bank_decision, update |
| {name}: documents returned to the presenter · {file} | {name}: документы возвращены представляющему лицу · {file} | bank_decision, update |
| {name}: documents returned to you · {file} | {name}: документы возвращены продавцу · {file} | bank_decision, update |
| {name}: draft accepted, documents released to the importer · {file} | {name}: тратта акцептована, документы выданы импортеру · {file} | bank_decision, update |
| {name}: draft not accepted by the importer · {file} | {name}: импортер не акцептовал тратту · {file} | bank_decision, decision |
| {name}: draft not paid at maturity · {file} | {name}: тратта не оплачена в срок · {file} | bank_decision, decision, update |
| {name}: draft paid · {file} | {name}: тратта оплачена · {file} | bank_decision, update |
| {name}: draft protested, documents returned to you · {file} | {name}: тратта опротестована, документы возвращены продавцу · {file} | bank_decision, update |
| {name}: honoured on the applicant's waiver · {file} | {name}: исполнено после отказа приказодателя от возражений · {file} | bank_decision, update |
| {name}: not paid by the importer · {file} | {name}: импортер не оплатил · {file} | bank_decision, decision |
| {name}: paid, documents released to the importer · {file} | {name}: оплачено, документы выданы импортеру · {file} | bank_decision, update |
| {name}: presented to the importer for acceptance · {file} | {name}: представлено импортеру для акцепта · {file} | bank_decision, update |
| {name}: presented to the importer for payment · {file} | {name}: представлено импортеру для оплаты · {file} | bank_decision, update |
| {name}: proceeds remitted to you · {file} | {name}: выручка переведена продавцу · {file} | bank_decision, update |
| {name}: released on your instruction · {file} | {name}: выдано по указанию продавца · {file} | bank_decision, update |
| {name}'s bank: {name} · {file} | Банк компании {name}: {name} · {file} | update |
| Air waybill: {name} sends it | Авиагрузовая накладная: направляет {name} | notice only |
| Air waybill: {name} sends it · {file} | Авиагрузовая накладная: направляет {name} · {file} | update |
| Also needed: Certificate of origin · {file} | Требуется также: Сертификат о происхождении товара · {file} | documents_asked |
| Also needed: Certificate of origin, form {ref} · {file} | Требуется также: Сертификат о происхождении товара формы {ref} · {file} | documents_asked |
| Also needed: Certificate of origin, form A · {file} | Требуется также: Сертификат о происхождении товара формы «А» · {file} | documents_asked |
| Also needed: Certificate of origin, form EAV · {file} | Требуется также: Сертификат о происхождении товара формы EAV · {file} | documents_asked |
| Also needed: Declaration of origin · {file} | Требуется также: Декларация о происхождении товара · {file} | documents_asked |
| Also needed: Inspection certificate · {file} | Требуется также: Сертификат инспекции · {file} | documents_asked |
| Also needed: invoice {n} and its packing list · {file} | Также нужен инвойс {n} и его упаковочный лист · {file} | notice only |
| Also needed: Packing list · {file} | Требуется также: Упаковочный лист · {file} | documents_asked |
| Amendment {n} to letter of credit {ref} | Изменение {n} к аккредитиву {ref} | notice only |
| Amendment {n} to letter of credit {ref} · {file} | Изменение {n} к аккредитиву {ref} · {file} | amendment |
| Bill of exchange needs correction · {file} | Требуется исправление: Переводной вексель · {file} | correction |
| Bill of lading amended · {file} | Коносамент: внесены изменения · {file} | bill_of_lading |
| Bill of lading: {name} sends it | Коносамент: направляет {name} | notice only |
| Bill of lading: {name} sends it · {file} | Коносамент: направляет {name} · {file} | update |
| Cancelled · {file} | Досье отменено · {file} | update |
| Check the draft eBL · {file} | Проверьте проект электронного коносамента · {file} | bill_of_lading |
| Codes confirmed · {file} | Коды подтверждены · {file} | notice only |
| eBL {ref} from {name} | Электронный коносамент {ref} от {name} | notice only |
| eBL {ref} from {name} · {file} | Электронный коносамент {ref} от {name} · {file} | ebl |
| eBL endorsed · {file} | Электронный коносамент: индоссирован · {file} | notice only |
| eBL handed over · {file} | Электронный коносамент: вручен · {file} | notice only |
| eBL issued · {file} | Выдано: eBL · {file} | bill_of_lading |
| eBL not taken by WAVE · {file} | Платформа WAVE не приняла электронный коносамент · {file} | notice only |
| eBL now held on WAVE · {file} | Электронный коносамент теперь находится на платформе WAVE · {file} | notice only |
| eBL returned to you · {file} | Электронный коносамент возвращен вам · {file} | ebl |
| eBL surrender accepted · {file} | Сдача электронного коносамента принята · {file} | ebl |
| eBL surrendered for delivery · {file} | Электронный коносамент сдан для выдачи груза · {file} | notice only |
| eBL surrendered to {name} · {file} | Электронный коносамент сдан: {name} · {file} | notice only |
| eBL switched to paper · {file} | eBL переведен на бумажный носитель · {file} | bank |
| How the goods travel · {file} | Способ перевозки · {file} | update |
| Insurance certificate needs correction · {file} | Требуется исправление: Страховой сертификат · {file} | correction |
| Invoice needs correction · {file} | Требуется исправление: Инвойс · {file} | correction |
| Letter of credit {ref} stands · {file} | Аккредитив {ref} остается в силе · {file} | bank_decision, decision |
| Message from {name} · {file} | Сообщение от компании {name} · {file} | message |
| New dates · {file} | Новые даты · {file} | update |
| No longer needed: Packing list · {file} | Больше не требуется: Упаковочный лист · {file} | update |
| Paper originals asked · {file} | Запрошены бумажные оригиналы · {file} | notice only |
| Proforma invoice needs correction · {file} | Требуется исправление: Проформа-инвойс · {file} | correction |
| Rail consignment note (CIM / SMGS): {name} sends it | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} | notice only |
| Rail consignment note (CIM / SMGS): {name} sends it · {file} | Железнодорожная накладная (ЦИМ / СМГС): направляет {name} · {file} | update |
| Road consignment note (CMR): {name} sends it | Международная товарно-транспортная накладная (CMR): направляет {name} | notice only |
| Road consignment note (CMR): {name} sends it · {file} | Международная товарно-транспортная накладная (CMR): направляет {name} · {file} | update |
| Sea waybill: {name} sends it | Морская накладная: направляет {name} | notice only |
| Sea waybill: {name} sends it · {file} | Морская накладная: направляет {name} · {file} | update |
| Tell {name} what to do with your unpaid documents · {file} | Дайте банку {name} указания по вашим неоплаченным документам · {file} | reminder |
| The air waybill consigns the goods to {name} · {file} | Авиагрузовая накладная: грузополучатель — {name} · {file} | update |
| The rail consignment note consigns the goods to {name} · {file} | Железнодорожная накладная: грузополучатель — {name} · {file} | update |
| The road consignment note consigns the goods to {name} · {file} | Накладная CMR: грузополучатель — {name} · {file} | update |
| The sea waybill consigns the goods to {name} · {file} | Морская накладная: грузополучатель — {name} · {file} | update |
| Your documents are presented to {name} · {file} | Ваши документы представлены в банк {name} · {file} | update |
| Your documents are sent for collection to {name} · {file} | Ваши документы направлены на инкассо в банк {name} · {file} | update |

## To the supplier's agent (3)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} | Компания {name} просит вас отправлять ее документы · {file} | documents_asked, update |
| {name} needs {n} documents · {file} | {name} запрашивает {n} документа · {file} / {name} запрашивает {n} документов · {file} | documents_asked, update |
| {name} needs your insurance certificate · {file} | {name} запрашивает у вас документ «страховой сертификат» · {file} | documents_asked |

## To the supplier's bank (11)

| English | Russian | E-mail |
|---|---|---|
| {name} names you as the bank the credit nominates · {file} | Компания {name} указала вас в досье. Роль: банк, указанный в аккредитиве · {file} | bank |
| {name} received the originals · {file} | {name} получил оригиналы · {file} | update |
| {name}: complying presentation, honoured · {file} | {name}: соответствующее представление, аккредитив исполнен · {file} | bank_decision, update |
| {name}: draft not paid at maturity · {file} | {name}: тратта не оплачена в срок · {file} | bank_decision, decision, update |
| {name}: draft paid · {file} | {name}: тратта оплачена · {file} | bank_decision, update |
| {name}: presented to the importer for acceptance · {file} | {name}: представлено импортеру для акцепта · {file} | bank_decision, update |
| {name}: proceeds remitted to the seller · {file} | {name}: выручка переведена продавцу · {file} | bank_decision, update |
| Cancelled · {file} | Досье отменено · {file} | update |
| Documents presented through you under the letter of credit · {file} | Документы представлены через вас по документу «аккредитив» · {file} | update |
| Documents sent for collection through you · {file} | Документы направлены на инкассо через вас · {file} | update |
| You hold the eBL · {file} | Электронный коносамент у вас · {file} | bank, ebl |
