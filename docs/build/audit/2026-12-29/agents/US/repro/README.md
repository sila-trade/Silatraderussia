# Как повторить (агент US)

Стенд: `git archive e1c14a69`, web собран с `NEXT_PUBLIC_SILA_MODE=live`, сервер `npx tsx src/main.ts` с `SANDBOX=on TEST_ROUTES=true MAIL_TRANSPORT=log READER_PROVIDER=off`, Keycloak 26.8.0 (realm из `infra/keycloak/realm-sila.json`), база с `scripts/seed.ts demo`. Пароли и ключи берутся из переменных окружения стенда (`FIXTURE_PASSWORD`, `TEST_ROUTES_SECRET`), в файлах их нет.

- `crawl.cjs <пользователи> <виды>` — обход ссылок под каждым входом из `users.json`, запись в `out/<пользователь>/<вид>.jsonl` и снимки.
- `life.cjs <этапы>` — шаги новичка: `site register verify papers clean admit resubmit team links supplier broker signin multi leave brokerreg` (`RUN=<номер>`).
- `wiz.cjs` — мастер «Новая поставка» по шагам (`PLAN` — список действий).
- `shoot.cjs` — снимки к карточкам с обводкой (`shoot-targets.json`).
- `agg.py`, `surface.py`, `d87.py`, `register.py` — сводка обхода, таблицы `surface/`, сверка решений 8.7, реестр карточек.
- `life-log.sample.jsonl` — журнал шагов; коды подписи и токены ссылок вырезаны.

Для обхода нужен Playwright: `NODE_PATH=/opt/node-tools/node_modules` и `web/tests/e2e-live/lib.cjs` стенда.
