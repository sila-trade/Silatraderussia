// TF repro: the screens of case 1 (paid through a payment agent) on the TF stand, the check outlined in red.
// Run after c1-agent-pay.cjs: FIXTURE_PASSWORD=... node shots-c1.cjs
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { signIn } = require('./stand-api.cjs');
const SH = __dirname + '/../shots', id = require('fs').readFileSync(__dirname + '/c1-id.txt', 'utf8').trim();
const mark = async (p, re) => { const l = p.getByText(re).first(); if (await l.count()) { await l.evaluate((el) => { const t = el.closest('li,section,div') || el; t.style.outline = '4px solid #e00'; t.style.outlineOffset = '4px'; }); await l.scrollIntoViewIfNeeded(); } };
(async () => { const b = await chromium.launch();
  for (const [who, email, vp] of [['importer', 'e.sokolova@gorizont-trade.ru', { width: 1440, height: 1000 }], ['seller', 'chen.wei@everbright-light.cn', { width: 1440, height: 1000 }], ['seller-390', 'chen.wei@everbright-light.cn', { width: 390, height: 844 }]]) {
    const p = await signIn(b, email, 'ru', vp); await p.goto('http://localhost:8202/trade/shipment/?id=' + id); await p.waitForTimeout(3000);
    if (who === 'importer') { await p.getByRole('tab', { name: /Документы/ }).first().click().catch(() => {}); await p.waitForTimeout(1200); const t = p.getByText(/Платеж отправлен на счет/).first(); await t.click().catch(() => {}); await p.waitForTimeout(800); await mark(p, /признак платежного мошенничества/); await mark(p, /Перевод выполнен в RUB/); }
    else await mark(p, /Перевод выполнен в RUB/);
    await p.screenshot({ path: SH + '/TF-01-' + who + '.png', fullPage: who !== 'seller-390' });
  }
  await b.close(); })();
