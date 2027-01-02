const seller = { name: "ООО «Т4 Сила Операции»", inn: "7709998127", kpp: "770901001", ogrn: "1237700123451", address: "г. Москва, ул. Тестовая, д. 1", bik: "044599123", bank: "АО «Т4 Тестовый расчетный банк»", account: "40702810300000012345", corrAccount: "30101810600000000123", head: "Генеральный директор Петров П. П.", accountant: "Иванова И. И.", vat: "osn22" };
const o = {};
o.bad = await call("S", "saveSeller", [{ ...seller, inn: "7709998128" }]);
o.save = await call("S", "saveSeller", [seller]);
o.on = await call("S", "setBilling", [true]);
await go("S", "/admin/finances/"); o.t = (await text("S")).slice(0, 1800);
return o;
