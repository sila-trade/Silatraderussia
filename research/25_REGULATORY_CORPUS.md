# 25 · The regulatory corpus: the bodies, their law, and how Sila's rules rest on it

Written 12 October 2026. Decision: `docs/adr/0025-regulatory-corpus.md`. Code: `scripts/law/`, `web/public/law/`,
`web/src/lib/sila/law.ts` (registry), `requirements.ts` (requirement graph), `agency.ts`, `conformity.ts`, `engine.ts`.

## 1. What Sila holds

- **37 instruments, article by article** (about 2,300 provisions), each with its source, the date read and a fingerprint:
  the Import Law (43/1964), PAFN's law (112/2013) and its Imported Food Regulation (Ministerial Resolution 6/2023), the
  GCC Common Customs Law and the Unified Economic Agreement, the Commercial Code (68/1980) and the Maritime Commercial
  Law (Decree-Law 28/1980) as they bear on documents and bills of lading, the AML law (106/2013) and MOCI's beneficial-owner and AML resolutions, electronic
  transactions (20/2014), the GCC agricultural and veterinary quarantine and pesticide laws, the industrial regulation,
  MOH's drug resolution, CITRA's law, regulation and type-approval resolution, EPA's law (42/2014) and its 2022
  resolution, CBK's e-payment regulation, KDIPA, PAFN's list of documents to open a transaction on arrival, and PAI's
  KUCAS guidelines (sections 1 to 5, B, C, D).
- **48 instruments cited only**: GCC standards (sold by GSO), the GCC Economic Agreement 2001, the bars Kuwait sets beyond
  the tariff's marks (MOCI Resolution 59/2010 on vehicles, Customs Instruction
  12/2008 on persistent organic pollutants, the Ministry of Interior's fireworks decision, Ministry of Health Decision
  237/2026 on tobacco and nicotine), the Stockholm, Rotterdam and CITES conventions, the boycott law (21/1964), the customs tariff (the
  GCC Integrated Customs Tariff on HS 2022, applied in Kuwait by Customs Instruction 57/2024, held as data: see
  `research/15_TARIFF_CHECKS.md`) and its decrees, the WCO's HS 2022 nomenclature (held as names), Cabinet Resolution 73/2015 (the single window), KGAC's instructions, GAFTA's rules of origin, the Hague
  Rules, UNCITRAL's MLETR, DCSA's standards, the ICC's UCP 600, URC 522 and Incoterms 2020, and the agencies' pages that
  answer only from Kuwait (e.gov.kw).
- **38 bodies**: KGAC and every agency the tariff names by number (1 to 99), with their departments, plus the bodies a
  rule cites (GCC, GSO, KCCI, PAM, CAIT, KPA, the FIU, KDIPA, ICC, UNCITRAL, DCSA, WCO, UN).

## 2. How the agencies work with customs (MicroClear)

- **KGAC releases, the agencies approve.** Each line of Kuwait's tariff names the agencies whose approval it needs
  (KGAC's numbers: 2 PAFN, 5 and 51–53 PAI, 24 and 26 PAAF, 29 MOH drugs, 28 CITRA, 30–32 EPA…). The broker's
  declaration in MicroClear is routed to them through the single window (Cabinet Resolution 73/2015); customs releases
  restricted goods only on their approval (GCC Common Customs Law, Art. 24). The agencies decide in their own systems:
  PAFN's automated system for imported food (and Raqeb for product registration), PAI's Tabeq platform, CITRA's type
  approval, EPA's chemical approvals. Sila carries the documents and records each decision with the agency's reference.
- **PAFN at the border** (Resolution 6/2023, Arabic numbering, which is the authentic text):
  - the documents with the consignment (Art. 18): declaration, certificate of origin, delivery order, licence or import
    permit, health certificate (Art. 19–20), packing list with each item's batch and expiry (Art. 15), halal slaughter
    certificate for meat, poultry and birds (Art. 23–24) and halal certificate for food with animal-origin ingredients
    (Art. 26), temperature records where needed;
  - to open a transaction on arrival, PAFN's own list adds the importer's file number, the opening form with the
    undertaking and the warehouse address, the warehouse's health licence, the stamp fee, the signature authentication
    from the Public Authority for Manpower, originals attested by Kuwait's embassy for halal certificates, and for some
    goods a heat-treatment certificate (poultry from avian-influenza countries), PAAF's permit (fish and shrimp), a
    Sudan-dye certificate (ground red pepper) or the export approval for caviar;
  - the inspector checks the documents against the consignment (Art. 29), the container and the product's identity on
    every consignment (Art. 30), and inspects visually (Art. 31, with a veterinary inspection for chilled meat); sets
    the path by risk and the lists in PAFN's automated system (Art. 32); samples after the visual inspection (Art. 34)
    or keeps to the visual inspection where PAFN's risk programme provides for it (Art. 35); holds the food until the
    results (Art. 49). High-risk food (Art. 1: meat, poultry, birds, fish, dairy and their products; Art. 6: a first
    import, repeated non-compliance) has strict control and is sampled;
  - grounds to seize the consignment (Art. 54): no packing list (1), certificates that don't match the goods (2), a
    health certificate without its original or its verification (3), dated before production (4) or after shipping (5),
    no halal slaughter certificate for meat (7), slaughter or halal certificates from a body Kuwait doesn't accredit (8);
  - what the lab looks for is what Art. 2–4 make food harmful, spoiled or adulterated for, against the standards that
    set the limits (Art. 5(5): Kuwaiti, then Gulf, then international): microbiological criteria (GSO 1016:2015),
    contaminants and toxins (GSO 193:2021: heavy metals, aflatoxins, aflatoxin M1 in milk), pesticide residues
    (GSO 382:2021), veterinary drug and hormone residues (GSO 2481:2021), histamine in fish (GSO 1753, method GSO 1861),
    livestock meat (GSO 996:2021), halal slaughter (GSO 993:2015), labelling (GSO 9:2022), expiry (GSO 150-1:2013).
- **PAI** (KUCAS guidelines): regulated products conform by the exporting-country route (an approved body's technical
  inspection report on a technical evaluation valid 2 years, 3 for CB reports) or the local route at the port (§1–2);
  consignments are selected for inspection and sampling by PAI's risk assessment system, frequently for process
  products, from time to time for others (§3); the Conformity Unit's certificate of conformity or clearance approval
  comes before final customs clearance, with a temporary clearance against the importer's undertaking when testing takes
  more than 4 days (§4); tyres with a GCC conformity certificate need no technical evaluation (§D).

## 3. What changed in the product

- The PAFN plan says what the law requires and by which article, what on this file brings the rule in, the grounds to
  seize, and what PAFN does on every consignment; where the law leaves a choice, the condition and whose system decides.
- The PAI plan rests on KUCAS sections the same way.
- Each lab test cites the article that makes a failure unlawful and the standard with the limit; meat, poultry, fish
  and dairy have their own groups.
- Risk classes are Art. 1's own: dates and other fruit are medium (fruit, fresh or processed); a food Art. 1 doesn't
  name has no class, and PAFN's system sets its path (Art. 32). The 30-day shelf-life warning, which no rule sets, is
  gone; expiry before arrival still fails (Art. 17, 31).
- The duty-free origin finding is built from the rule (UEA Art. 1–3, CCL Art. 25, 85, 88): each proof shown, missing,
  open or failing, with its article, each line's duty, and that customs decides on the declaration.
- Agencies are named in full with their initials ("Public Authority for Food and Nutrition (PAFN)").
- Every citation opens the article as the corpus holds it.

## 4. The requirements registry (19 October 2026)

The requirement graph became the one place Sila's goods requirements live: `web/src/lib/sila/regulation/`. The
checklist's goods rules are built from it, every agency's certificates-and-tests view reads it, and a test checks the
whole tariff against it (`docs/build/REQUIREMENTS-TABLE.md`). The GCC Veterinary Quarantine Law as issued in Kuwait
(Law 2/2013) and its regulation (Decree 151/2015) were added from FAOLEX, and so was Ministerial Decree 26/1995 on
asbestos (its five articles and the first page of its table of codes; FAOLEX's copy lacks the page after). What changed is in
`docs/build/REGULATORY-ALIGNMENT.md`.

## 5. Gaps

What Kuwait bars or restricts, what was added on 20 October 2026 (bans by origin recorded from a body's circular, the
conventions' pesticides, asbestos and ivory articles, fireworks, vehicle age, tobacco and nicotine registration), the
corpus audit that locked the registry's connections into tests, and what isn't held yet (exports, KGAC's circulars
from outside Kuwait, WOAH's notices): `docs/build/REGULATORY-GAPS.md`.

- **Answers only from Kuwait:** e.gov.kw's agency service pages (MOH radiation and pesticides, KFF release), KGAC's
  circulars, among them Instruction 57/2024 with KGAC's own file of the 12-digit tariff (which would confirm the 20 lines
  taken from the GCC copy, `research/15_TARIFF_CHECKS.md`). Read once Sila runs in Kuwait (or through a mirror).
- **Not obtained yet:** the GCC Economic Agreement 2001's text, the boycott law
  (21/1964), the texts behind the other bars added on 20 October 2026 (the vehicle resolution, Customs Instruction 12/2008, the
  fireworks and tobacco decisions: published only in Kuwait Al-Youm and on ministry sites that answer only from Kuwait,
  and known from FAOLEX's summaries and the press), the weapons law, the new media law (102/2026), the consumer protection law, and the GCC Common Customs Law's
  Rules of Implementation as articles (held as one text).
- **Translations:** the English PAFN translation numbers articles differently from the Arabic; it isn't merged, so the
  Arabic shows. The GCC laws are held in the Secretariat's English reference text.
- **Standards:** GSO's texts are sold; Sila cites number and edition and doesn't restate limits.
