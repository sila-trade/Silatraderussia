"use client";
import type { Entered } from "../sila/actions";
import type { DocType } from "../sila/types";
import { COUNTRY, POSTS } from "../sila/catalog";
import { CARRIER_PORTS, loadPlaces, placeNamed } from "../sila/places";
import { api } from "./api";
import type { ReadForForm } from "../sila/form-reading";
export { withReading, type ReadForForm } from "../sila/form-reading";

// What Sila's reader read from an uploaded file, for the sender's form (server: reader/reader.ts). Only a type Sila
// reads onto the form gets values; every other type the sender types, and the reader is measured in the background.
// Either way the sender confirms every field before signing.

export async function readForForm(sha256: string, type: DocType): Promise<ReadForForm> {
  // (a scan Sila is still reading: asked again every few seconds, the form saying Sila is reading it, for up to half an
  // hour; then it is a file Sila couldn't read yet, QA RD-10)
  for (let i = 0; ; i++) {
    // (a request that failed is a file Sila couldn't read just now, never "Sila doesn't read this kind of document")
    const r = await api<ReadForForm>("POST", "/api/reader/read", { sha256, type }).catch((): ReadForForm => ({ mode: "prefill", unreadable: true }));
    if (!r.pending) return { ...r, type };
    if (i >= 60) return { mode: "prefill", unfinished: true, type };
    await new Promise((res) => setTimeout(res, 3000));
  }
}

const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// the words that don't tell one Russian post from the others ("Big Port of Saint Petersburg", "Pogranichny road crossing")
const GENERIC = new Set(["port", "border", "russia", "international", "the", "big", "of", "road", "crossing", "airport", "seaport"]);

/**
 * A transport document's places as Sila's lists hold them. The loading place by the UN/LOCODE the document prints, else
 * by the town its address names, exactly ("Riyadh, Saudi Arabia (SARUH)", "Second Industrial City, Riyadh": Riyadh,
 * SARUH; a warehouse's street address stays on the document, the code is the town's). The place of discharge or delivery as the Russian post it names ("Pogranichny
 * road crossing, Russia"). A place it can't tell stays as read, for the sender to pick.
 */
export async function withPlaces(e: Entered, country: string, air = false): Promise<Entered> {
  const out = { ...e };
  if (out.pol?.trim() && !out.polCode && country) {
    const codes = [...out.pol.toUpperCase().matchAll(/\b([A-Z]{2}) ?([A-Z2-9]{3})\b/g)].map((m) => `${m[1]}${m[2]}`).filter((c) => !!COUNTRY[c.slice(0, 2)]);
    // a printed code names its own country, wherever the file thought the goods leave from ("Mundra, India (INMUN)"
    // shipped by a Saudi seller); a code a carrier prints for a port is that port, off an air waybill (places.ts)
    let hit: { name: string; code: string } | undefined;
    for (const c of codes) {
      hit = !air && CARRIER_PORTS[c] ? { name: CARRIER_PORTS[c], code: c } : (await loadPlaces(c.slice(0, 2))).find((p) => p.code === c);
      if (hit) break;
    }
    // else the town, wherever the address names it ("Second Industrial City, Riyadh"): the first part that is one place, or
    // the airport's code in brackets ("Frankfurt (FRA)"), as the picker finds it (places.ts placeNamed)
    if (!hit) hit = placeNamed(await loadPlaces(country), out.pol, air ? "air" : undefined);
    if (hit) { out.pol = hit.name; out.polCode = hit.code; }
  }
  if (out.pod?.trim() && !out.podCode) {
    const said = norm(out.pod), words = new Set(said.split(" "));
    // by its name, or by its code as a waybill prints the airport ("MOSCOW (SVO)") or a bill its UN/LOCODE ("RULED")
    const k = Object.keys(POSTS).find((x) => said.includes(norm(POSTS[x].name.en)) || (!!POSTS[x].name.ru && said.includes(norm(POSTS[x].name.ru))))
      ?? Object.keys(POSTS).find((x) => !!POSTS[x].locode && (words.has(POSTS[x].locode!.toLowerCase()) || words.has(POSTS[x].locode!.slice(2).toLowerCase())))
      ?? Object.keys(POSTS).find((x) => norm(POSTS[x].name.en).split(" ").some((w) => !GENERIC.has(w) && words.has(w)));
    if (k) { out.pod = POSTS[k].name.en; out.podCode = POSTS[k].locode; }
  }
  return out;
}
