// TF repro, case 14 on the stand: the demo credit file SF-26-0415. The seller (Siam Tyre) confirms its certificate of
// origin, the last document the credit calls for; the set goes to the issuing bank, and the seller's screen tells it to
// courier the originals to the issuing bank in Russia. Screens of the seller and the bank, the instruction outlined.
// Run: FIXTURE_PASSWORD=... node lc-stand.cjs
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { signIn, cmd, signed } = require('./stand-api.cjs');
const SH = __dirname + '/../shots', F = 'SF-26-0415', fs = require('fs');
const mark = async (p, re) => { const l = p.getByText(re).first(); if (await l.count()) { await l.evaluate((el) => { const t = el.closest('li,section,div') || el; t.style.outline = '4px solid #e00'; t.style.outlineOffset = '4px'; }); await l.scrollIntoViewIfNeeded(); return true; } return false; };
(async () => {
  const b = await chromium.launch();
  const sel = await signIn(b, 'somchai@siamtyre.co.th');
  let r = await cmd(sel, 'resolveReview', ['RV-0415-COO']);
  if (r.status === 428) r = await signed(sel, 'somchai@siamtyre.co.th', 'resolveReview', ['RV-0415-COO']);
  console.log('resolveReview', r.status, r.body.slice(0, 200));
  await sel.goto('http://localhost:8202/trade/shipment/?id=' + F); await sel.waitForTimeout(3000);
  fs.writeFileSync(__dirname + '/lc-seller.txt', await sel.locator('main').innerText().catch(() => ''));
  console.log('marked', await mark(sel, /оригинал/i));
  await sel.screenshot({ path: SH + '/TF-07-seller.png', fullPage: false });
  const bank = await signIn(b, 's.romanova@sevkapbank.ru');
  await bank.goto('http://localhost:8202/bank/'); await bank.waitForTimeout(3000);
  fs.writeFileSync(__dirname + '/lc-bank.txt', await bank.locator('main').innerText().catch(() => ''));
  await bank.screenshot({ path: SH + '/raw-lc-bank.png', fullPage: true });
  await b.close();
})();
