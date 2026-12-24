# Screens lock

The owner settled the screens on 24 December 2026, after 42 walkthrough videos, 110 comments and three rounds of
answers (`docs/build/audit/2026-12-23/Sila-screens-decisions.pdf`: every screen, every comment, every answer, the
decision). Only what that PDF marks «Делаем» changes a screen; everything else stays as the videos show it.

What the owner took out stays out (the owner: «чтобы эта сука больше никогда не возвращалась»).
`server/scripts/check-screens.mjs` holds one entry per removal and fails a commit (`scripts/check.sh`, and CI's
`npm run check:core`) whose product code, tests, deployment settings or CI bring one back. A new removal adds its
entry there and its row here, in the same commit.

| Removed | The owner's decision | Since |
| --- | --- | --- |
| UN Comtrade prices beside a declared value: the source, its job and table, the "far below / far above the export price" signals, the price lines on customs' value card | c5: «к рф базе данных должна быть привязка»; first option, nothing in its place. Russia publishes no per-code import prices since 2022; the documents' own cross-checks stay | 24 Dec 2026 |
| The export declaration's card and line on customs' «Товары и стоимость» | c26: «экспортная декларация какое отношение имеет к нам?» The export declaration check between the file's documents stays on «Проверки» | 24 Dec 2026 |
| The ДТ number and the customs reference in «Отметить выпуск» | c57: «зачем запрашивать номер декларации при фиксации выпуска товаров импортером, надо убрать». The importer or broker marks «Выпущено» and the day; the broker records the ДТ number when it marks the filing | 24 Dec 2026 |
| «Добавить инвойс»: a second invoice of the same supplier | c64: one invoice per supplier. Another supplier's invoice stays its own step («Инвойс другого поставщика»); `addInvoice` refuses the file's supplier or one already on it | 24 Dec 2026 |
| «Настройки поста»: the post's notice before arrival, the signal «направлено в день прибытия или позже», the line «просит открыть доступ за N дней» and the morning e-mail counting arrivals within the notice (migration 0051 drops the table) | m-c-post, c4: the notice isn't set by law and is optional; the document rules stay in «Библиотека», one for every post | 24 Dec 2026 |
| «Поиск и проверка» у таможни: страница поиска по номеру и строка «Найти по номеру» на рабочем столе таможни (у ведомств остаётся) | c109: таможня работает с досье и документами, которые у неё есть | 24 Dec 2026 |
| «Пакет для подачи»: экран пакета, его PDF, отчёт о проверке на листе декларации и жёлтое «К проверке», проверка пакета по отпечатку | m-package, c0, c97, c65: на шаге подачи «Перенесите сведения в программу подачи и подайте ДТ» и кнопка «Скачать документы» (каждый документ оригиналом); проверки — в истории досье | 24 Dec 2026 |
| «Начать сначала» и слова песочницы в выпускной сборке | c12: экран собирается только в сборке песочницы (`page.sandbox.tsx`, `SANDBOX_BUILD`); выпускной образ не собирается, если в нём есть маршрут или слова этого экрана (`web/scripts/check-release-build.mjs` в Dockerfile и CI) | 24 Dec 2026 |
| «Договор таможенного представителя: Не указан» в карточке клиента | c37: строка показывается, только когда договор записан; вписывать ли его в ДТ — дело брокера | 24 Dec 2026 |
| «Внести клиента» с ИНН, КПП, ОГРН, адресом и договором рядом с отдельной «Пригласить клиента» | c30: одна «Добавить клиента»: название, почта и «Пригласить в Sila»; ИНН здесь не спрашивается и ниоткуда не подтягивается | 24 Dec 2026 |
| У банка: пересказ представления в «Ожидается направление оригиналов…» и блок «Товары, отгруженные на ваше имя» про индоссамент и гарантию | c55: две строки: «Ожидаются оригиналы документов» и срок проверки банком | 24 Dec 2026 |
| Инкассовое поручение, заполняемое в Sila: счёт для выручки, банк продавца, «Прочие указания банку»; строка «Выручку перечислить на» в PDF Sila | c61, c78: продавец даёт поручение своему банку на бланке банка и загружает копию; Sila его не заполняет, копия идёт с документами на инкассо |
| «Загрузить как полученный вне Sila» у документа другой стороны | c59: у каждого документа другой стороны одна кнопка «Загрузить»; видят импортер и брокер |
| Жёлтые абзацы под шагом подписания (графа 31 без русского текста, отчёт ДО-1) | c56: один список «Что исправить», у строки поле, пояснение под «?» |
| Пять списков одних и тех же досье: «Все поставки», «Все досье», «Рабочее место», «До прибытия», «Ваши поставки» | m-files: у каждой стороны один экран «Поставки» (первый пункт меню), в нём её досье одним списком: номер, товар, маршрут, прибытие, где стоит; сверху «Ждет вас». Одна поставка — «Досье». Старые адреса `/trade/shipments` и `/broker/files` открывают тот же экран | `check-screens.mjs`: «Five lists of the same files» |
| Страница по ссылке с заголовком «Документы для компании …» и отдельной карточкой поставки | m-file, m-link: у всех сторон одна шапка досье (`file-header.tsx`): номер, товар, где стоит, маршрут; у стороны под ней — что она ведет по досье. По ссылке и в учетной записи экран один, видна только своя часть | `check-screens.mjs`: «The link page titled …» |
| Кнопка «Добавить перевозчика или агента» у команды Sila (`/admin/organisations`) | c16: линия и агент приходят в Sila по ссылке из досье, в котором их указали; ядро отказывает (`addOrg`: только банк) |
| Кнопка «Открыть от имени должностного лица» на «Рабочих местах таможни» и просмотр от имени таможенника | c22: Sila не таможня; на странице список сотрудников таможни и кнопка «Добавить сотрудника таможни» |
| Кнопка «Записать» договора в карточке клиента брокера | c38: договор вписывается в листе ДТ; в карточке он виден, когда записан |
| «Клиент согласен направлять свои досье в таможню до прибытия» в запросе брокеру | c82: согласие дает импортер в своем назначении |
| «…пишет вам по всем компаниям, в которых вы работаете» и «Входите и подписывайте…» в учетной записи | c94, c93: «Почта для входа и писем Sila»; «Вход по отпечатку или лицу» |
