import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// The screens the owner settled (docs/build/SCREENS-LOCK.md; the owner, 24 December 2026: «чтобы эта сука больше никогда
// не возвращалась»): what was taken out of the product stays out. Each entry below is one removal, with the owner's
// decision it carries out: a source, a screen's route, a sentence or a field. A line of the product (code, tests,
// deployment settings, CI) that brings one back fails the commit. History stays where it is: the docs, the research,
// the migrations already applied.
//   node server/scripts/check-screens.mjs        fail on any, by file and line
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PRODUCT = /^(web\/src\/|web\/tests\/|server\/src\/|server\/test\/|server\/scripts\/|infra\/|\.github\/|render\.yaml$|Dockerfile$|server\/\.env\.example$)/;
const EXT = /\.(ts|tsx|js|mjs|cjs|json|ya?ml|sh|example|sql)$|(^|\/)Dockerfile$/;
// (this guard names what it forbids)
const SELF = "server/scripts/check-screens.mjs";
/** [what, the owner's decision, the pattern a product line may not hold] */
export const LOCKED = [
  ["UN Comtrade prices beside a declared value", "c5, 24 Dec: «к рф базе данных должна быть привязка»; first option: removed, nothing in its place",
    /comtrade|\bbenchmarks?\b|\bvaluationOf\b|\bpriceStand\b|\bLOOK_CLOSELY\b|\bFAR_ABOVE\b|ref_benchmarks|refBenchmarks|ops\.bench\.|"overvalue-|`overvalue-|"valuation-|`valuation-/i],
  ["The export declaration's card and line on customs' goods tab", "c26: «экспортная декларация какое отношение имеет к нам?»; removed from «Товары и стоимость»",
    /\bexportCard\b|\bExportCard\b|customs\.exportCard\.|"the export"|exportDeclWords|exportAskWords/],
  ["A number asked when the goods are marked released", "c57: «зачем запрашивать номер декларации при фиксации выпуска», «если он необязательный нахуй его ставить»; the day only",
    /customsReferenceOptional|declarationNumberForm|RELEASED_MARK_UI\.declarationNumber\b|"release\.declarationNumber"|"act\.recordRelease\.1"|rel-no\b|recordRelease\([^)]*\b(?:no|ref):/],
  ["A second invoice of the same supplier («Добавить инвойс»)", "c64: one invoice per supplier; another supplier's invoice stays a step of its own (addInvoice takes the supplier)",
    /addAnInvoice|"two-invoices"|"act\.addInvoice\.[35]"|"notice\.addInvoice\.|addInvoice\((?:me\.actor|st, \w+), [^,()]+\)/],
  ["«Настройки поста»: a post's notice before arrival, its signal and the morning count of arrivals", "m-c-post, c4: no law sets the notice; the rules stay in the library, one for every post",
    /customs\/post\b|setPostConfig|postNotice|POST_UI|PostConfig|headsPost|noticeAskedWords|postSettings|morningMailWords|eMailMeEachMorning|"signals\.signalsOf\.(?:9|10)"|"file\.customsSeesBefore"|State\["posts"\]|posts\?\.\[/],
  ["«Поиск и проверка» at customs: the look-up page and the number box on the customs desk", "c109: customs works with the files and documents it has",
    /customs\/lookup|CUSTOMS_DESK_UI\.(?:lookUp|lookUpANumber|lookUpAFileContainer|fileContainerOrBillNumber)\b/],
  ["«Пакет для подачи»: the package screen, its PDF and its check report on the declaration sheet", "m-package, c0, c97, c65: the broker attaches each document as the file it came in; the checks stay in the file's history",
    /broker\/package|\/api\/files\/[^/"`]+\/package|recordPackagePdf|filingPdf|packagePage|BROKER_PACKAGE_UI|filingPackageWords|filingLeftOut|"filingPackage"|openTheFilingPackage|reviewTheFilingPackage|by: "package"|kind: "filing"/],
  ["«Договор таможенного представителя: Не указан» in the client's card", "c37: the row shows only once the broker recorded the contract; whether the declaration names it is the broker's call",
    /BROKER_CLIENTS_UI\.notRecorded|Не указан: его номер и дату называет графа 54/],
  ["The broker's «Внести клиента» form asking the client's ИНН, КПП, ОГРН, address and contract, beside a separate «Пригласить клиента»", "c30: one «Добавить клиента», its name and e-mail and «Пригласить в Sila»; the ИНН is never asked or fetched there",
    /id="rec-(?:inn|kpp|ogrn|address|no|on)"|recordAClientHint|BROKER_DESK_UI\.(?:inn|kpp|ogrn|registeredAddress|recordAClient|inviteAClient)\b/],
  ["The issuing bank's waiting lead retelling the presentation, and its «Товары, отгруженные на ваше имя» note on endorsing and the guarantee", "c55: two lines, the originals awaited and its five banking days; the endorsement and the guarantee are the importer's to read",
    /их сканы уже здесь\. Отметьте получение оригиналов|Оригиналов коносаментов у вас пока нет: когда вы отметите/],
  ["The collection instruction filled in Sila: the proceeds' account, the seller's bank and other instructions typed into a form", "c61, c78: the seller gives its bank the instruction on the bank's form and uploads a copy; Sila fills none of it",
    /id="ct-(?:account|bank|other)"|accountForTheProceeds|yourBankOptional|otherInstructionsToTheBank|silaHasnTVerifiedAn|PDF_UI\.proceedsTo|"pdf\.bankAccount"/],
  ["«Загрузить как полученный вне Sila» on another party's document", "c59: one plain «Загрузить» on each document of another party, for the importer and the broker",
    /uploadAsReceivedOutsideSila|Загрузить как полученный вне Sila/],
  ["The yellow paragraphs under the signing step (box 31 without Russian words, the DO-1 report)", "c56: one list «Что исправить», a field per row, why under its «?»",
    /sign\??\.flagged\.map\(\(x, i\) => <p/],
  ["Five lists of the same files («Все поставки», «Все досье», «Рабочее место», «До прибытия», «Ваши поставки»)", "m-files: one «Поставки» for every party, each its own files; one shipment is its «Досье»",
    /T_SHIPMENTS_UI|BROKER_FILES_UI|yourShipmentsToRussia|b\("Your shipments", |b\("Your files", |b\("All shipments", |b\("Pre-arrival", "До прибытия"\)|b\("Desk", "Рабочее место"\)|label: SHELL_NAV_UI\.(?:home|allFiles|preArrival|files|desk)\b|<Arriving\b/],
  ["The link page titled «Документы для компании …» above a card of its own", "m-file, m-link: one «Досье» for every party, its head the same; only what it shows is the party's",
    /title text-\[24px\] text-fg sm:text-\[28px\]">\{say\(head\.title\)\}/],
  ["Sila's team adding a shipping line or agent by hand", "c16: «Да»: a line or an agent comes in by the link of the file that names it, never added at /admin",
    /addACarrierOrAgent|Добавить перевозчика или агента|kind: z\.literal\("carrier"\)/],
  ["Sila's team opening a customs or agency desk as one of its officers", "c22: «ты не таможня, ты администратор… просто добавить сотрудника таможни»; the officers' list and «Добавить сотрудника таможни» only",
    /x-sila-preview|startPreview|previewOf\(|openAsThem|Открыть от имени должностного лица|shell\.viewingAs/],
  ["The broker's «Записать» for the contract on the client's card", "c38: the contract goes in on the declaration sheet; the card shows it once recorded",
    /canRecordBrokerContract\(m, me\.actor\)/],
  ["«Клиент согласен направлять свои досье в таможню до прибытия» in the broker's request", "c82: the consent is the importer's, in its appointment",
    /Клиент согласен направлять свои досье/],
  ["«пишет вам по всем компаниям» and «Входите и подписывайте» on the account page", "c94, c93: «Почта для входа и писем Sila»; «Вход по отпечатку или лицу»",
    /по всем компаниям, в которых вы работаете|Входите и подписывайте/],
  ["The public look-up page («Проверить документ», /verify) and every line that sends a reader to it", "c88: «все кому нужно проверять будут уже на платформе»; audit 3, BC-06",
    /["'`]\/verify(?:\/|["'`?])|\.\.\/verify\/|verifyHost|verify-words|verifyAtWords|verifyPublicly|L_VERIFY_BOX_UI/],
  ["Country risk by FATF's lists and the list watch behind it", "c9: «Да»; only the embargoes Russia is bound by stay",
    /\bfatfLists\b|\bFatfLists\b|COUNTRY_RISK_URL|installCountryRisk|setCountryRisk|countryRiskCheck|reference\/country-risk/],
  ["The WCO data-model export of the declaration", "c25, audit 3 US-10: the broker files from its own program; the sheet prints to PDF",
    /wcoDataset|WcoDownload|L_WCO_UI|@core\/wco|sila\/wco["']/],
  ["«К сведению»: checks that note something no law requires", "c6: what the law requires is a check that holds the file; what it doesn't isn't shown",
    /"customs\.checksNote"|К сведению: \{warns\}|Замечани[ея] по (?:одной )?проверк/],
  ["«Проверить письмо»: a circular checked and turned into a measure by hand at Sila", "c20: the law watch reads the sources; nothing is typed in from a letter",
    /checkACircular|theCircularSText|Проверить письмо/],
  ["«Утверждена при незакрытых пунктах» on the declaration", "c25: a declaration is approved once nothing on it is open",
    /approvedWithTheseStillOpen|Утверждена при незакрытых пунктах/],
  ["The ДТС-1 card's subtitle with the Board's decision", "c36: the form's boxes and their values; the act under the «?»",
    /sub=\{<>\{say\(DECLARATION_UI\.dts1Sub\)/],
  ["The open list of a conformity list's rows («Позиция полностью»)", "c53, c63, c107: one line «Нужен по перечню» with the rows under its «?», and «Товар не относится к этой продукции»",
    /theWholeRow|Позиция полностью/],
  ["The customs card's paragraphs on who sees the file and when", "c71: one status line, the why under its «?»",
    /customsSeesThisFileBefore2|\bcustomsSeesThisFile\b/],
  ["The subtitles under «Запросы на доступ» and «Должностные лица»", "c91: the heading and the list say it",
    /theOfficersAtYourPost|fromLinksYourColleaguesSent/],
  ["The subtitle under «Зарегистрируйте компанию»", "c95: removed whole",
    /yourCompanySPapersCome|Следующий шаг — однократная/],
  ["Sources abroad for due diligence and screening (GLEIF, VIES, RDAP, DNS, Wikidata, the EU, OFAC, UK and US lists) and the public ledger's connection", "c10: only Russia's and the EAEU's sources; «Остальное удалить из кода»",
    /\bpepCheck\b|\bregistryCheck\b|\bownershipCheck\b|\bvatCheck\b|GLEIF_BASE|VIES_BASE|RDAP_BASE|WIKIDATA_SPARQL|DOH_BASE|api\.gleif\.org|\bparse(?:EU|OFAC|UK|US)\b|\busListsOnly\b|\bUS_LIST\b|Due diligence sources \(GLEIF|id: "anchoring"/],
  ["A company's name inside a button's label (\u00abСдать перевозчику Baltic Gateway…\u00bb)", "c103: the button holds the act alone, the company is the line above the buttons",
    /kind: "\w+"[^\n]*label: (?:label|inLang)\((?:words\.tx, )?msg\("[^"]+", \{[^\n]*(?:partyLabel\(|\.short\b|\{ org: no\.)/],
  ["Value checks the public site said Sila makes: prices of homogeneous goods, the exporter's export declaration", "c5, c26: Sila compares no value with outside prices or with the export declaration; the site says nothing of it",
    /import prices for similar goods|цен импорта однородных товаров|against the exporter's own export declaration|Стоимость против экспортной декларации/],
  ["A public distributed ledger in the public site's pages and the legal texts", "c28: the public chain is off; the file shows «Записи не изменялись · проверено <дата>»",
    /anchored to a public distributed ledger|Anchored to a public distributed ledger|public distributed ledger network|закреплени\S* (?:его )?отпечатков в публичном|Закрепление в публичном распределенном реестре|В распределенный реестр попадают только отпечатки/],
  ["«Поиск таможней» on the security page", "c109: customs works with the files and documents it has",
    /Looked up by customs|"Поиск таможней"/],
  ["The step history's «Шаги, выполненные при незакрытых пунктах»", "c25, c56: «Сделано до закрытия всех проверок», «Не было закрыто: …»",
    /Шаги, выполненные при незакрытых пунктах|Шаг выполнен при незакрытых пунктах|Steps taken with something still open|Went ahead with this still open/],
  ["A document named by its code in the audit log («Выдан: EBL»)", "c7: the log names the document by the library's name",
    /Выдан: \{type\}|"Issued \{type\} /],
];
const found = [];
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n").filter(Boolean);
for (const rel of files) {
  if (rel === SELF || !PRODUCT.test(rel) || !EXT.test(rel) || /package-lock\.json$|^server\/drizzle\//.test(rel) || !fs.existsSync(path.join(root, rel))) continue;
  fs.readFileSync(path.join(root, rel), "utf8").split("\n").forEach((line, i) => {
    for (const [what, why, re] of LOCKED) if (re.test(line)) found.push(`${rel}:${i + 1}: ${what} (${why}): ${line.trim().slice(0, 120)}`);
  });
}
if (found.length) {
  console.log(`${found.length} line(s) bring back what the owner took out of the screens (docs/build/SCREENS-LOCK.md):`);
  for (const f of found.slice(0, 60)) console.log(`  ${f}`);
  if (found.length > 60) console.log(`  … and ${found.length - 60} more`);
  process.exit(1);
}
console.log("screens ok");
