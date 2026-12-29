#!/usr/bin/env bash
# Reproductions for the BC cards, on a local stand built from e1c14a69 (live build, SANDBOX=on, TEST_ROUTES=true,
# MAIL_TRANSPORT=log, `server/scripts/seed.ts demo`), server on http://localhost:8203, Keycloak realm sila_test.
# FIXTURE_PASSWORD must be set in the environment (the stand's own; never printed). Each line outlines in red what the card shows.
set -euo pipefail
cd "$(dirname "$0")"; O=../shots
node mark.cjs - /solutions/agencies/ $O/BC-01-ulk-claim.png - "отмечается для усиленного лабораторного контроля" "прежние отказы во ввозе"
node mark.cjs a.orlov@tampartner.ru "/broker/declaration/?id=SF-26-0377" $O/BC-02-sheet-no-import-file.png - "не формат ФТС" "Перенесите сведения"
node mark.cjs - /solutions/government/ $O/BC-03-customs-browser-claim.png - "Должностные лица открывают досье в браузере" "цен импорта однородных товаров"
node mark.cjs a.vasiliev@customs.gov.ru "/customs/pack/?id=SF-26-0416" $O/BC-03b-officer-types-declared-value.png "Товары" "Введите стоимость по инвойсу"
node mark.cjs d.volkov@gorizont-trade.ru "/trade/shipment/?id=SF-26-0377" $O/BC-04-approved-reads-signed.png - "Декларация подписана"
node mark.cjs a.orlov@tampartner.ru "/broker/declaration/?id=SF-26-0377" $O/BC-05-sign-is-a-click.png - "Подписана"
node mark.cjs - /verify/ $O/BC-06-verify-claim.png - "Убедитесь в подлинности документа" "кто его выдал"
node mark.cjs n.ivanova@customs.gov.ru "/customs/pack/?id=SF-26-0389" $O/BC-07-notice-term.png - "Срок уведомления"
node mark.cjs m.petrov@customs.gov.ru /customs/brief/ $O/BC-08-verified-exporter.png - "подписаны проверенным экспортером"
# BC-09: code only (no filed declaration in the demo scenario): web/src/lib/sila/actions.ts:7509, examination branch :7519
node mark.cjs a.orlov@tampartner.ru "/broker/declaration/?id=SF-26-0377" $O/BC-10-box54.png - "номер и дату договора" "CB-2231-01"
node mark.cjs a.orlov@tampartner.ru "/broker/declaration/?id=SF-26-0377" $O/BC-11-box44-sign.png - "01401/1" "01402/1"
# BC-12: the same screen as BC-03b; type a value in «Сравнить с декларацией в таможенной системе» to see the ±5 % colours
# Agency desk (органы выключены): p.kuznetsov@rsn.example on /agency/ gets «Ваша учетная запись пока не входит в компанию»
node shot.cjs p.kuznetsov@rsn.example /agency/ $O/agency-off.png 1440 ru
