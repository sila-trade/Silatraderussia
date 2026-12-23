"use client";
import { DoorOpen, History, Landmark, Timer } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, Stepper, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: the electronic bill of lading as the product makes it, without claiming links it does not have yet (the owner,
 * 22 December: careful with the eBL "when we aren't integrated yet"): issued, endorsed and surrendered in Sila, its data
 * on DCSA's Bill of Lading standard; the page says what it changes for the people on the shipment, not why it is lawful
 * (the owner, 22 December). Behind it: one original, under the exclusive control of one holder, its integrity kept
 * (UNCITRAL MLETR Art. 10 and 11; the UK Electronic Trade Documents Act 2023, s. 2); a platform's eBL rests on its users'
 * agreement under a law that recognises eBLs: the Merchant Shipping Code of the Russian Federation (Art. 142 to 148)
 * still assumes a paper bill and its endorsement, so title-carrying eBLs are under the eBL terms, governed by English law
 * (research/13_EBL_IN_SILA.md). Transfer to other eBL platforms (DCSA's PINT API) is not claimed.
 */
export default function Ebl() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero
        title={tx("Electronic bills of lading", "Электронные коносаменты")}
        sub={tx("The carrier's bill of lading issued, endorsed and surrendered in the shipment file, one original at a time.", "Коносамент перевозчика выпускается, передаётся и сдаётся в досье поставки, всегда в одном оригинале.")}
        visual={<ScreenMini scene="ebl" priority />} />
      <Section tone="white" title={tx("From issue to delivery", "От выпуска до выдачи груза")}>
        <Stepper items={[
          { title: tx("Drafted and approved", "Проект согласован"), body: tx("The shipper approves the draft from the shipment file's data before anything is issued.", "Отправитель согласует проект по данным досье до выпуска.") },
          { title: tx("Issued by the carrier", "Выпущен перевозчиком"), body: tx("The carrier issues it in Sila from the approved draft: as an eBL, a sea waybill or paper.", "Перевозчик выпускает его в Sila по согласованному проекту: как электронный коносамент, морскую накладную или на бумаге.") },
          { title: tx("Transferred by endorsement", "Передан индоссаментом"), body: tx("To the buyer, or to the bank under a credit; only the holder can pass it on.", "Покупателю или банку по аккредитиву; передать его может только держатель.") },
          { title: tx("Surrendered for delivery", "Сдан для выдачи груза"), body: tx("The holder surrenders it, and the agent issues the delivery order into the same file.", "Держатель сдаёт его, и агент выпускает деливери-ордер в то же досье.") },
        ]} />
      </Section>
      {/* what it changes for the people on the shipment, not why it is lawful (the owner, 22 December: "why are you
          justifying it?") */}
      <Section title={tx("What it changes", "Что меняется")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card icon={Timer} title={tx("Title in minutes, not days", "Право на груз за минуты, а не дни")}>{tx("Endorsed to the buyer or the bank in the file, with no original sent by courier.", "Индоссамент покупателю или банку в досье, без пересылки оригинала курьером.")}</Card>
          <Card icon={DoorOpen} title={tx("The delivery order without the counter", "Деливери-ордер без очереди")}>{tx("The holder surrenders the bill in the file, and the agent issues the delivery order there.", "Держатель сдаёт коносамент в досье, и агент выпускает там деливери-ордер.")}</Card>
          <Card icon={Landmark} title={tx("The bank holds title until it is paid", "Банк держит право на груз до оплаты")}>{tx("Under a letter of credit the bill is endorsed to the bank, and passes on when it is paid.", "По аккредитиву коносамент индоссируется банку и передаётся дальше после оплаты.")}</Card>
          <Card icon={History} title={tx("Who holds it, at every moment", "Кто держит его в каждый момент")}>{tx("Every endorsement is signed and kept in order, so who holds the bill is never in doubt.", "Каждый индоссамент подписан и хранится по порядку, и держатель коносамента всегда известен.")}</Card>
        </div>
      </Section>
      <CtaBand title={tx("See an electronic bill of lading in Sila", "Посмотрите электронный коносамент в Sila")}
        sub={tx("From the draft to the delivery order, with the carrier, the buyer and the bank.", "От проекта до деливери-ордера, с перевозчиком, покупателем и банком.")}
        primary={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
