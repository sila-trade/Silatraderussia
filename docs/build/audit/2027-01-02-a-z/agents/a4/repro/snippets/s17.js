const o = {};
o.add = await call("S", "addOrg", [{ kind: "bank", name: { en: "T4 Test Bank", ru: "АО «Т4 Тестовый Банк»" }, email: "t4-bank@t4.az.test", country: "RU", city: "Москва" }]);
const id = JSON.parse(o.add.body).result;
o.person = await call("S", "addPersonAt", [id, { name: "Ольга Банкова", email: "t4-bank-admin@t4.az.test", title: "Начальник отдела документарных операций" }]);
await go("S", "/admin/organisations/"); o.orgs = (await text("S")).split("АО «Т4 Тестовый Банк»")[1]?.slice(0, 300);
o.mail = (await mail("t4-bank-admin@t4.az.test")).map((m) => ({ subj: m.subject ?? m.subj, status: m.status }));
return o;
