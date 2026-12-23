"use client";
import { Anchor, BadgeCheck, Banknote, CircleCheck, Coins, FileText, Globe, ListChecks, Scale, ScanSearch, ScrollText, Ship, ShieldCheck, SlidersHorizontal, Truck } from "lucide-react";
import { Card, CtaBand, IconTile, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import type { SceneId } from "@/lib/scenes";

/**
 * Platform: how Sila works, as the shipment file runs, in the order the trade runs it (the product's own steps,
 * lib/sila/process.ts): the order is set up, the supplier accepts it, the import approvals, the supplier's documents,
 * shipping, payment on the agreed terms, the declaration prepared on the way, customs' and the agencies' review before
 * arrival, arrival and release, one thing to a step (the owner, 22 December); at each step who acts, and the importer's own
 * screen at the steps that are the importer's to see or do (the owner, 17 December, on the Russian site: "chronological,
 * starting from the order's set-up", "more screens, what depends on the importer"). Then what is checked, and what
 * Sila covers.
 */
export default function HowItWorks() {
  const tx = useTx();
  const steps: { icon: typeof Anchor; name: string; who: string[]; line: string; scene?: SceneId }[] = [
    { icon: SlidersHorizontal, name: tx("The order", "Заказ"), who: [tx("Importer", "Импортёр"), "Sila"],
      line: tx("The importer opens the file and names the supplier, the goods with their commodity codes, the Incoterms delivery terms, the mode of transport and the customs broker. Sila at once shows the documents, permits and duty the shipment needs.",
        "Импортёр открывает досье и указывает поставщика, товары с кодами ТН ВЭД, условия поставки по Инкотермс, вид транспорта и таможенного представителя. Sila сразу показывает документы, разрешения и пошлины, которые понадобятся."),
      scene: "docs-due" },
    { icon: CircleCheck, name: tx("Order acceptance", "Подтверждение заказа"), who: [tx("Supplier", "Поставщик"), tx("Customs broker", "Таможенный представитель")],
      line: tx("The supplier receives the request through a link, accepts the order and issues its proforma invoice. The customs broker takes the shipment on.",
        "Поставщик получает запрос по ссылке, принимает заказ и выставляет проформу-инвойс. Таможенный представитель принимает поставку к оформлению."),
      scene: "request" },
    { icon: BadgeCheck, name: tx("Permits", "Разрешительные документы"), who: [tx("Importer", "Импортёр"), tx("Controlling bodies", "Контролирующие органы")],
      line: tx("Before the goods ship, the importer obtains the permits the goods need, such as a certificate of conformity to the EAEU technical regulations or Rosselkhoznadzor's import permit, and adds them to the file.", "До отгрузки импортёр получает нужные для товара разрешительные документы, например сертификат соответствия техническим регламентам ЕАЭС или разрешение Россельхознадзора на ввоз, и добавляет их в досье."),
      scene: "documents" },
    { icon: FileText, name: tx("The supplier's documents", "Документы поставщика"), who: [tx("Supplier", "Поставщик"), "Sila"],
      line: tx("Before the goods ship, the supplier uploads the invoice, the packing list and the certificates. Sila checks each against the order and the file's other documents, and the sender corrects any discrepancy.", "До отгрузки поставщик загружает инвойс, упаковочный лист и сертификаты. Sila сверяет каждый документ с заказом и остальными документами досье, а расхождение исправляет отправитель."),
      scene: "dates-fix" },
    { icon: Ship, name: tx("Shipping", "Отгрузка"), who: [tx("Carrier", "Перевозчик"), tx("Supplier", "Поставщик")],
      line: tx("The goods leave, and the carrier issues the transport document into the same file: the bill of lading, the CMR consignment note, the SMGS rail waybill or the air waybill.", "Товар отправлен, и перевозчик выпускает транспортный документ в то же досье: коносамент, накладную CMR, железнодорожную накладную СМГС или авианакладную.") },
    { icon: Banknote, name: tx("Payment", "Оплата"), who: [tx("Bank", "Банк"), tx("Importer", "Импортёр"), tx("Supplier", "Поставщик")],
      line: tx("Payment runs on the terms the parties agreed, and where a bank takes part it works on the same checked documents, in the same file.", "Оплата идёт на условиях, согласованных сторонами, а если участвует банк, он работает с теми же проверенными документами в том же досье."),
      scene: "bankset" },
    { icon: ScrollText, name: tx("The declaration", "Декларация на товары"), who: [tx("Customs broker", "Таможенный представитель"), "Sila"],
      line: tx("While the goods are on the way, the goods declaration is prepared from the checked documents, ready for the customs broker to review and file.", "Пока товар в пути, декларация на товары готовится по проверенным документам, и таможенному представителю остаётся проверить и подать её."),
      scene: "declaration" },
    { icon: ScanSearch, name: tx("Review before arrival", "Проверка до прибытия"), who: [tx("Customs", "Таможня"), tx("Controlling bodies", "Контролирующие органы")],
      line: tx("Customs and the controlling bodies see the file and what the checks found before the goods arrive, and plan inspection and sampling.", "Таможня и контролирующие органы видят досье и результаты проверок до прибытия товара и планируют досмотр и отбор проб."),
      scene: "pack" },
    { icon: Anchor, name: tx("Arrival and release", "Прибытие и выпуск"), who: [tx("Shipping agent", "Морской агент"), tx("Customs broker", "Таможенный представитель"), tx("Customs", "Таможня")],
      line: tx("The shipping agent issues the delivery order, the customs broker files the declaration, and customs releases the goods. Every step stays in the file's history.", "Морской агент выдаёт деливери-ордер, таможенный представитель подаёт декларацию, и таможня выпускает товар. Каждый шаг остаётся в истории досье."),
      scene: "file" },
  ];
  /** what is checked, by family, each check one the product makes (engine.ts check labels, signals.ts, diligence.ts) */
  const checks = [
    { icon: ListChecks, title: tx("Documents against each other", "Документы между собой"), items: [
      tx("Weights and packages agree", "Вес и количество мест совпадают"),
      tx("Values and the invoice's sums", "Стоимость и итоги инвойса"),
      tx("Parties and the consignee", "Стороны и получатель"),
      tx("Transport references and the port of entry", "Транспортные реквизиты и пункт ввоза"),
    ] },
    { icon: Scale, title: tx("The goods and the law", "Товар и закон"), items: [
      tx("Codes in the EAEU commodity nomenclature", "Коды по ТН ВЭД ЕАЭС"),
      tx("Bans, restrictions and the law's conditions", "Запреты, ограничения и условия закона"),
      tx("Permits and certificates each line needs", "Разрешительные документы по каждой позиции"),
      tx("Food in date on arrival, the tests it needs", "Срок годности продуктов и нужные исследования"),
    ] },
    { icon: Coins, title: tx("Value and duty", "Стоимость и пошлины"), items: [
      tx("Price far below or above import prices for similar goods", "Цена намного ниже или выше цен импорта однородных товаров"),
      tx("Value against the exporter's own export declaration", "Стоимость против экспортной декларации"),
      tx("Tariff preferences and proof of origin", "Тарифные преференции и подтверждение происхождения"),
      tx("Anti-dumping duties", "Антидемпинговые пошлины"),
    ] },
    { icon: ShieldCheck, title: tx("Parties and integrity", "Участники и добросовестность"), items: [
      tx("Documents already used on another file", "Документы, уже использованные в другом досье"),
      tx("Suppliers screened against sanctions lists daily", "Ежедневная проверка поставщиков по санкционным спискам"),
      tx("Companies and their signatories verified", "Проверка компаний и подписантов"),
      tx("Each document signed by its sender", "Каждый документ подписан отправителем"),
    ] },
  ];
  const covers = [
    { icon: Truck, title: tx("Any mode of transport", "Любой вид транспорта"),
      line: tx("Sea, rail, road and air transport, including customs transit.", "Морской, железнодорожный, автомобильный и воздушный транспорт, в том числе таможенный транзит.") },
    { icon: Globe, title: tx("Any country", "Любая страна"),
      line: tx("Suppliers, carriers and banks anywhere take part in the same file.", "Поставщики, перевозчики и банки из любой страны работают в том же досье.") },
    { icon: ShieldCheck, title: tx("Any payment terms", "Любые условия расчётов"),
      line: tx("Advance payment, open account, documentary collection and letter of credit.", "Предоплата, открытый счёт, документарное инкассо и аккредитив.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("How Sila works", "Как работает Sila")}
        sub={tx("One shipment file carries the deal from the order to release.", "Одно досье поставки ведёт сделку от заказа до выпуска.")}
        visual={<ScreenMini scene="release" priority />} />
      <Section tone="white" title={tx("From the order to release", "От заказа до выпуска")}>
        <ol className="relative mx-auto max-w-[1080px]">
          <span aria-hidden className="absolute bottom-8 start-5 top-5 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] sm:start-6" />
          {steps.map((st) => (
            <li key={st.name} className="relative grid grid-cols-1 gap-2 pb-10 ps-16 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-8 sm:pb-14 sm:ps-20">
              <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 sm:size-12">
                <st.icon className="size-[18px] sm:size-5" strokeWidth={1.75} />
              </span>
              <div className="sm:pt-2.5">
                <h3 className="text-[15px] font-semibold leading-snug text-fg sm:text-[16px]">{st.name}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {st.who.map((w) => <span key={w} className="rounded-full border border-line bg-ice-50 px-2.5 py-0.5 text-caption text-fg/80">{w}</span>)}
                </div>
              </div>
              <div className="sm:pt-2.5">
                <p className="text-small text-muted">{st.line}</p>
                {/* the screen under its step, no note under it (the owner, 22 December) */}
                {st.scene && <div className="mt-5 max-sm:-ms-16 md:max-w-[680px]"><ScreenMini scene={st.scene} /></div>}
              </div>
            </li>
          ))}
        </ol>
      </Section>
      {/* every family of checks in one sheet (the owner, 21 December: "more sophisticated and comprehensive, a better visual") */}
      <Section title={tx("What Sila checks", "Что проверяет Sila")}
        sub={tx("Fixed rules on every document as it arrives, with the same answer every time; whoever sent a document corrects what is flagged.", "Фиксированные правила для каждого документа при поступлении, с одним и тем же ответом каждый раз; отмеченное исправляет отправитель документа.")}>
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[rgb(11_29_59/0.08)] bg-[rgb(11_29_59/0.08)] shadow-card sm:grid-cols-2 lg:grid-cols-4">
          {checks.map((c) => (
            <div key={c.title} className="bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <IconTile icon={c.icon} size="sm" />
                <h3 className="text-[15.5px] font-semibold leading-snug text-fg sm:text-title">{c.title}</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {c.items.map((it) => (
                  <li key={it} className="flex items-start gap-2.5 text-small leading-snug text-fg/85">
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-sea-600" strokeWidth={1.9} />{it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
      <Section tone="white" title={tx("Any route, any terms", "Любой маршрут, любые условия")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {covers.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("See Sila on your shipment", "Покажем Sila на примере вашей поставки")}
        sub={tx("We go through every step with you, from the order to release.", "Пройдём вместе все шаги, от заказа до выпуска.")} />
    </SitePage>
  );
}
