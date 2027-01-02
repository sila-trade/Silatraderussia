// a3-05 sweep: samePlace (engine.ts) on every post's English and Russian name, as an invoice in Latin letters and a file in Cyrillic name them
import { samePlace } from "../../../app/web/src/lib/sila/engine";
import { POSTS } from "../../../app/web/src/lib/sila/catalog";
let bad = 0; const rows: string[] = [];
for (const [k, p] of Object.entries(POSTS)) {
  const en = (p as any).name.en, ru = (p as any).name.ru ?? en;
  const ok = samePlace(en, ru);
  if (!ok) { bad++; rows.push(`${k}\t${en}\t${ru}`); }
}
console.log(`posts ${Object.keys(POSTS).length}, English name not the same place as the Russian one: ${bad}`);
console.log(rows.join("\n"));
console.log("samePlace('Lvovsky, Moscow region','Львовский, Московская обл.') =", samePlace("Lvovsky, Moscow region", "Львовский, Московская обл."));
console.log("samePlace('Moscow','Москва') =", samePlace("Moscow", "Москва"));
