# The requirements registry

Everything Sila asks of a shipment because of its goods comes from here: the documents on the checklist, the permits
and approvals, what each agency inspects and tests, what it bars. Nothing on the goods layer is written anywhere else.

| File | Holds |
|---|---|
| `requirements.ts` | Every body's requirements, each with its trigger, what it asks, who gives it and when, what follows when it isn't met, and the articles it rests on |
| `trigger.ts` | What brings a requirement in, and the one evaluator every screen and rule uses |
| `lists.ts` | The tariff codes the triggers read, each list with the text that sets it |
| `checklist.ts` | The checklist's goods rules, built from the requirements that ask a party for a document |
| `tests.ts` | What PAFN and PAI test each kind of goods for; every other agency's tests are requirements of kind `sampling` |
| `words.ts` | A trigger in words, for the law page and the admin's rules page |
| `index.ts` | The questions the screens ask: what a file's goods bring in at an agency, which documents an agency reads |
| `impact.ts` | What a government text touches, by fixed rules: the codes, goods and countries it names, and the requirements and open files under them |

## How a requirement fires

Kuwait's tariff names, on every 12-digit line, the agencies whose approval the line needs. Each agency's own law says
what it asks and of which goods. A requirement fires on the lines the tariff names its body on, within the goods its
law covers, and on what the file says of the goods' origin and the mode. Conditions joined by `all` hold on the same
line. Until the codes are known, the type of goods the importer chose stands in.

Besides the tariff's marks and codes (`kgac`, `hs`, `prohibited`, `decree`), a trigger reads the origin group (`origin`:
GCC, Arab, other), the country of origin (`country`, ISO codes), the mode, a first import, and the Kuwait day the goods
arrive (`from`: an instrument in force from that day). A prohibition with `maxAge` (MOCI Resolution 59/2010 on
vehicles) is decided on the invoice's year of manufacture for each line; any other prohibition that reads the goods
stands on the file as a condition with its instrument, since it turns on what the file can't show (the species, the
treatment, who imports). A prohibition on a country (the boycott law) fails the origin check.

A ban a body puts in a circular (poultry from a country with avian influenza) is not a requirement: Sila's reviewer
records it with the body's reference (`publishBan`), it shows on every open file with those goods from there, and goes
when the body lifts it (`liftBan`).

The shipment's other choices (mode, origin, Incoterm, payment) bring in the rest of the checklist from
`catalog.ts` RULES: the transport documents, the certificates of origin, the freight invoice and insurance certificate
the terms call for, the credit's and the collection's documents.

## Adding or changing a requirement

1. The text is in the corpus (`web/public/law`, built by `scripts/law/build.py`), or the requirement says why not
   (`basis`).
2. Its trigger reads the tariff's agency marks and codes as the law's own scope words them. A code list goes in
   `lists.ts` with the text that sets it.
3. A document a party sends gets `ask` with a stable rule id; several requirements answered by one document share it.
   A condition Sila can't decide from the file (the countries affected by a disease, the species CITES lists) goes in
   `onList`, and is shown, not asked.
4. Run the registry test (`server/test/regulation.test.ts`); it rebuilds `docs/build/REQUIREMENTS-TABLE.md`, the
   document each rule asks across the whole tariff, with `-u`. Review the table's diff before committing.
5. The corpus test (`server/test/law-corpus.test.ts`) checks the connections: every code under a tariff line, every
   requirement firing on some line, agencies within the body's authority, the test groups reaching their agency's
   lines, the watcher's rules existing, and every citation the guide and the checklist print naming an article the
   corpus holds. A document explainer for one requirement (`guide.ts`) takes its citation from the requirement.
