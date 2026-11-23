// Picking the goods in a new shipment as a user does: each line found in the EAEU tariff by its code, then added.
const dotted = (hs) => hs.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1.$2.$3.$4.$5");
async function pickGoods(p, codes) {
  for (const c of codes) {
    await p.fill("#goods-search", c);
    const row = p.locator("ul[aria-label] button").filter({ hasText: dotted(c) }).first();
    await row.waitFor({ timeout: 20000 });
    await row.click(); await p.waitForTimeout(150);
  }
}
/**
 * The new file's deal and transport, chosen as a user does (the form assumes none of it). The deal step: by sea unless
 * asked otherwise, the terms, then how the supplier is paid. Then the transport step: Saint Petersburg unless asked otherwise,
 * and the forwarder. Dates and the port of loading aren't asked when a file opens: the booking gives them (setDates,
 * on the file). It ends on the transport step.
 */
async function transport(p, _place, { mode = /^Sea$/, post = "spb", term = /^FOB/, payment = /^Open account/, bill = /^(Paper bill of lading|بوليصة شحن ورقية)/, forwarder } = {}) {
  await p.getByRole("button", { name: mode }).click(); await p.waitForTimeout(200);
  if (term) await p.getByRole("button", { name: term }).first().click();
  if (payment) await p.getByRole("button", { name: payment }).click();
  // by sea, the bill of lading the buyer and seller agreed on (asked only by sea)
  if (bill && await p.getByRole("button", { name: bill }).count()) await p.getByRole("button", { name: bill }).click();
  await p.getByRole("button", { name: /^(Continue|متابعة)$/ }).click(); await p.waitForTimeout(300);
  if (await p.locator(`#post option[value=${post}]`).count()) await p.locator("#post").selectOption(post);
  if (forwarder) await p.locator("#forwarder").selectOption({ label: forwarder });
}
/** Once booked: the dates, set on the open file's key facts (days from today). */
async function setDates(p, etd = 3, eta = 20) {
  const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await p.getByRole("button", { name: /^(Add dates|Change dates|أضف المواعيد|غيّر المواعيد)$/ }).first().click(); await p.waitForTimeout(300);
  const dlg = p.getByRole("dialog");
  await dlg.locator("input[type=date]").nth(0).fill(typeof etd === "string" ? etd : d(etd));
  await dlg.locator("input[type=date]").nth(1).fill(typeof eta === "string" ? eta : d(eta));
  await dlg.getByRole("button", { name: /^(Save the new dates|احفظ المواعيد الجديدة)$/ }).click(); await p.waitForTimeout(400);
}
/** Desks: a line no authority releases, for a file whose goods don't matter to the test */
const DESKS = "940330100000";
/** Chairs: another line no authority releases */
const CHAIRS = "940161000004";
module.exports = { pickGoods, transport, setDates, dotted, DESKS, CHAIRS };
