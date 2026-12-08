// The import declaration the broker keys into the customs system, as the EAEU unified declaration lays it out
// (research/24 §3: the FCS's own workflow, the EAEU unified guide, a EAEU declaration as filled in on the SAD layout). FCS
// publishes no field list: its own order is confirmed against a real declaration in the customs system (a broker's
// screen or printout) before the sheet claims it. The sheet Sila gives the broker must carry each field.

/** The declaration's fields, by part, each as the sheet names it (a pattern on its English label). */
export const DECLARATION: { part: string; field: string; label: RegExp; modes?: string[] }[] = [
  { part: "header", field: "procedure", label: /^Declaration type$/ },
  { part: "header", field: "customs office of registration (the post the declaration number begins with)", label: /^Customs office of registration$/ },
  { part: "header", field: "consignee, by its taxpayer number (graph 8)", label: /^Taxpayer number \(INN\)$/ },
  { part: "header", field: "consignor / exporter", label: /^Exporter$/ },
  { part: "header", field: "declarant (the customs representative and its register entry, graph 14)", label: /^Customs representative register no\.$/ },
  { part: "header", field: "country of export (last dispatch)", label: /^Country of export$/ },
  { part: "header", field: "country of destination (graph 17)", label: /^Country of destination$/ },
  { part: "header", field: "container indicator (graph 19)", label: /^Container$/ },
  { part: "header", field: "country of origin", label: /^Country of origin$/ },
  { part: "header", field: "means of transport (identity)", label: /^(Vessel · voyage|Flight|Truck plate|Wagons|Containers)$/ },
  { part: "header", field: "mode of transport at the border", label: /^Mode of transport$/ },
  { part: "header", field: "previous document (the transport document)", label: /^Transport document/ },
  // (by air and rail neither: the terminal and the station hand the goods out on customs' release)
  { part: "header", field: "delivery order (sea) or the preliminary information (road)", label: /^(Delivery order|Pre-clearance reference)$/, modes: ["sea", "land"] },
  { part: "header", field: "delivery terms and named place", label: /^Terms of delivery$/ },
  { part: "header", field: "bank and payment terms", label: /^Terms of payment$/ },
  { part: "header", field: "invoice currency (and the exchange rate)", label: /^Currency$/ },
  { part: "goods", field: "number and kind of packages, gross and net weight", label: /^Packages · gross · net$/ },
  { part: "goods", field: "marks and numbers", label: /^Marks and numbers$/ },
  { part: "goods", field: "number of items", label: /^Items$/ },
  { part: "value", field: "invoice value", label: /^Invoice value$/ },
  { part: "value", field: "freight to the border", label: /^Freight$/ },
  { part: "value", field: "insurance to the border", label: /^Insurance$/ },
  { part: "value", field: "customs value", label: /^Customs value \(box 45\)/ },
  { part: "value", field: "duties calculated", label: /^Duty/ },
];
