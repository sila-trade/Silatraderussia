import { docOn, originGroup, POSTS, TRANSPORT_ITEMS } from "./catalog";
import { HOME } from "./home";
import { ruOf } from "../i18n";
import { nowIso } from "./env";
import { docOf, exportDeclOf, leavesFrom, linesOf, shippedInvoice, withOrigin } from "./engine";
import { box31, marksDoc, packedLines, tariffQty } from "./filing";
import type { Doc, DocType, Shipment, State } from "./types";
import { replacedIn, rowDocId } from "./rows";
import { REC20 } from "./units";

/**
 * A file as a goods declaration for import, laid out on the WCO Data Model (the classes customs systems built on it
 * share: Declaration, GoodsShipment, Consignment, GovernmentAgencyGoodsItem, Commodity, Origin, AdditionalDocument).
 * It is what a customs system would take in instead of the broker retyping the file; Sila's own evidence (each
 * document's fingerprint and the checks) travels alongside. Nothing in it is filed: the broker still files in the customs system.
 */

/** UN/EDIFACT document name codes (1001) for the documents a declaration cites. */
const DOC_CODE: Partial<Record<DocType, string>> = {
  INV: "380", PL: "271", COO: "861", BL: "705", EBL: "705", SWB: "710", AWB: "740", CMR: "730", EXPORTDECL: "830", PHYTO: "851",
};
/** UN/ECE Recommendation 19 transport mode codes. */
const MODE: Record<Shipment["mode"], string> = { sea: "1", rail: "2", land: "3", air: "4" };

export function wcoDataset(st: State, s: Shipment) {
  // (of an invoice shipped in partial shipments, the part this file carries)
  const inv = shippedInvoice(st, s), pl = docOf(st, s, "PL"), coo = docOf(st, s, "COO");
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  const lines = inv?.lines ? withOrigin(st, s, inv.lines) : linesOf(s);
  const packed = packedLines(st, s, lines);
  const party = (id?: string) => {
    const o = id ? st.orgs[id] : undefined;
    return o ? { Name: o.name.en, ID: o.ids.cr ?? o.ids.brokerLicence ?? o.kyb?.checks.registry.ref ?? o.id, Address: { Line: o.city.en, CountryCode: o.country } } : undefined;
  };
  const docs = [...new Set([...s.checklist.map((i) => rowDocId(i)), ...s.docs])].filter(Boolean).map((id) => st.docs[id!]).filter((d): d is Doc => !!d)
    .filter((d) => !replacedIn(Object.values(st.docs), d.id));
  const exported = exportDeclOf(st, s);
  return {
    dataModel: "WCO Data Model, goods declaration for import",
    source: { system: "Sila", file: s.id, generatedAt: nowIso() },
    Declaration: {
      FunctionCode: "9",
      FunctionalReferenceID: s.id,
      IssueDateTime: nowIso(),
      GoodsItemQuantity: lines.length,
      TotalPackageQuantity: pl?.packages ?? inv?.packages ?? lines.reduce((a, l) => a + l.packages, 0),
      InvoiceAmount: { value: inv?.total ?? lines.reduce((a, l) => a + l.value, 0), currencyID: inv?.currency ?? s.currency },
      // each post by its UN/LOCODE (catalog.ts POSTS); the land posts have none, and are named until the FCS' own
      // office codes replace these
      // (the customs body by its code in the classifier of customs bodies, eight digits, as graph 29 of the ДТ names it)
      DeclarationOffice: { ID: POSTS[s.post]?.code, Name: POSTS[s.post] ? ruOf(POSTS[s.post].customs) : undefined },
      Declarant: party(s.broker),
      Agent: s.broker ? { ...party(s.broker), FunctionCode: "2" } : undefined,
      Exporter: party(s.exporter),
      // (the importer by its taxpayer number and its state registration number, as graph 8 of the ДТ gives them)
      Importer: { ...party(s.importer), ID: st.orgs[s.importer]?.ids.customsCode, RegistrationID: st.orgs[s.importer]?.ids.cr },
      BorderTransportMeans: { ModeCode: MODE[s.mode], ID: s.refs.vessel ?? s.refs.flight ?? s.refs.plate, JourneyID: s.refs.voyage },
      GoodsShipment: {
        ExportCountry: { ID: s.origin.from ?? s.origin.country },
        Destination: { CountryCode: HOME.country },
        TradeTerms: { ConditionCode: s.incoterm.split(" ")[0], LocationName: s.incoterm.split(" ").slice(1).join(" ") },
        Invoice: inv ? { ID: inv.number, IssueDateTime: inv.date } : undefined,
        Consignment: {
          ArrivalTransportMeans: { ModeCode: MODE[s.mode] },
          LoadingLocation: { Name: leavesFrom(s).en },
          TransportContractDocument: tr ? { ID: tr.number, TypeCode: DOC_CODE[tr.type] } : undefined,
          TransportEquipment: (s.refs.container ?? "").split(/,\s*/).filter(Boolean).map((id, i) => ({ SequenceNumeric: i + 1, ID: id.replace(/\s/g, "") })),
          GrossMassMeasure: { value: tr?.grossKg ?? pl?.grossKg ?? docOf(st, s, "WEIGHT")?.grossKg, unitCode: "KGM" },
        },
        PreviousDocument: exported ? [{ ID: exported.number, TypeCode: DOC_CODE.EXPORTDECL, IssuingCountryCode: s.origin.from ?? s.origin.country }] : [],
        GovernmentAgencyGoodsItem: lines.map((l, i) => ({
          SequenceNumeric: i + 1,
          StatisticalValueAmount: { value: l.value, currencyID: inv?.currency ?? s.currency },
          Commodity: {
            Description: ruOf(box31(l) ?? l.desc),
            Classification: [{ ID: l.hs, IdentificationTypeCode: "TSP" }],
            GoodsMeasure: { GrossMassMeasure: { value: packed.lines[i].grossKg, unitCode: "KGM" }, NetNetWeightMeasure: { value: packed.lines[i].netKg, unitCode: "KGM" }, TariffQuantity: ((q) => (q && REC20[ruOf(q.unit)] ? { value: q.qty, unitCode: REC20[ruOf(q.unit)] } : undefined))(tariffQty(l, packed.lines[i])) },
            InvoiceLine: { ItemChargeAmount: { value: l.value, currencyID: inv?.currency ?? s.currency } },
          },
          Origin: { CountryCode: l.origin, TypeCode: originGroup(l.origin) === "other" ? "1" : "2" },
          Packaging: [{ SequenceNumeric: 1, QuantityQuantity: packed.lines[i].packages, TypeCode: packed.lines[i].kind, MarksNumbersID: marksDoc(st, s)?.marks }],
          AdditionalDocument: coo ? [{ ID: coo.number, TypeCode: DOC_CODE.COO, CategoryCode: coo.form === "general" ? "N" : "P" }] : [],
        })),
      },
      AdditionalDocument: docs.filter((d) => DOC_CODE[d.type] && d.type !== "COO").map((d) => ({ ID: d.number, TypeCode: DOC_CODE[d.type], Name: docOn(s, d.type).en, EffectiveDateTime: d.date })),
    },
    sila: {
      documents: docs.map((d) => ({ type: d.type, name: docOn(s, d.type).en, number: d.number, version: d.version, signedBy: st.orgs[d.submittedBy]?.name.en, signedAt: d.at, fingerprint: d.fingerprint })),
      checks: s.checks.map((c) => ({ check: c.label.en, result: c.state, detail: c.detail.en })),
    },
  };
}

/** The dataset as a JSON file to download. */
export const wcoFile = (st: State, s: Shipment) => ({ name: `${s.id}-wco.json`, body: JSON.stringify(wcoDataset(st, s), null, 2) });
