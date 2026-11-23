// The select sheets of sharhan-1-3.cjs: his steps in order, first, then the four sections every pack has.
module.exports = ({ SITE, SIGN_IN, SUPPLIER, IMPORTER, BROKER, LINE, AGENT, MAIL, S1, S2, S3, num }) => {
  const IMP = `${IMPORTER.name} (Importer)`, SUP = `${SUPPLIER.name} (Supplier)`, BRK = `${BROKER} (Customs brokerage)`, AGT = `${AGENT.name} (Shipping agent)`, BNK = "Sila Test Bank (Bank)";
  const go = (who) => `Press "← Choose company" (top left), then Open beside ${who}.`;
  const tip = "Lost? On every page the box at the top says what to do next. Press the button in that box. If the importer's file ever says \"Send … documents to the parties that use them\", press Send there.";
  const start = [
    ["1", "Sign in", `Go to ${SITE}. Sign in: username ${SIGN_IN.user}, password ${SIGN_IN.password}. You see "Choose where to work".`],
    ["2", "Importer", `Press Open beside ${IMP}.`],
  ];
  const wizard = (f, { pay, doc, firstTime }) => [
    ["3", "Importer", 'Press "New shipment".'],
    ["4", "Importer", firstTime
      ? `Who is your supplier? Press "A new supplier". Name: ${SUPPLIER.name}. E-mail: ${MAIL("supplier")}. Country: China. Goods made in: China. Press Continue.`
      : `Who is your supplier? Press ${SUPPLIER.name} in the list. Press Continue.`],
    ["5", "Importer", `What are you importing? Type "${f.search}" in the search box and pick ${f.code}. Approximate value: ${num(f.total, 0)}, currency USD. Press Continue.`],
    ["6", "Importer", `How do the goods travel? Sea. Delivery terms: CFR. How do you pay? ${pay}. Which transport document? ${doc}. Press Continue.`],
    ["7", "Importer", "Arriving at: Saint Petersburg. Press Continue."],
    ["8", "Importer", firstTime
      ? `Who arranges the customs clearance? Press "Add my broker" and type its e-mail: ${MAIL("broker").replace(/\+broker@/, "@")}. Sila finds ${BROKER}.`
      : `Who arranges the customs clearance? Press ${BROKER} ("Your broker").`],
    ["9", "Importer", `When documents come in: tick "Send them on automatically". Press "Open the file and ask your supplier".${firstTime ? ` Sign the broker's appointment: tick the box, press "Sign appointment" (password ${SIGN_IN.password} if asked).` : ""}`],
  ];
  const brokerAccepts = (n) => [[n, "Broker", `${go(BRK)} Under "Needs you" press Answer, then Accept (sign if asked).`]];
  const supplierStarts = (n) => [
    [n, "Supplier", `${go(SUP)} Under "Needs you" press "Read the order", then "Accept the order".`],
    [`${+n + 1}`, "Supplier", `Press "Upload the proforma invoice", choose 01 Proforma invoice.pdf. Sila reads it and fills the form: check the numbers against the PDF. Press "Sign and send into the file", tick the box, sign (password ${SIGN_IN.password} if asked).`],
  ];
  const upload = (n, who, file, extra = "") => [n, who, `On the file, press Upload beside ${file.replace(/\.pdf$/, "").replace(/^\d\d /, "").replace(/ \(.*\)$/, "")}, choose "${file}". Check what Sila read against the PDF.${extra} Press "Sign and send into the file", tick the box, sign.`];
  // the waybill or bill: its form ends with the arrival date and the agent who gives the delivery order (run K)
  const bill = (n, f, file) => upload(n, "Supplier", file, ` At the bottom of the form: "Expected to arrive" ${f.dates.eta}; "The shipping agent at the arrival port" ${AGENT.name}.`);
  const delivery = (n, f, doNo) => [
    [n, "Shipping agent", `${go(AGT)} Open the shipment under "Your files". The ship arrives: under "The arrival date changed?" put today's date and press Update.`],
    [`${+n + 1}`, "Shipping agent", `In the top box press Submit (or Upload beside Delivery order), choose "${doNo} Delivery order.pdf". Number ${f.doNo}; date: today. Press "Sign and send into the file", tick the box, sign.`],
  ];
  const declare = (n) => [
    [n, "Broker", `${go(BRK)} Open the shipment. In the top box press "Approve and sign the declaration". On the declaration sheet press "Approve and sign", tick the box, press "Approve declaration" (password ${SIGN_IN.password} if asked).`],
    [`${+n + 1}`, "Broker", 'Under "Temporary declaration number in the customs system" type any number, for example 2026/SHW/000123, and press "Record as filed".'],
    [`${+n + 2}`, "Importer", `${go(IMP)} Open the shipment. Press "Mark as released", keep today's date, press "Mark as released" (sign if asked). Done.`],
  ];

  const s1 = {
    title: S1.title,
    sub: `Start here. You play every company yourself from one sign-in (${SIGN_IN.user} / ${SIGN_IN.password}). ${SUPPLIER.name} sells you ${S1.goods.toLowerCase()} from Ningbo, ${num(S1.total)} USD, CFR Saint Petersburg. You pay later. Nothing is wrong in this shipment: it shows the whole road once. ${tip}`,
    sections: [
      { heading: "Step by step", rows: [
        ...start, ...wizard({ ...S1, search: "food containers", code: "3924 10 000 0 Containers for keeping food" }, { pay: "Open account", doc: "Sea waybill", firstTime: true }),
        ...brokerAccepts("10"), ...supplierStarts("11"),
        upload("13", "Supplier", "02 Commercial invoice.pdf"),
        bill("14", S1, "03 Sea waybill.pdf"),
        ...delivery("15", S1, "04"),
        ...declare("17"),
      ] },
      { heading: `New shipment, as ${IMPORTER.name}`, rows: [
        ["Supplier", "Who is your supplier?", `A new supplier: ${SUPPLIER.name}, ${MAIL("supplier")}, China, made in China`],
        ["Goods", "Find the goods", "3924 10 000 0 Containers for keeping food"],
        ["Goods", "Approximate value", `${num(S1.total, 0)} USD`],
        ["Deal", "How do the goods travel? / Delivery terms", "Sea / CFR"],
        ["Deal", "How do you pay?", "Open account"],
        ["Deal", "Which transport document?", "Sea waybill"],
        ["Transport", "Arriving at", "Saint Petersburg"],
        ["Broker", "Who arranges the customs clearance?", `Add my broker: ${BROKER}, by its e-mail (first shipment only)`],
        ["Broker", "When documents come in", "Send them on automatically"],
      ] },
      { heading: "When Sila asks later", rows: [
        ["Proforma invoice", `${S1.proformaNo}, ${S1.dates.pi}, USD ${num(S1.total)}`],
        ["Commercial invoice", `${S1.invoiceNo}, ${S1.dates.inv}, 4,000 sets × 3.20 = 12,800; 400 cartons, 3,200 kg net, 3,600 kg gross; marks ${S1.marks}`],
        ["Sea waybill", `${S1.bl}; ${S1.vessel} ${S1.voyage}; container ${S1.container}; shipped ${S1.dates.bl}; arrives ${S1.dates.eta}`],
        ["Delivery order", `${S1.doNo} (date: today)`],
      ] },
      { heading: "Who uploads which file", rows: [
        [SUPPLIER.name, "01 Proforma invoice, 02 Commercial invoice, 03 Sea waybill"],
        [AGENT.name, "04 Delivery order"],
        [BROKER, "Accepts, approves and signs the declaration, records it filed"],
        [IMPORTER.name, "Marks the goods released"],
      ] },
      { heading: "What Sila should catch", rows: [["Nothing", "Every check passes: this one shows the normal road."]] },
    ],
  };

  const s2 = {
    title: S2.title,
    sub: `${SUPPLIER.name} sells you ${S2.goods.toLowerCase()}, ${num(S2.total)} USD, CFR Saint Petersburg. You pay before it ships. The first invoice has a mistake on purpose: line 2 says ${num(S2.badAmount)} where 2,000 × 6.80 is 13,600. Watch Sila catch it. ${tip}`,
    sections: [
      { heading: "Step by step", rows: [
        ...start, ...wizard({ ...S2, search: "stainless steel", code: "7323.93 (household articles of stainless steel)" }, { pay: "Advance payment", doc: "Sea waybill" }),
        ...brokerAccepts("10"), ...supplierStarts("11"),
        ["13", "Importer", `${go(IMP)} Open the shipment. In the top box press "Upload the transfer confirmation", choose "02 Bank transfer copy.pdf", check it, press "Sign and send into the file", tick the box, sign.`],
        ["14", "Supplier", `${go(SUP)} Open the shipment. In the top box press "Confirm the payment arrived", then Confirm.`],
        upload("15", "Supplier", "03 Commercial invoice (DEFECT - line 2 amount).pdf", " After you sign, Sila shows: line 2 is 2,000 × 6.8 = 13,600, the invoice says 16,300."),
        ["16", "Supplier", 'Press "Send a correction", choose "03 Commercial invoice (corrected).pdf", press "Sign and send into the file", tick the box, sign. The warning goes.'],
        bill("17", S2, "04 Sea waybill.pdf"),
        ...delivery("18", S2, "05"),
        ...declare("20"),
      ] },
      { heading: `New shipment, as ${IMPORTER.name}`, rows: [
        ["Supplier", "Who is your supplier?", `${SUPPLIER.name}, from the list`],
        ["Goods", "Find the goods", "7323.93, household articles of stainless steel"],
        ["Goods", "Approximate value", `${num(S2.total, 0)} USD`],
        ["Deal", "Sea / Delivery terms / How do you pay? / Transport document", "Sea / CFR / Advance payment / Sea waybill"],
        ["Transport", "Arriving at", "Saint Petersburg"],
        ["Broker", "Who arranges the customs clearance?", BROKER],
        ["Broker", "When documents come in", "Send them on automatically"],
      ] },
      { heading: "When Sila asks later", rows: [
        ["Proforma invoice", `${S2.proformaNo}, ${S2.dates.pi}, USD ${num(S2.total)}`],
        ["Bank transfer", `${S2.transfer.ref}, ${S2.transfer.date}, USD ${num(S2.total)} to ${SUPPLIER.bank.name}`],
        ["Commercial invoice", `${S2.invoiceNo}; line 1: 1,200 sets × 14.50 = 17,400; line 2: 2,000 pcs × 6.80 = 13,600 (the first copy says ${num(S2.badAmount)}); total 31,000`],
        ["Sea waybill", `${S2.bl}; container ${S2.container}; shipped ${S2.dates.bl}; arrives ${S2.dates.eta}`],
        ["Delivery order", `${S2.doNo} (date: today)`],
      ] },
      { heading: "Who uploads which file", rows: [
        [IMPORTER.name, "02 Bank transfer copy"],
        [SUPPLIER.name, "01 Proforma invoice, 03 Commercial invoice (first the DEFECT copy, then the corrected one), 04 Sea waybill"],
        [AGENT.name, "05 Delivery order"],
        [BROKER, "Accepts, approves and signs the declaration, records it filed"],
        [IMPORTER.name, "Marks the goods released"],
      ] },
      { heading: "What Sila should catch", rows: [
        ["03 invoice (DEFECT)", `The invoice's arithmetic check fails: line 2 is 2,000 × 6.80 = 13,600, the invoice says ${num(S2.badAmount)}`],
        ["03 invoice (corrected)", "The check passes"],
      ] },
    ],
  };

  const s3 = {
    title: S3.title,
    sub: `${SUPPLIER.name} sells you ${S3.goods.toLowerCase()}, ${num(S3.total)} USD, CFR Saint Petersburg. Your bank (Sila Test Bank, also on your sign-in) holds the supplier's documents until you pay, then gives them to you. ${tip}`,
    sections: [
      { heading: "Step by step", rows: [
        ...start, ...wizard({ ...S3, search: "towels", code: "6302.60 (toilet linen of terry towelling, of cotton)" }, { pay: "Documentary collection, against payment (D/P)", doc: "Paper bill of lading" }),
        ...brokerAccepts("10"),
        ["11", "Importer", `${go(IMP)} Open the shipment. In the top box press "Name your bank": Bank, pick Sila Test Bank; "Your contact's e-mail there": ${MAIL("bank")}. Press "Name the bank".`],
        ["12", "Bank", `${go(BNK)} Press Open beside the shipment. Under "Your reference for the collection" type ${S3.collection.ref}, press "Handle the collection".`],
        ...supplierStarts("13"),
        upload("15", "Supplier", "02 Commercial invoice.pdf"),
        bill("16", S3, "03 Bill of lading.pdf"),
        ["17", "Supplier", `Give the collection instruction to Sila Test Bank: the button in the top box, then sign. It sends your documents to the bank. Then the top box asks you to send the originals: record them sent by courier (any courier and tracking number).`],
        ["18", "Bank", `${go(BNK)} Open the shipment. The top box says "Record the originals received": open the documents, press "Record them received".`],
        ["19", "Bank", `Present the documents to the importer: in the top box press "Send the request for payment", upload "04 Bank's request for payment.pdf", sign.`],
        ["20", "Importer", `${go(IMP)} Open the shipment. The bank asks you to pay: open the request in the top box and mark it paid (sign if asked).`],
        ["21", "Bank", `${go(BNK)} Open the shipment. Confirm the importer's payment and release the documents: open the documents from the top box, record it under your reference, sign.`],
        ["22", "Bank", `Remit the proceeds to the supplier: the top box asks it next. Record it under your reference, sign.`],
        ...delivery("23", S3, "05"),
        ...declare("25"),
      ] },
      { heading: `New shipment, as ${IMPORTER.name}`, rows: [
        ["Supplier", "Who is your supplier?", `${SUPPLIER.name}, from the list`],
        ["Goods", "Find the goods", "6302.60, towels of cotton terry"],
        ["Goods", "Approximate value", `${num(S3.total, 0)} USD`],
        ["Deal", "Sea / Delivery terms / How do you pay? / Transport document", "Sea / CFR / Documentary collection, against payment (D/P) / Paper bill of lading"],
        ["Transport", "Arriving at", "Saint Petersburg"],
        ["Broker", "Who arranges the customs clearance?", BROKER],
        ["Broker", "When documents come in", "Send them on automatically"],
      ] },
      { heading: "When Sila asks later", rows: [
        ["Your bank", `Sila Test Bank, ${MAIL("bank")}`],
        ["Proforma invoice", `${S3.proformaNo}, ${S3.dates.pi}, USD ${num(S3.total)}`],
        ["Commercial invoice", `${S3.invoiceNo}; 6,000 × 3.90 = 23,400; 8,000 × 1.45 = 11,600; total 35,000; 500 cartons`],
        ["Bill of lading", `${S3.bl}; to the order of the shipper; container ${S3.container}; shipped ${S3.dates.bl}; 3 originals`],
        ["Bank's references", `Any, for example ${S3.collection.ref}`],
        ["Bank's request for payment", `${S3.collection.ref}, USD ${num(S3.total)}`],
        ["Delivery order", `${S3.doNo} (date: today)`],
      ] },
      { heading: "Who uploads which file", rows: [
        [SUPPLIER.name, "01 Proforma invoice, 02 Commercial invoice, 03 Bill of lading; sends them to the bank"],
        ["Sila Test Bank", "04 Bank's request for payment; records the payment and releases the documents to you"],
        [AGENT.name, "05 Delivery order"],
        [BROKER, "Accepts, approves and signs the declaration, records it filed"],
        [IMPORTER.name, "Names the bank, pays it, marks the goods released"],
      ] },
      { heading: "What Sila should catch", rows: [["Nothing", "Every check passes: this one shows the bank's part."]] },
    ],
  };
  // a name that ends in a full stop ("Co., Ltd.") ends its sentence too: never two
  const tidy = (x) => (typeof x === "string" ? x.replace(/\.\./g, ".") : Array.isArray(x) ? x.map(tidy) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tidy(v)])) : x);
  return tidy({ s1, s2, s3 });
};
