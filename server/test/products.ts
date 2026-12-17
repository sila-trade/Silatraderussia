import { codeChoices, NONE_CHOSEN } from "@core/engine";
import { DEVICE_ROW } from "@core/tariff";

/** What the goods are under each code whose documents the code alone doesn't settle, as the opening form asks it (engine.ts
 * codeChoices): none of the lists' products, and a medical device where `device` and the code has the choice. */
export const productsFor = (codes: string[], device = false) => [...new Set(codes)].filter((hs) => codeChoices(hs).length)
  .map((hs) => ({ hs, picks: device && codeChoices(hs).some((c) => c.key === DEVICE_ROW) ? [DEVICE_ROW] : [NONE_CHOSEN] }));

/** A new file's details with what the goods are said as the opening form asks it (productsFor), where they don't say it. */
export function withProducts<T extends object>(o: T, device = false): T {
  const x = o as { codes?: string[]; lines?: { hs: string }[]; others?: { codes: string[] }[]; products?: unknown };
  if (x.products) return o;
  const codes = [...(x.lines?.map((l) => l.hs) ?? x.codes ?? []), ...(x.others ?? []).flatMap((y) => y.codes)];
  const products = productsFor(codes, device);
  return products.length ? { ...o, products } : o;
}
