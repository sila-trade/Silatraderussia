// PS-07 repro and proposed class guard (red while the defect stands): a Bi pair says the same thing in both languages,
// so it names the same posts, places, countries and modes in English and in Russian. Words that narrow the law (an
// example post where the rule is general) or change it between the languages are caught here, for the document library
// (library.ts: what a document is and where it shows up) and the FAQ (faq.ts). The guard for the class would run the same
// comparison over every Bi in the rules core and the message catalogue. Run: cd server && npx vitest run --dir <this
// folder> PS-07
import { expect, it } from "vitest";
import { COUNTRY, POSTS } from "@core/catalog";
import { LIBRARY } from "@core/library";
import { FAQ } from "../../../../../../web/src/lib/faq";

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// each name as [English, Russian stem]: the posts (short and full) and the countries other than Russia (the modes the
// FAQ leaves out in one language, card PS-07, are listed by hand: a stem test of modes is too loose to guard with)
const NAMES: [RegExp, RegExp, string][] = [
  [/Sheremetyevo/, /Шереметьев/, "Sheremetyevo"], [/Pogranichny/, /Пограничн/, "Pogranichny"], [/Verkhny Lars/, /Верхний Ларс/, "Verkhny Lars"],
  [/Zabaikalsk/, /Забайкальск/, "Zabaikalsk"], [/Grodekovo/, /Гродеково/, "Grodekovo"], [/Kani-Kurgan/, /Кани-Курган/, "Kani-Kurgan"],
  [/\bSaudi\b/, /Саудов/, "Saudi"],
  ...Object.entries(COUNTRY).filter(([k, c]) => k !== "RU" && c.ru).map(([, c]) => c).map((c): [RegExp, RegExp, string] => [new RegExp(`\\b${esc(c.en)}\\b`), new RegExp(esc(c.ru!.slice(0, Math.max(4, c.ru!.length - 2)))), c.en]),
  ...Object.values(POSTS).filter((p) => p.name.ru).map((p): [RegExp, RegExp, string] => [new RegExp(esc(p.name.en), "i"), new RegExp(esc(p.name.ru!), "i"), p.name.en]),
];
const differ = (en: string, ru: string) => NAMES.filter(([e, r]) => e.test(en) !== r.test(ru)).map(([, , n]) => n);

it("the library and the FAQ name the same places and modes in both languages", () => {
  const pairs = [
    ...LIBRARY.flatMap((x) => [x.desc, ...(x.here ? [x.here] : [])].map((t) => [`library ${x.type}`, t.en, t.ru ?? ""] as const)),
    ...FAQ.map((f) => [`faq ${f.id}`, f.a.en, f.a.ru ?? ""] as const),
  ];
  const off = pairs.map(([where, en, ru]) => ({ where, names: differ(en, ru), en })).filter((x) => x.names.length);
  console.log(off.map((x) => `${x.where}: ${x.names.join(", ")} | ${x.en.slice(0, 90)}`).join("\n"));
  expect(off).toEqual([]);
});
