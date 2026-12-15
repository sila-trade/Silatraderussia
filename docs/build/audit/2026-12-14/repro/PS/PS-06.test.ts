// PS-06 repro (red while the defect stands): Sila's public texts say one thing about where data lives. The FAQ and
// /platform/security name the hosting (Render for the application, Neon for the database); the privacy policy says the
// personal data of participants in Russia is stored and processed on servers in Russia and not passed to services abroad,
// and, a few paragraphs earlier, that the test sandbox sends its e-mail through Gmail. Run: cd server && npx vitest run
// --dir <this folder> PS-06
import { expect, it } from "vitest";
import { FAQ } from "../../../../../../web/src/lib/faq";
import { PRIVACY } from "../../../../../../web/src/lib/legal";

const text = (x: unknown) => JSON.stringify(x);

it("the FAQ's hosting and the privacy policy's servers in Russia say the same", () => {
  const hosting = FAQ.map(text).join(" ");
  const privacy = text(PRIVACY);
  const inRussia = /servers in Russia/.test(privacy);
  // (fixed: the hosting abroad is named only as the test sandbox's, which holds no real company's data)
  const namesForeignHosting = /Render for the application|Neon for the database/.test(hosting) && !/The test sandbox takes test addresses only[^"]*Render for the application/.test(hosting);
  expect(inRussia && namesForeignHosting).toBe(false);
});

it("the privacy policy does not both keep data in Russia and send e-mail through Gmail", () => {
  const privacy = text(PRIVACY);
  // (fixed: Gmail only in the sandbox, which takes test addresses only, so no participant's personal data goes that way)
  const gmail = privacy.match(/[^."]*Gmail API[^"]*/g) ?? [];
  expect(/not passed to services abroad/.test(privacy) && gmail.some((x) => !/test addresses only|только тестовые адреса/.test(privacy.slice(Math.max(0, privacy.indexOf(x) - 300), privacy.indexOf(x) + x.length)))).toBe(false);
});
