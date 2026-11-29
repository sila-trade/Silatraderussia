import { type Cite, cite } from "../law";

// What each of the Union's free trade agreements asks to prove the goods' origin for its rates, as its rules of origin
// set it (the agreements in the corpus: eaeu-vn-fta-2015, eaeu-ir-fta-2023, eaeu-rs-fta-2019, eaeu-mn-ita-2025,
// eaeu-ae-epa-2025; read 29 November 2026). The rates themselves, the day they apply from and the certificate's form are
// the decision on each agreement's rates (ru-tariff.json "fta", scripts/tariff/ru/fta.py). Every proof is valid 12
// months from its issue, and the goods come straight from the partner or through another country under customs control.

export type FtaProof = {
  /** a declaration of origin on a commercial document instead of the certificate: by the producer or exporter on a
   * consignment of a customs value of up to `upToEur`, or only by an approved exporter, once the parties have put that
   * system in place (`approved`) */
  declaration?: { upToEur: number } | "approved";
  /** no proof of origin is needed on goods of a customs value up to this */
  none: { amount: number; currency: "EUR" | "USD" };
  /** the articles: the proofs it takes, the certificate's issue, the declaration, their 12 months, direct consignment */
  cite: { proof: Cite[]; issued: Cite[]; declaration?: Cite[]; valid: Cite[]; direct: Cite[] };
};

const vn = (...a: string[]) => cite("eaeu-vn-fta-2015", ...a), ir = (...a: string[]) => cite("eaeu-ir-fta-2023", ...a),
  rs = (...a: string[]) => cite("eaeu-rs-fta-2019", ...a), mn = (...a: string[]) => cite("eaeu-mn-ita-2025", ...a), ae = (...a: string[]) => cite("eaeu-ae-epa-2025", ...a);

export const FTA_PROOF: Record<string, FtaProof> = {
  // the certificate on form EAV only (art. 4.16), issued before or at export (4.18); none up to USD 200 (4.17)
  VN: { none: { amount: 200, currency: "USD" }, cite: { proof: vn("4-16"), issued: vn("4-18"), valid: vn("4-16"), direct: vn("4-9") } },
  // the certificate on form CT-3, or the producer's or exporter's declaration up to EUR 5,000 (art. 6.15, 6.17); none
  // up to EUR 200 (6.16)
  IR: { declaration: { upToEur: 5000 }, none: { amount: 200, currency: "EUR" },
    cite: { proof: ir("6-15"), issued: ir("6-15"), declaration: ir("6-17"), valid: ir("6-15", "6-17"), direct: ir("6-9") } },
  // the paper certificate on form CT-2 (Rules, art. 10, 12), or a declaration up to EUR 5,000 (art. 13); none up to
  // EUR 200 (art. 14)
  RS: { declaration: { upToEur: 5000 }, none: { amount: 200, currency: "EUR" },
    cite: { proof: rs("A3-10", "A3-12"), issued: rs("A3-12"), declaration: rs("A3-13"), valid: rs("A3-12", "A3-13"), direct: rs("A3-9") } },
  // the paper certificate on form EAM, or the producer's or exporter's declaration up to EUR 5,000 (Rules, art. 17, 19,
  // 21); none up to EUR 200 (art. 18)
  MN: { declaration: { upToEur: 5000 }, none: { amount: 200, currency: "EUR" },
    cite: { proof: mn("17"), issued: mn("19"), declaration: mn("21"), valid: mn("19", "21"), direct: mn("15") } },
  // the certificate on form EAE, its original, a copy or an electronic one (art. 3.20, 3.22); a declaration only by an
  // approved exporter, once the parties have notified the system in place (3.24, 3.25); none up to USD 200 (3.21)
  AE: { declaration: "approved", none: { amount: 200, currency: "USD" },
    cite: { proof: ae("3-20"), issued: ae("3-22"), declaration: ae("3-24", "3-25"), valid: ae("3-22", "3-25"), direct: ae("3-17") } },
};
