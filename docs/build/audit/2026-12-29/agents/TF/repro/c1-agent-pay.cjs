// TF repro, case 1 on the stand: China to Vladivostok, paid in advance through a payment agent. The importer opens the
// file, the seller sends its proforma, the importer uploads its own bank's payment order (roubles, to the agent's
// account), and the importer's and the seller's file screens are photographed with the check Sila shows.
// Run: FIXTURE_PASSWORD=... node c1-agent-pay.cjs
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { signIn, cmd, signed } = require('./stand-api.cjs');
const fs = require('fs'), D = '/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/docs', SHOTS = __dirname + '/../shots';
const up = (p, file) => p.evaluate(async (b64) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const me = await (await fetch('/api/auth/me')).json();
  const r = await fetch('/api/blobs', { method: 'POST', headers: { 'content-type': 'application/pdf', 'x-sila-csrf': me.csrf }, body: bytes }); return r.json();
}, fs.readFileSync(file).toString('base64'));
const state = (p) => p.evaluate(async () => (await (await fetch('/api/state')).json()).state);
(async () => {
  const b = await chromium.launch();
  const imp = await signIn(b, 'e.sokolova@gorizont-trade.ru');
  let r = await cmd(imp, 'createShipment', [{ mode: 'sea', country: 'CN', post: 'vladivostok', exporter: 'ningbo', currency: 'CNY', incoterm: 'FOB Shanghai', codes: ['9405420039'], products: [{ hs: '9405420039', picks: ['none'] }], share: true, broker: 'tpartner', payment: 'advance', billKind: 'swb', forwarder: 'severput' }]);
  const id = JSON.parse(r.body).result; console.log('file', id);
  console.log('appoint', JSON.stringify(await signed(imp, 'e.sokolova@gorizont-trade.ru', 'appointBroker', ['tpartner', true, id])).slice(0, 300));
  const sel = await signIn(b, 'chen.wei@everbright-light.cn');
  console.log('order', JSON.stringify(await cmd(sel, 'answerOrder', [id, true])).slice(0, 200));
  let s = (await state(sel)).shipments.find((x) => x.id === id);
  const pf = await up(sel, D + '/inv-cn.pdf');
  const pfKey = s.checklist.find((i) => i.type === 'PROFORMA').key;
  console.log('proforma', JSON.stringify(await signed(sel, 'chen.wei@everbright-light.cn', 'submitDocument', [id, pfKey, { name: 'PI-EB-2026-1187.pdf', size: pf.size, sha256: pf.sha256 }, 'member', undefined, { number: 'PI-EB-2026-1187', date: '2026-10-01', currency: 'CNY', total: 154800, lines: [{ desc: { en: 'LED ceiling lamp 24W', ru: 'Светильник потолочный светодиодный 24 Вт' }, hs: '9405420039', qty: 2400, unit: 'pcs', unitPrice: 38.5, value: 92400, origin: 'CN', netKg: 2900, grossKg: 3400, packages: 200 }, { desc: { en: 'LED panel lamp 36W', ru: 'Светильник-панель светодиодный 36 Вт' }, hs: '9405420039', qty: 1200, unit: 'pcs', unitPrice: 52, value: 62400, origin: 'CN', netKg: 2100, grossKg: 2500, packages: 100 }], payBank: 'Bank of Ningbo', payBic: 'BKNBCN2NXXX', payAccount: '6222 0212 3456 7890' }])).slice(0, 300));
  s = (await state(imp)).shipments.find((x) => x.id === id);
  const pp = await up(imp, D + '/inv-tr.pdf');
  const stKey = s.checklist.find((i) => i.type === 'SETTLE').key;
  console.log('settle', JSON.stringify(await signed(imp, 'e.sokolova@gorizont-trade.ru', 'submitDocument', [id, stKey, { name: 'platezhnoe-poruchenie-418.pdf', size: pp.size, sha256: pp.sha256 }, 'member', undefined, { number: 'ПП-418', date: '2026-10-02', currency: 'RUB', total: 1750000, payAccount: '40702810900000012345' }])).slice(0, 300));
  fs.writeFileSync(__dirname + '/c1-id.txt', id);
  for (const [who, p] of [['importer', imp], ['seller', sel]]) {
    await p.goto('http://localhost:8202/trade/shipment/?id=' + id); await p.waitForTimeout(3500);
    fs.writeFileSync(__dirname + `/c1-${who}.txt`, await p.locator('main').innerText().catch(() => ''));
    await p.screenshot({ path: SHOTS + `/raw-c1-${who}.png`, fullPage: true });
  }
  await b.close();
})();
