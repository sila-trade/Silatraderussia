import { signIn } from "./lib.mjs";
const s = await signIn("e.sokolova@gorizont-trade.ru");
const c = (await s.get("/api/commands")).body.commands;
const l = c.filter((x) => x.link);
console.log(`${c.length} commands; ${l.length} a link may send; ${l.filter((x) => !x.signed).length} of them unsigned:`, l.filter((x) => !x.signed).map((x) => x.name).join(" "));
console.log("signed through a link:", l.filter((x) => x.signed).map((x) => x.name).join(" "));
