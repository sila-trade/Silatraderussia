import type { Tri } from "./i18n";
import { HOSTING, PRICING } from "./site";

// (the public site's own copy carries Russian too: it shows on the site's pages, never on the platform's)
const b = (en: string, ru?: string): Tri => ({ en, ...(ru ? { ru } : {}) });

export type Audience = "general" | "importers" | "exporters" | "brokers" | "logistics" | "banks" | "customs";
export type FaqItem = { id: string; for: Audience[]; q: Tri; a: Tri; link?: { href: string; label: Tri } };

/** Straight answers, written only from what the site and the platform state. Read by /faq/ and the Solutions pages. */
export const FAQ: FaqItem[] = [
  { id: "what", for: ["general"],
    q: b("What is Sila?", "Что такое Sila?"),
    a: b("The ecosystem for foreign trade and customs. Every party to a deal, from the supplier abroad to customs and the banks, works on one consignment with the same verified data, and the documents are checked before the goods arrive.",
      "Экосистема внешней торговли и таможни. Все участники сделки, от иностранного поставщика до таможни и банков, работают с одной партией и одними проверенными данными, а документы проверяются до прибытия товаров."),
    link: { href: "/platform/how-it-works/", label: b("How Sila works", "Как работает Sila") } },
  { id: "customs-system", for: ["general", "brokers", "customs"],
    q: b("Does Sila replace the customs systems?", "Заменяет ли Sila системы таможни?"),
    a: b("No. Sila passes verified documents and data to them. The declaration is filed as it is today, and customs decides on release in its own system.",
      "Нет. Sila передает им проверенные документы и данные. Декларация подается так же, как сейчас, а решение о выпуске таможня принимает в своей системе.") },
  { id: "who-sees", for: ["general", "importers", "exporters"],
    q: b("Who can see my documents?", "Кто видит мои документы?"),
    a: b("Only the parties to the consignment who need them for the deal. The importer decides who receives each document, and every opening is logged.",
      "Только участники партии, которым они нужны по сделке. Импортер решает, кто получает каждый документ, а каждое открытие фиксируется."),
    link: { href: "/platform/security/", label: b("Records you can rely on", "Записи, которым можно доверять") } },
  { id: "supplier", for: ["importers", "exporters"],
    q: b("What if my supplier isn't on Sila?", "Что, если моего поставщика нет в Sila?"),
    a: b("The supplier receives a secure link to the request by e-mail and uploads its documents with no account. The e-mail carries only the link, never the documents.",
      "Поставщик получает по почте защищенную ссылку на запрос и загружает документы без учетной записи. Письмо содержит только ссылку, а не документы.") },
  { id: "cost", for: ["general", "importers"],
    q: b("What does Sila cost?", "Сколько стоит Sila?"),
    a: PRICING },
  { id: "modes", for: ["general", "importers", "exporters"],
    q: b("Which modes of transport does Sila cover?", "Какие виды транспорта охватывает Sila?"),
    a: b("Sea, rail, road and air, from any country, including customs transit to an inland customs post.",
      "Морской, железнодорожный, автомобильный и воздушный транспорт из любой страны, в том числе таможенный транзит до внутренней таможни.") },
  { id: "requirements", for: ["general", "importers"],
    q: b("How does Sila know which documents my goods need?", "Как Sila определяет, какие документы нужны для товара?"),
    a: b("By the commodity code, the origin, the route and the terms of the deal. The documents, permits and payments follow from fixed rules based on published law.",
      "По коду ТН ВЭД, происхождению, маршруту и условиям сделки. Документы, разрешения и платежи определяются фиксированными правилами по опубликованным нормам права.") },
  { id: "ai", for: ["general", "customs", "brokers"],
    q: b("What does artificial intelligence do in Sila?", "Что делает в Sila искусственный интеллект?"),
    a: b("It reads uploaded documents into data and analyses trade: it finds deviations and signs of violations, proposes risk signals and answers questions with a reference to the source. Every decision stays with people and with the bodies that own it.",
      "Переносит загруженные документы в данные и анализирует торговлю: находит отклонения и признаки нарушений, предлагает сигналы риска и отвечает на вопросы со ссылкой на источник. Решения всегда остаются за людьми и органами, которым они принадлежат.") },
  { id: "team", for: ["brokers"],
    q: b("Can my whole team work in Sila?", "Может ли в Sila работать вся команда?"),
    a: b("Yes. Everyone works on the clients' consignments and prepares declarations, and the authorised person signs.",
      "Да. Все сотрудники работают с партиями клиентов и готовят декларации, а подписывает уполномоченное лицо.") },
  { id: "customs-integrate", for: ["customs"],
    q: b("Do the customs systems need changes?", "Нужно ли дорабатывать системы таможни?"),
    a: b("No. Officers work in Sila in the browser, and decisions are taken in the customs systems as today.",
      "Нет. Должностные лица работают в Sila через браузер, а решения принимаются в системах таможни, как и сейчас.") },
  { id: "customs-access", for: ["customs"],
    q: b("Which consignments does customs see?", "Какие партии видит таможня?"),
    a: b("Those sent to its post with the importer's consent. Every opening is logged.",
      "Партии, направленные на ее пост с согласия импортера. Каждое открытие фиксируется.") },
  { id: "bank-examines", for: ["banks"],
    q: b("Does Sila examine documents for the bank?", "Проверяет ли Sila документы за банк?"),
    a: b("No. Sila's check against the credit's terms is for reference. The bank examines the documents and pays in its own systems.",
      "Нет. Сверка Sila с условиями аккредитива носит справочный характер. Документы проверяет и платеж проводит банк в своих системах.") },
  { id: "bank-account", for: ["banks"],
    q: b("Does the bank need an account?", "Нужна ли банку учетная запись?"),
    a: b("No. The importer sends the bank a secure link to one consignment, open while the credit or collection runs.",
      "Нет. Импортер направляет банку защищенную ссылку на одну партию, которая действует, пока длится аккредитив или инкассо.") },
  { id: "certified", for: ["general", "customs", "banks"],
    q: b("Where is the data kept?", "Где хранятся данные?"),
    a: HOSTING,
    link: { href: "/platform/security/", label: b("Records you can rely on", "Записи, которым можно доверять") } },
];

export const faqFor = (a: Audience, n = 5) => FAQ.filter((f) => f.for.includes(a)).slice(0, n);
