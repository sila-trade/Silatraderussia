// BS (third audit): a second registration of a company already on Sila, by its ИНН and ОГРН (Gorizont's), from a
// stranger's address; then a brokerage registered under another's register entry (Tamozhenny Partner's 0384/00).
// What Sila answers, and what its reviewer sees.
import { nobody, signIn } from "./lib.mjs";
const n = nobody();
const pw = `Bs-${Math.random().toString(36).slice(2)}-Reg-2026`;
const r1 = await n.post("/api/auth/register", { kind: "trading", company: { name: "ООО «Горизонт Трейд»", cr: "1187746512348", city: "Москва", email: "bs.copy2@example.com", customsCode: "7714052367" },
  person: { name: "Иван Посторонний", role: "Директор", email: "bs.copy2@example.com" }, password: pw, lang: "ru", consent: true });
console.log("a second Gorizont (same ИНН 7714052367, same ОГРН), by a stranger:", r1.status, JSON.stringify(r1.body));
const r2 = await n.post("/api/auth/register", { kind: "broker", company: { name: "ООО «Таможенный Партнёр»", cr: "1147847268117", city: "Санкт-Петербург", email: "bs.broker@example.com", customsCode: "7801234564", licence: "0384/00" },
  person: { name: "Пётр Посторонний", role: "Директор", email: "bs.broker@example.com" }, password: pw, lang: "ru", consent: true });
console.log("a second brokerage under register entry 0384/00:", r2.status, JSON.stringify(r2.body));
const admin = await signIn("a.grigorieva@sila.ru");
const st = (await admin.get("/api/state")).body.state;
const same = Object.values(st.orgs).filter((o) => o.ids?.customsCode === "7714052367" || o.ids?.cr === "1187746512348" || o.ids?.brokerLicence === "0384/00" || o.ids?.cr === "1147847268117");
for (const o of same) console.log(`  on Sila now: ${o.id} ${o.name?.ru ?? o.name?.en} ОГРН ${o.ids?.cr} ИНН ${o.ids?.customsCode ?? ""} реестр ${o.ids?.brokerLicence ?? ""} verified=${o.verified ?? ""} member=${o.member}`);
