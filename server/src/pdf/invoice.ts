import { PDFDocument } from "pdf-lib";
import type { Seller } from "@core/finance";
import { moscowDay, paymentPurpose, rublesInWords, vatIn, vatRateOf } from "@core/finance";
import { FINANCE_UI } from "@core/finance-ui";
import { HOME } from "@core/home";
import { msg } from "@core/msg";
import type { BillingEntry, Org } from "@core/types";
import { fmtMoney } from "../../../web/src/lib/format";
import { A4, fontsOf, M, MUTED, said, say, writer } from "./kit";

// An invoice for a top-up of an importer's balance with Sila (decision В-41): the invoice for payment (счет на оплату) as
// Russian practice lays it out — the payee's bank details above, the supplier and the buyer, one line for the advance
// for Sila's services, the VAT in it at Sila's tax system, the sum in words, the head's and chief accountant's names.
// Made from Sila's details as its administrator keeps them in «Финансы» (finance.ts); none is made without them.

const rub = (n: number) => fmtMoney(n, "RUB", HOME.language);

export async function invoicePdf(inv: Pick<BillingEntry, "id" | "rub" | "at">, seller: Seller, buyer: Org): Promise<Uint8Array> {
  const out = await PDFDocument.create({ updateMetadata: false });
  out.setTitle(said(msg("finance.invoiceTitle", { no: { code: inv.id }, date: { code: moscowDay(inv.at) } })));
  const f = await fontsOf(out);
  const w = writer(out, f);
  const L = (x: Parameters<typeof say>[0]) => say(x);
  const half = (A4.w - 2 * M) / 2;
  // (the payee's bank details, as the payment order is filled from them)
  w.row([{ t: `${L(FINANCE_UI.pdfBank)}: ${seller.bank}`, x: M, w: half + 40 }, { t: `${L(FINANCE_UI.pdfBik)} ${seller.bik}`, x: M + half + 50, w: half - 50 }], 9);
  w.row([{ t: "", x: M, w: half + 40 }, { t: `${L(FINANCE_UI.pdfAccountNo)} ${seller.corrAccount}`, x: M + half + 50, w: half - 50 }], 9);
  w.row([{ t: `ИНН ${seller.inn}  КПП ${seller.kpp}`, x: M, w: half + 40 }, { t: `${L(FINANCE_UI.pdfAccountNo)} ${seller.account}`, x: M + half + 50, w: half - 50 }], 9);
  w.row([{ t: `${L(FINANCE_UI.pdfPayee)}: ${seller.name}`, x: M, w: half + 40 }], 9);
  w.rule(8);
  w.text(said(msg("finance.invoiceTitle", { no: { code: inv.id }, date: { code: moscowDay(inv.at) } })), { size: 15, font: f.b, gap: 4 });
  w.rule(4);
  const buyerName = say(buyer.name), ids = [buyer.ids.customsCode && `ИНН ${buyer.ids.customsCode}`, buyer.ids.kpp && `КПП ${buyer.ids.kpp}`].filter(Boolean).join(", ");
  w.row([{ t: `${L(FINANCE_UI.pdfSupplier)}:`, x: M, w: 90, color: MUTED }, { t: `${seller.name}, ИНН ${seller.inn}, КПП ${seller.kpp}, ${seller.address}`, x: M + 95, w: A4.w - 2 * M - 95 }], 9);
  w.row([{ t: `${L(FINANCE_UI.pdfBuyer)}:`, x: M, w: 90, color: MUTED }, { t: [buyerName, ids, buyer.address?.street].filter(Boolean).join(", "), x: M + 95, w: A4.w - 2 * M - 95 }], 9);
  w.space(8);
  const cols = [M, M + 24, M + 290, M + 330, M + 370, M + 435];
  const head = [FINANCE_UI.pdfNo, FINANCE_UI.pdfService, FINANCE_UI.pdfQty, FINANCE_UI.pdfUnit, FINANCE_UI.pdfPrice, FINANCE_UI.pdfSum];
  const widths = [20, 262, 36, 36, 60, A4.w - M - cols[5]];
  w.row(head.map((h, i) => ({ t: L(h), x: cols[i], w: widths[i], font: f.b })), 8.5);
  w.rule(2);
  w.row(["1", L(FINANCE_UI.pdfLine), "1", L(FINANCE_UI.pdfUnitName), rub(inv.rub), rub(inv.rub)].map((t, i) => ({ t, x: cols[i], w: widths[i] })), 9);
  w.rule(4);
  const right = (label: string, value: string, bold = false) => w.row([{ t: label, x: M + 250, w: 180, font: bold ? f.b : f.r }, { t: value, x: cols[5], w: widths[5], font: bold ? f.b : f.r }], 9);
  right(`${L(FINANCE_UI.pdfTotal)}:`, rub(inv.rub));
  right(vatRateOf(seller.vat) ? said(msg("finance.vatIncluded", { rate: { n: Math.round(vatRateOf(seller.vat) * 100) } })) : `${L(FINANCE_UI.pdfNoVat)}`, vatRateOf(seller.vat) ? rub(vatIn(inv.rub, seller.vat)) : "—");
  right(`${L(FINANCE_UI.pdfToPay)}:`, rub(inv.rub), true);
  w.space(6);
  w.text(said(msg("finance.invoiceSum", { sum: { code: rub(inv.rub) } })), { size: 9 });
  w.text(rublesInWords(inv.rub), { size: 9.5, font: f.b, gap: 4 });
  w.text(said(msg("finance.invoicePurpose", { purpose: { code: paymentPurpose(inv, seller) } })), { size: 8.5, color: MUTED, gap: 4 });
  w.rule(10);
  w.space(16);
  w.row([{ t: `${L(FINANCE_UI.pdfHead)} ____________ ${seller.head}`, x: M, w: A4.w - 2 * M }], 9);
  if (seller.accountant) { w.space(10); w.row([{ t: `${L(FINANCE_UI.pdfAccountant)} ____________ ${seller.accountant}`, x: M, w: A4.w - 2 * M }], 9); }
  return out.save();
}
