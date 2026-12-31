# Third audit: the owner's answers

Given on the findings page, 29 December 2026. Each row: the card, the owner's choice and words, what follows.

## BS-01. sila-ru runs in test (sandbox) mode while real brokers' files are on it. Any Sila staff member can wipe every file with one button, and e-mails go only to testers.

- Choice: (none)
- Words: We will fix it before we do the industrial rollout.
- Follows: Fixed before the industrial rollout: sila-ru leaves test mode, or real companies move to a live service.

## BS-02. The shared login "user" is a Sila head admin on sila-ru: it can add an admin to any company and read any file by its number. Its password hash is in the public repo.

- Choice: Later
- Words: Later, again.
- Follows: Later.

## BS-03. Russian citizens' personal data is written and stored in Frankfurt (Render, Neon), while the privacy policy says "on servers in Russia".

- Choice: (none)
- Words: We will move this to Russia.
- Follows: Hosting moves to Russia.

## BC-01. Sila puts "Enhanced laboratory control" on a supplier's goods by itself, after any earlier refusal. That is Rosselkhoznadzor's decision.

- Choice: Discuss
- Words: Such things have to be exclusively backed by relevant legislation. We don't come up with things on our own, so check the legal corpus.
- Follows: The corpus has no basis for Sila setting enhanced laboratory control (it appears only in Decision 317's sampling act form as a ground for sampling). The rule goes; the regime is shown only as Rosselkhoznadzor sets it.

## BS-04. A colleague who doesn't handle a file can open it by number: read its history, download its documents and write in it, though the company chose "only the person in charge sees it".

- Choice: Discuss
- Words: People should see and access their own cases, assigned to them by e-mail naming, I think, no?
- Follows: Rule c106 stands as the owner states it; the server enforces it on every path (history, documents, messages, commands).

## LM-01. 2027 excise is worked out at the old rates (425-FZ). 363-FZ of 30 Nov 2026 raised them by about 2.5%.

- Choice: Fix it
- Follows: Fix: the 2027–2029 excise rates of 363-FZ.

## LM-02. Paying through a payment agent is shown as a fraud signal. Same cause as TF-01.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Same as TF-01: see the explanation there.

## TF-01. Paying a Chinese supplier through a payment agent (the usual way since 2024) is flagged as a swapped account, a fraud sign, and Sila asks for "your bank's MT103".

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Paying through an agent is now the normal way to pay China, and Sila treats it as fraud.

## TF-07. Under a letter of credit or a collection, Sila sends the seller's originals straight to the buyer's bank. The seller's bank is only a "via".

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Sila skips the seller's bank. In practice the documents always go through it first.

## BC-02. The declaration sheet can't be downloaded as a file the broker's software takes, so boxes are retyped.

- Choice: (none)
- Words: Can we make a format selection?
- Follows: Yes: a format choice on the declaration sheet's download (Excel in box order now, FTS XML when built, PDF). This changes c25.

## BC-03. "Sila for Customs" assumes an officer works on an outside website. There's no legal or technical basis for that yet.

- Choice: (none)
- Words: I want them to have access if they want it; we need flexibility in this regard.
- Follows: Flexibility: the customs workspace is switched on per post on request, off by default; the public check stays open.

## BC-04. Approving the declaration on Sila is called "signed" in Russian, though the declaration is signed with a qualified e-signature in the broker's software.

- Choice: Fix it
- Follows: Fix: "approved for filing", then "filed, No.".

## BC-05. The site's pages for customs and agencies promise features that are removed or off (import prices, agencies).

- Choice: (none)
- Words: That's ok, we will work on them later. For import prices, since there is no single database, we need actual shipment volume, no?
- Follows: Later. Import price comparison only from Sila's own shipment volume per code, once there is enough.

## BC-06. You decided to delete the /verify page (c88), but it's still live and linked from sign-in. It also promises "authenticity" it can't prove.

- Choice: (none)
- Words: Delete it. There is a new front end done for the Russian site: find it and use it.
- Follows: Delete /verify and its links in the Sea horizon front end (61c26572), with a guard.

## BC-07. Customs sees "Notice deadline", but the date is when the file came into Sila. It isn't a notice or pre-arrival information.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: The label calls an ordinary date a legal notice.

## BC-08. The post chief's brief says "invoices signed by a verified exporter", which means Sila's own check and a simple Sila signature. Customs will read it as official.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: The line reads like an official guarantee but is only our own check.

## BS-05. Inside Sila there are no roles: the accountant and the rules editor can suspend and delete companies, decide company checks, and see every file and e-mail.

- Choice: Later
- Follows: Later.

## BS-06. sila-ru answers "Service suspended", while NEXT-STEPS says commit de7e3977 runs there.

- Choice: (none)
- Words: What?
- Asked for an explanation; given on the page: sila-ru is off right now. I haven't touched it, so either you suspended it or Render did (billing, for example).

## BS-07. Registration accepts a second company with the same INN and OGRN, and a broker under someone else's registry number. Registering again before confirming e-mail leaves an orphan company. (US-01 and US-02 are the same cause.)

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Registration creates a second copy of a company that's already there.

## BS-08. Whoever has the supplier's link can write and change dates as the supplier, with no code and no mark.

- Choice: (none)
- Words: How to solve, best practice?
- Asked for an explanation; given on the page: Best practice: the link lets you read; acting needs a one-time e-mail code; the action is marked.

## BS-09. Consent to personal data is one checkbox in the registration form. The operator isn't named, and invited colleagues never consent.

- Choice: (none)
- Words: Best practice fix?
- Asked for an explanation; given on the page: The best-practice fix is the one above.

## LM-04. The "but not less than X per litre" minimum duty isn't worked out for bottled drinks, though Sila knows the litres.

- Choice: (none)
- Words: What?
- Asked for an explanation; given on the page: Sila undercounts the duty on bottled wine and spirits.

## LM-05. What customs decides on value after filing can't be recorded: a document request, release under security, an extra charge.

- Choice: (none)
- Words: What are you talking about?
- Asked for an explanation; given on the page: It's customs' value check after filing, and Sila can't record it.

## TF-02. Scans and photos of Chinese invoices: Chinese text isn't read, and neighbouring fields go wrong (the HS code read as the quantity).

- Choice: Fix it
- Follows: Fix: Chinese in the reader.

## TF-03. Turkish e-Fatura: the goods lines are lost, and the number of packages is read wrong but marked as sure.

- Choice: Fix it
- Follows: Fix: e-Fatura columns and the sure mark.

## TF-04. Rail via a gauge-change station (Zabaykalsk, Dostyk): Sila doesn't ask about the transfer, and box 18 takes the wagons from the old waybill.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: At the gauge change the wagons change, and Sila keeps the old ones.

## Ответы 31 декабря 2026 г. (вторая страница, на русском)

Слова владельца как написаны; выбор: Fix it = исправить, Later = позже, Discuss = обсудить, Not a defect = не дефект.

- **BC-01** (Sila сама ставит товарам поставщика «Усиленный лабораторный контроль», решение Россельхозн): Fix it. «Such things have to be exclusively backed by relevant legislation. We don’t come Up with shit on our own so check the legal corpus.»
- **BC-02** (Лист декларации не отдаётся файлом, который берёт программа брокера: каждую графу перепеча): Fix it
- **BC-03** («Sila для таможни» строится на том, что должностное лицо работает на внешнем сайте; правов): —. «Пусть сразу приходит на пост и работает так будто они уже там. Потом когда они появятся что бы ничего не менять»
- **BC-04** (По-русски одобрение декларации на Sila называется «подписана», хотя ДТ подписывают УКЭП в ): Fix it
- **BC-05** (Сайт для таможни и органов обещает функции, которые убраны или выключены): —. «I think it should be built and wired so that it starts showing regardless and when it’s done it’s done. Why remove it now?»
- **BC-06** (Страница проверки обещает «подлинность документа» и «кто его выдал», а доказывает только, ): Fix it. «Delete it and there is new front end done for Russian site find it and use it»
- **BC-07** (Таможне говорят «Срок уведомления», хотя это день, когда досье попало в Sila, а не уведомл): Fix it
- **BC-08** (Справка начальнику поста: «инвойсы подписаны проверенным экспортером», хотя «проверен» зна): —. «Я думаю можно убрать»
- **BC-09** (Результат таможенного досмотра записывается на Sila без номера акта досмотра): —. «Блять какой нахуй таможенный досмотр может записать блять брокер?»
- **BC-10** (Графа 54 под номером 2: «доверенность» сотрудника брокера на Sila - строка без даты, срока): Fix it. «Нахуя блять это вообще заполнять и вообще иметь если нахуй брокер даже не падает декларацию через нас а просто видит детали для своего пользования»
- **BC-11** (Графа 44: признак представления всегда «1»): —. «Мне кажется это вообще не нужно, правильно?»
- **BC-12** (Сверка стоимости для инспектора считается на экране, с придуманным допуском ±5 % и зелёным): Fix it
- **BS-01** (На sila-ru работает песочница, а там настоящие досье брокеров: любой сотрудник Sila стирае): Fix it. «We will fix it before we do industrial roll out  There are no real companies yet»
- **BS-02** (Общая учётная запись `user` сидит на sila-ru главным администратором Sila: добавляет админ): Later. «Опять же на потом»
- **BS-03** (Данные граждан России записываются и хранятся во Франкфурте, а политика пишет «на серверах): —. «Это перенесем на РФ не нужно ничего обновлять пока что это все и так сделаем»
- **BS-04** (Коллега, который не ведёт досье, по номеру досье читает его историю, скачивает документы и): Fix it. «People should see and access their own cases assigned to them by email naming I think no?»
- **BS-05** (Внутри Sila ролей нет: бухгалтер и редактор правил приостанавливают и удаляют компании, ре): Later
- **BS-06** (sila-ru отвечает «This service has been suspended», а документы говорят, что там работает ): —. «What?»
- **BS-07** (Регистрация принимает вторую «Горизонт Трейд» с тем же ИНН и ОГРН, и вторую брокерскую ком): Fix it
- **BS-08** (Ссылка поставщику даёт тому, у кого она есть, писать и менять даты от имени поставщика, бе): Fix it
- **BS-09** (Согласие на обработку данных: одна галочка в форме регистрации, оператор не назван, пригла): —. «Okey but you don’t need to put it right in the face»
- **BS-10** (На sila-ru антивирус выключен: картинки и таблицы не проверяются): Fix it
- **BS-11** (Журнал счетов Sila в CSV открывается в русском Excel одной колонкой): Fix it. «What’s best practice?»
- **BS-13** (Нагрузочный тест считает ошибками органы, которые выключены, и не проходит свою же планку): Fix it
- **LM-01** (Акциз 2027 года считается по ставкам, которые 363-ФЗ уже поднял): Fix it
- **LM-02** (Оплата через платёжного агента показана как признак мошенничества, и пути «через агента» н): —. «Explain»
- **LM-03** (Таможенный сбор показан как точная сумма, хотя стоимость под ним приблизительная): Fix it
- **LM-04** (Минимум пошлины «за 1 л» не считается для напитков в бутылках, хотя литры Sila знает): Fix it
- **LM-05** (Что таможня решает по стоимости после подачи ДТ, в досье не записать: запрос документов, в): Later. «На потом»
- **LM-06** (Вес нетто для графы 38 и для ставки «за 1 кг» берётся из упаковочного листа без правила о ): Discuss. «Нахуя блять в такие детали нам входить объясни мне сука что это меняет»
- **LM-07** (Предварительное решение о классификации нельзя положить в досье): Later. «Какой нахер перекласификации? Не надо об этом думать»
- **TF-01** (Оплата через платёжного агента показана как подмена счёта): —. «Этого не нужна указывать потому что это не имеет значения. Референция и так там будет и поставщик и так поймёт от кого оплата. В систему для этого новой хуйни добавлять не надо»
- **TF-02** (Скан и фото китайского инвойса: китайские знаки не читаются и уводят соседние поля): Fix it
- **TF-03** (Турецкий e-Fatura: строки товаров потеряны, число мест прочитано уверенно и неверно): Fix it
- **TF-04** (Перегруз на станции смены колеи: Sila о нём не спрашивает, вагоны в ДТ из прежней накладно): Fix it. «Explain»
- **TF-05** (Недостача: у Sila «акт о повреждении», а не коммерческий акт и акт общей формы): Discuss. «Почему это в нашем воркфлоу?»
- **TF-06** (Электронные перевозочные документы в XML не принимаются): Discuss. «Так блять причём тут перевозки внутри страны?»
- **TF-07** (Банк продавца ни при чём: оригиналы идут от продавца прямо в банк покупателя): —. «Так если банка продавца нету в платформе нахуй это делать? Продавец сам может подать документы в банк же»
- **TF-08** (После отказа от возражений продавцу всё ещё велят исправить инвойс): Discuss. «Hmmm, but won’t customs still block it? Банк же не единственный нахуй кто решает, вдруг таможне это принципиально? Это как минимум я думаю должны быть отмечено а не просто принято»
- **TF-09** (CMR, заполненная от руки: номер бланка, места, вес и машины не читаются): Later
- **TF-10** (Экспресс-груз до 1000 евро: Sila просит полную ДТ и не говорит, где она останавливается): —. «Это не наше дело это дело shipment set up. Какая нам нахуй разница если заказчик сам указывает условия поставки»
- **US-01** (Повторная регистрация человека до подтверждения почты уводит его в новую компанию, а перва): Fix it
- **US-02** (Та же компания (тот же ОГРН и ИНН) регистрируется второй раз, и Sila не предлагает присоед): Fix it
- **US-03** (Предоплата остается первым делом в «Ждет вас», хотя товары отгружены, прибыли и декларация): Fix it. «Да и шаги всегда всегда должны отображать реальные следующие шаги»
- **US-04** (Начать в Sila можно только со страницы входа и только двум видам компаний): Fix it
- **US-05** (Отказ в проверке звучит одинаково при любой причине, срок проверки не назван): Fix it
- **US-06** (Плавающая кнопка «Предложения» закрывает главное действие на телефоне и строки таблиц на 1): Not a defect
- **US-07** (Вход и регистрация: три решения «Делаем» не сделаны): Fix it
- **US-08** (Панель подписи по-прежнему говорит «Простая электронная подпись (63-ФЗ)» и «реестр доказат): Fix it
- **US-10** (Проект ДТ и досье таможни: статус дважды, дата «mm/dd/yyyy», «не формат ФТС»): Fix it
- **US-11** (В досье «Морской агент — Пока нет», хотя деливери-ордер агента уже в досье): —. «В каком смысле брать? В плане имя?»
- **US-12** (Брокер на проверке видит 7 пунктов меню, и все ведут на один экран): Fix it
- **US-13** (Одни и те же экраны называются по-разному у разных сторон, и к ним ведут три пути): Fix it. «Нужно все одинаковые термины унифицировать»
- **US-14** (Заголовок досье — полный текст ТН ВЭД, а не то, как товар называют стороны): —. «Так если блять поле необязательное в инвойс это нахуя это делать заголовком Так и не ответил»
- **US-15** (Иностранная сторона видит кириллицу, транслит, который Sila составила сама, и обрывок назв): Not a defect. «Сука ты не должен переводить ебучие имена»
- **US-16** (Мастер «Новая поставка»: способ перевозки спрашивают в шаге «Сделка», а в шаге «Транспорт»): Fix it. «Объясни чуть как это меняет экраны»
- **US-17** («Закрыть это досье» на деле отменяет досье): Fix it
- **US-18** (Команда, учетная запись и команда Sila: решения «Делаем», которые не сделаны): Fix it
- **US-19** (Доступность: бледный мелкий текст, цели нажатия по 19 px, строки, которые выглядят нажимае): Fix it. «Покажи снимок»
- **US-20** (После подтверждения почты и после принятия приглашения человек вводит пароль второй раз): Fix it
- **US-21** (Сотруднику органа после входа предлагают «Зарегистрировать компанию»): Discuss. «Как бы блять он вообще бы там оказался если орган выключен?»

## Остаток, ответы 31 декабря 2026 г.

- **R1** sila-ru: посмотреть в Render, почему площадка остановлена?: —. «Оплачу позже. Проверь лучше когда обновиться сама месячная тема»
- **R2** BC-05. Сравнение цен по нашим поставкам: показывать таможне, когда по коду наберётся 5 поставок разных импортеров?: —. «Бля мне кажется как можно по коду обобщать цены? Там же дохуя разброса нет по коду может быть?»
- **R3** BC-09. Досмотр: что оставить брокеру?: Только отметку «таможня назначила досмотр», результат убрать (рекомендую). «На каком этапе этот выбор? До выдачи груза?»
- **R4** TF-05. Недостача или повреждение при прибытии: оставить в процессе?: Оставить, назвать документы по-настоящему (рекомендую)
- **R5** TF-08. Расхождения по аккредитиву после согласия покупателя: закрыть задачу продавцу «исправьте инвойс»?: Да, закрыть задачу для банка; проверки Sila остаются (рекомендую)
- **R6** LM-06. Вес нетто для графы 38 с учётом упаковки: не делать?: Не делать (рекомендую)
- **R7** US-15. Названия компаний в письмах иностранному поставщику: Убрать наш транслит, писать название так, как компания зарегистрирована (рекомендую)
- **R8** US-14. Заголовок досье: оставить название по ТН ВЭД?: Оставить как есть (рекомендую)
- **U5** Сделать код на GitHub закрытым?: Yes, make it private (you do it in GitHub settings) (recommended)
- **U6** Какая компания юридически является оператором персональных данных?: —. «Кого нужно называть? Свою компанию?»
- **A1** Какой срок проверки новой компании обещаем?: Up to 1 working day

Итог: R4–R8, U5 (закрывает владелец), A1 (до 1 рабочего дня) решены; R3 решён (только отметка о досмотре); R1 — владелец оплатит, проверить дату продления; R2 — владелец сомневается в сравнении цен по коду; U6 — нужны реквизиты компании владельца.
