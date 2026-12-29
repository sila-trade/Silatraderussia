// TF repro: signs in on the TF stand as a demo person and sends commands through the product's own API from the page
// (POST /api/commands/:name), as the screens do. Usage: FIXTURE_PASSWORD=... node stand-api.cjs <email> <script.json>
// where script.json is [[name, args], ...]; prints each result.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = 'http://localhost:8202';
module.exports.signIn = async (b, email, lang = 'ru', viewport = { width: 1440, height: 1000 }) => {
  const ctx = await b.newContext({ viewport, locale: 'ru-RU' }); const p = await ctx.newPage();
  await p.goto(BASE + '/login/'); await p.evaluate((l) => localStorage.setItem('lang', l), lang); await p.goto(BASE + '/login/');
  await p.waitForSelector('#kc-form-login', { timeout: 20000 });
  await p.fill('#username', email); await p.fill('#password', process.env.FIXTURE_PASSWORD); await p.click('#kc-login');
  await p.waitForURL(/\/(trade|broker|bank|customs|agency|platform)\//, { timeout: 20000 }).catch(() => {}); return p;
};
module.exports.cmd = (p, name, args) => p.evaluate(async ([name, args]) => {
  const me = await (await fetch('/api/auth/me')).json();
  const r = await fetch('/api/commands/' + name, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sila-csrf': me.csrf }, body: JSON.stringify({ args, key: 'tf-' + name + '-' + Math.random().toString(36).slice(2) }) });
  return { status: r.status, body: await r.text() };
}, [name, args]);
if (require.main === module) (async () => {
  const b = await chromium.launch(); const p = await module.exports.signIn(b, process.argv[2]);
  for (const [n, a] of JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8'))) console.log(n, JSON.stringify(await module.exports.cmd(p, n, a)).slice(0, 600));
  await b.close();
})();
// a signed act: the statement begun, the person's re-authentication at Keycloak, then the command with its signature
module.exports.signed = async (p, email, name, args) => {
  const begun = await p.evaluate(async ([name, args]) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch('/api/sign/begin', { method: 'POST', headers: { 'content-type': 'application/json', 'x-sila-csrf': me.csrf }, body: JSON.stringify({ title: name, fields: [], act: { name, args } }) });
    return r.json();
  }, [name, args]);
  if (!begun.id) return { status: 0, body: JSON.stringify(begun) };
  await p.goto('http://localhost:8202/api/sign/idp/start?id=' + begun.id);
  if (await p.locator('#kc-form-login, #password').count()) { if (await p.locator('#username').count()) await p.fill('#username', email); await p.fill('#password', process.env.FIXTURE_PASSWORD); await p.click('#kc-login'); }
  await p.waitForURL(/\/api\/sign\/idp\/done/, { timeout: 20000 }).catch(() => {});
  const back = p.url(); await p.goto('http://localhost:8202/trade/'); await p.waitForTimeout(800);
  return p.evaluate(async ([name, args, sig]) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch('/api/commands/' + name, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sila-csrf': me.csrf }, body: JSON.stringify({ args, key: 'tf-' + name + '-' + Math.random().toString(36).slice(2), signature: sig }) });
    return { status: r.status, body: await r.text() };
  }, [name, args, begun.id]).then((x) => ({ ...x, back }));
};
