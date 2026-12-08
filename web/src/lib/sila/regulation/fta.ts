import { type Cite, cite } from "../law";

// What each of the Union's free trade agreements, and the CIS free trade area, asks to prove the goods' origin for its
// rates, as its rules of origin set it (the agreements in the corpus: eaeu-vn-fta-2015, eaeu-ir-fta-2023,
// eaeu-rs-fta-2019, eaeu-mn-ita-2025, eaeu-ae-epa-2025, cis-fta-2011 with cis-origin-2009, and ru-pp-736-2014 for
// Moldova's goods; read 29 November 2026), and Russia's own agreements with the CIS states outside the 2011 treaty
// (ru-az-fta-1992, ru-ge-fta-1994 with the MFA's note on the certificate, ru-tm-fta-1992, and the agreements on the trade
// regime with Abkhazia and South Ossetia, ru-ab-trade-2012 and ru-os-trade-2012; the CIS rules of 1993, which
// Uzbekistan and Turkmenistan alone still apply, cis-origin-1993; read 6 December 2026). The rates themselves, the day
// they apply from and the certificate's form are the decision on each agreement's rates, or the treaty (ru-tariff.json
// "fta", scripts/tariff/ru/fta.py). Where the rules set it, a proof is valid 12 months from its issue and the goods come
// straight from the partner or through another country under customs control; the CIS rules of 1993 set neither.

export type FtaProof = {
  /** a declaration of origin on a commercial document instead of the certificate: by the producer or exporter on a
   * consignment of a value of up to `upTo`, or only by an approved exporter, once the parties have put that system in
   * place (`approved`) */
  declaration?: { upTo: number; currency: "EUR" | "USD" } | "approved";
  /** no proof of origin is needed on goods of a customs value up to this (where the agreement itself sets it) */
  none?: { amount: number; currency: "EUR" | "USD" };
  /** the free trade regime only under a contract between residents of the states party to the rules, the goods owned
   * by one (the CIS rules, 5.1 а, б): those states */
  residents?: string[];
  /** the day the regime was last checked against its texts (the agreement, the decision on its rates, the decree): the
   * regulation watcher reads them for changes since (server/src/regulation/sources.ts, CW-10) */
  revised: string;
  /** the articles: the rates (the decision on them, or the treaty), the proofs it takes, the certificate's issue, the
   * declaration, their 12 months and direct consignment (where the rules set them), and the residents */
  cite: { rates: Cite[]; proof: Cite[]; issued: Cite[]; declaration?: Cite[]; valid?: Cite[]; direct?: Cite[]; residents?: Cite[]; none?: Cite[];
    /** the certificate issued after the goods were shipped, with the mark «ВЫДАН ВПОСЛЕДСТВИИ», where the rules allow it; none: not asked */
    retro?: Cite[] };
};

const vn = (...a: string[]) => cite("eaeu-vn-fta-2015", ...a), ir = (...a: string[]) => cite("eaeu-ir-fta-2023", ...a),
  rs = (...a: string[]) => cite("eaeu-rs-fta-2019", ...a), mn = (...a: string[]) => cite("eaeu-mn-ita-2025", ...a), ae = (...a: string[]) => cite("eaeu-ae-epa-2025", ...a),
  cis = (...a: string[]) => cite("cis-origin-2009", ...a), cis93 = (...a: string[]) => cite("cis-origin-1993", ...a);
// (the CIS rules of origin: the certificate on form СТ-1 in its original, or the declaration of origin up to USD 5,000
// (6.1, 6.2), issued by the authorised body (6.3), for one consignment, applied within 12 months (6.4); the goods sold
// between residents of the states party to the rules, owned by one, and not leaving their territories but in transit
// under customs control (5.1 а, б, г). The parties to the rules, besides Russia: Armenia, Azerbaijan, Belarus,
// Kazakhstan, Kyrgyzstan, Moldova, Tajikistan and Ukraine (the CIS's register; Uzbekistan and Turkmenistan aren't))
const CIS: Omit<FtaProof, "cite"> & { cite: Omit<FtaProof["cite"], "rates"> } = {
  declaration: { upTo: 5000, currency: "USD" }, revised: "2026-12-06", residents: ["AM", "AZ", "BY", "KZ", "KG", "MD", "TJ", "UA"],
  cite: { proof: cis("A1-6-1"), issued: cis("A1-6-3"), declaration: cis("A1-6-2"), valid: cis("A1-6-4"), direct: cis("A1-5-1"), residents: cis("A1-5-1"), retro: cis("A1-8-1") },
};
// (the CIS rules of 1993, in trade with Uzbekistan and Turkmenistan: the certificate on form CT-1 issued by the
// authorised body of the country of origin (points 10, 11), or for a consignment worth up to USD 5,000 the exporter's
// declaration on the invoice or another accompanying document (17); exported by a resident of a state party to the CIS
// free trade agreement of 15 April 1994 and imported by a resident of another (9). They set no term for the certificate
// and no rule of direct consignment)
const CIS93: Omit<FtaProof, "cite"> & { cite: Omit<FtaProof["cite"], "rates"> } = {
  declaration: { upTo: 5000, currency: "USD" }, revised: "2026-12-06", residents: ["AM", "AZ", "BY", "GE", "KZ", "KG", "MD", "TJ", "TM", "UA", "UZ"],
  cite: { proof: cis93("A1-10"), issued: cis93("A1-11"), declaration: cis93("A1-17"), residents: cis93("A1-9") },
};
const noteGe = cite("ru-mid-note-ge-2010");

export const FTA_PROOF: Record<string, FtaProof> = {
  // the certificate on form EAV only (art. 4.16), issued before or at export (4.18); none up to USD 200 (4.17)
  VN: { revised: "2026-11-29", none: { amount: 200, currency: "USD" }, cite: { rates: cite("eec-board-36-2016", "D1", "D2"), proof: vn("4-16"), issued: vn("4-18"), valid: vn("4-16"), direct: vn("4-9"), none: vn("4-17"), retro: vn("4-18") } },
  // the certificate on form CT-3, or the producer's or exporter's declaration up to EUR 5,000 (art. 6.15, 6.17); none
  // up to EUR 200 (6.16)
  IR: { revised: "2026-11-29", declaration: { upTo: 5000, currency: "EUR" }, none: { amount: 200, currency: "EUR" },
    cite: { rates: cite("eec-board-1-2025", "D1", "D2"), proof: ir("6-15"), issued: ir("6-15"), declaration: ir("6-17"), valid: ir("6-15", "6-17"), direct: ir("6-9"), none: ir("6-16") } },
  // the paper certificate on form CT-2 (Rules, art. 10, 12), or a declaration up to EUR 5,000 (art. 13); none up to
  // EUR 200 (art. 14)
  RS: { revised: "2026-11-29", declaration: { upTo: 5000, currency: "EUR" }, none: { amount: 200, currency: "EUR" },
    cite: { rates: cite("eec-board-122-2020", "D1", "D2"), proof: rs("A3-10", "A3-12"), issued: rs("A3-12"), declaration: rs("A3-13"), valid: rs("A3-12", "A3-13"), direct: rs("A3-9"), none: rs("A3-14"), retro: rs("A3-12", "A3-18") } },
  // the paper certificate on form EAM, or the producer's or exporter's declaration up to EUR 5,000 (Rules, art. 17, 19,
  // 21); none up to EUR 200 (art. 18)
  MN: { revised: "2026-11-29", declaration: { upTo: 5000, currency: "EUR" }, none: { amount: 200, currency: "EUR" },
    cite: { rates: cite("eec-board-74-2026", "D1", "D2"), proof: mn("17"), issued: mn("19"), declaration: mn("21"), valid: mn("19", "21"), direct: mn("15"), none: mn("18") } },
  // the certificate on form EAE, its original, a copy or an electronic one (art. 3.20, 3.22); a declaration only by an
  // approved exporter, once the parties have notified the system in place (3.24, 3.25); none up to USD 200 (3.21)
  AE: { revised: "2026-11-29", declaration: "approved", none: { amount: 200, currency: "USD" },
    cite: { rates: cite("eec-board-113-2026", "D1", "D2"), proof: ae("3-20"), issued: ae("3-22"), declaration: ae("3-24", "3-25"), valid: ae("3-22", "3-25"), direct: ae("3-17"), none: ae("3-21") } },
  // the CIS free trade area: no duty on the goods of the other parties' origin (Договор от 18.10.2011, ст. 2); Uzbekistan
  // under its protocol (ст. 1, 2, приложение 1), its goods proved under the CIS rules of 1993
  TJ: { ...CIS, cite: { ...CIS.cite, rates: cite("cis-fta-2011", "2") } },
  UZ: { ...CIS93, cite: { ...CIS93.cite, rates: [...cite("cis-fta-uz-2013", "1", "2"), ...cite("cis-fta-2011", "2")] } },
  // Russia's own agreements: Azerbaijan's goods proved under the CIS rules of 2009 it is party to, Turkmenistan's under
  // those of 1993 (art. 1)
  AZ: { ...CIS, cite: { ...CIS.cite, rates: cite("ru-az-fta-1992", "1") } },
  TM: { ...CIS93, cite: { ...CIS93.cite, rates: cite("ru-tm-fta-1992", "1") } },
  // Georgia's: the certificate on form CT-1 of 12 boxes, in Russian, its original, the FCS takes under the MFA's note
  // until rules of origin are agreed under the agreement; no declaration of origin, no term
  GE: { revised: "2026-12-06", residents: ["GE"], cite: { rates: cite("ru-ge-fta-1994", "1"), proof: noteGe, issued: noteGe, direct: noteGe, residents: noteGe } },
  // Abkhazia's and South Ossetia's goods, under Russia's agreements on the trade regime with each (Art. 1), proved under
  // the CIS rules of 2009 as Russia applies them (Art. 3; Art. 2), between residents of Russia and the partner (RC-13)
  AB: { ...CIS, residents: ["AB"], cite: { ...CIS.cite, rates: cite("ru-ab-trade-2012", "1") } },
  OS: { ...CIS, residents: ["OS"], cite: { ...CIS.cite, rates: cite("ru-os-trade-2012", "1") } },
  // Moldova's goods too, but those of the headings on which Russia levies the ЕТТ's rates (ПП РФ от 31.07.2014 № 736,
  // п. 1 and its list)
  MD: { ...CIS, cite: { ...CIS.cite, rates: [...cite("cis-fta-2011", "2"), ...cite("ru-pp-736-2014", "D1", "A1")] } },
};
