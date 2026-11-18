# 19 · UI/UX audit: every screen, every seat

Written 2 October 2026. The question: is the platform, screen by screen, something a trader, a broker or an officer can use without being told how, in English and Arabic, on a laptop and on a phone?

## 1. How it was done

| | |
|---|---|
| **Seats** | 9: importer (admin and team member), licensed broker and clerk, head of post and all-posts officer, Sila admin, the request links (supplier, shipping agent, forwarder, bank), the public site |
| **Pages** | A crawler followed every link each seat can reach and opened every tab: 214 views per variant |
| **Variants** | Desktop 1440 × 900 and phone 390 × 844, each in English and Arabic: 856 page views |
| **Buttons** | Every distinct button on every view was clicked on desktop (280) and phone (281); 35 distinct dialogs and drawers opened, each checked for focus, Escape, size and content |
| **Automated checks** | Sideways scrolling, content off screen, clipped or truncated text, overlapping text, text under 11 px, contrast (WCAG AA), tap targets under 24 px, names for buttons and links, labels for fields, headings, duplicate ids, banned styles (capitals, letter-spacing, italics, serif), untranslated text, unmirrored icons in Arabic, console errors |
| **By eye** | About 110 screens and 40 dialogs reviewed one by one: the next step, the wording, the hierarchy, what each person is asked to do |

## 2. What was wrong, and what changed

### Wrong or misleading information

These told someone something untrue or sent them the wrong way. All fixed.

| # | Where | What was wrong | Now |
|---|---|---|---|
| 1 | Checks tab; customs signals | "All passed" and "The checks pass" while five of six checks were waiting for documents | "1 passed · 5 waiting for documents"; customs reads "No signals so far. 5 of the 6 checks are waiting for documents" |
| 2 | LED file (KUCAS) | "Your turn: the certificate of conformity" before the exporter's inspection report it is applied for with; the home badge counted it | The certificate waits for the report: the next step is "Waiting on Ningbo … Then you apply for the certificate with their report", and the document sits under Later, "after Ningbo's technical inspection report" |
| 3 | Supplier's request link | Ningbo was "asked for 4 documents" and never saw the inspection report it owes (added to the checklist after the request went out) | The link shows everything the party owes on the file; the Requests card lists what each party still owes |
| 4 | Broker, new file for a client | Import licence, CR, KCCI signatures and broker appointment labelled "Your supplier"; "Made in China" before any supplier was chosen | "Your client"; "Where the goods are made" until the supplier is picked |
| 5 | Every file with regulated goods | "Goods: Electrical goods, tyres, toys, building materials" on a lamp file and a refrigerator file | "Regulated products (KUCAS)"; the examples stay in the picker |
| 6 | Refrigerator file SF-26-0377 | The file said UAE origin (so a GCC certificate of origin, which is duty-free) while the invoice lines said Türkiye and 5% duty was charged; the declaration sheet's country of origin read UAE | "Made in" is now separate from "shipped from": Turkish goods re-exported from Jebel Ali. Certificate, duty and declaration agree. The UAE flag still shows on the route |
| 7 | Home and desk badges | Importer: badge 1, "Needs you" 2. Broker: the badge counted stages, not steps | Both badges count the "Needs you" list |
| 8 | Admin overview | "8 open files, 9 shared with customs"; a chart of 14–52 files a day (hard-coded) on a platform holding 10 files | Shared counts open files; the chart counts documents actually received per day |
| 9 | Document rules (admin, post settings, document sheets) | Internal research citations in the product: "(note 13 §6.3)" | Removed from 12 rule sources |
| 10 | Company papers | "Upload renewed" went straight to signing, without the renewed document | Choose the file (or the example), then sign |
| 11 | Post settings | "Sign the rules for this post" as the main action after the head had signed the same 26 rules | "Sign again" as a secondary action until something new needs signing |

### Usability and accessibility

| # | Where | What was wrong | Now |
|---|---|---|---|
| 12 | All 35 dialogs and drawers | Focus stayed behind the dialog and Tab escaped to the page; the document viewer ignored Escape; titles weren't announced; the close button said "Close" in Arabic | One focus behaviour for every dialog, the signing drawer, the document viewer and the phone menu; titles announced; close in the reader's language |
| 13 | Phone menu, every page | The closed drawer was still reachable by keyboard; the menu and close buttons were 20 × 20 px | Out of reach while closed, Escape closes it, 40 px buttons |
| 14 | Notifications and account menus | Didn't close on Escape | Close on Escape |
| 15 | Remove a team member; start a file again; start over | The browser's own confirm box | An in-app confirmation in the reader's language |
| 16 | Forms | 9 fields and 2 icon-only buttons had no name a screen reader could read | Named |
| 17 | Back links ("All shipments", "Client files"), document names, "What happens", fingerprints | 17–20 px tall on a phone | 28–36 px to tap, same layout. Small targets on phones fell from 672 to under 300; what's left are text buttons inside rows, spaced enough to pass |
| 18 | Arrival lists (importer home, broker desk) | Badges squeezed titles to "LED lamps …" and "Turmeric and drie…" on phones and in the desk's side column | In a narrow list the stage moves under the text |
| 19 | Declaration sheet on a phone | The five stages scrolled sideways and were cut off ("Filed in MicroClea…") | A list down the page |
| 20 | Goods and duty, before the invoice | One sentence in an empty card | "Waiting for the supplier's invoice", with who sends it and when |
| 21 | File messages on a laptop | The message box sat below the fold | Fits the screen |
| 22 | "File not found" screens | No way back | A button back |
| 23 | Customs signal levels | Three vocabularies: High / Medium on the file, "Look closely" / "Worth a check" on lists, "Nothing found" | One set everywhere; "No signals" |
| 24 | Arabic | "CFR Shuwaikh", "320 bags", "140 pcs" in English | Kuwaiti places and units in Arabic. The declaration sheet keeps values exactly as on the invoice, since they are copied into MicroClear |
| 25 | Desktop copy | "Tap one…", "Tap a document…" | Removed |

### Polish

| # | What | Now |
|---|---|---|
| 26 | "1 files", "1 open files", "Used on 1 files" | Singular |
| 27 | Partner row "· Kuwait" with no role for a shipping agent | "Shipping agent · Kuwait" |
| 28 | The signing drawer showed "acct demo" | Removed |
| 29 | History card: "…to walk through it again" | Removed the demo phrasing |
| 30 | "Kuwait's rules for regulated products (kucas)" | Acronyms keep their capitals |

## 3. Decisions

| # | Finding | Decision |
|---|---|---|
| D1 | **Contrast.** The light grey text (#8A9BB5) is 2.5–2.8:1 on the page; the minimum for text is 4.5:1. It carries counts, dates, e-mails, document numbers, descriptions and the menu section titles: over 1,000 hits per variant. The amber status text on its tint is 3.5–3.9:1 and the green 4.2:1 | Proposed: light grey #5E6F89 (5.0:1 on cards, 4.6:1 on grey panels), muted #475A78 (6.9:1), amber #8A5609 (5.3:1 on its tint), green #156B5A (5.5:1). Shown side by side; waiting for approval, since it is a theme change |
| D2 | **Demo controls in the product.** "Start this file again" (History tab, declaration sheet) and "Start over" (account menu). History says "Nothing can be changed or removed without it showing" next to a button that resets it | Moved to the admin menu: **Start over** lists every starting file with "Start again", plus "Start every file again". Gone from the History tab, the declaration sheet and the account menu |
| D3 | **Two tab styles.** Underlined tabs for sections (a file, customs pages) and grey segmented filters for lists (shipments, documents, admin lists) | Unified: every tab row is underlined, with its count beside the label; list filters sit under the search |
| D4 | **Long pages on a phone.** File overview about 3.5 screens (the step-by-step guide), declaration sheet 3.5, filing package 14–16 (it is the printed PDF) | No change: completed steps stay open |
| D5 | **Explainer boxes.** "How it works" (partners and broker) and "What people can do" (team) | Kept for now |
| D6 | **Small text on phones.** Counts and dates at 11.5 px (about 1,200 hits) | Raised to 12 px across the platform. The public site and the printed filing package keep their own sizes |

## 4. Checked and clean

- **No sideways scrolling** on any of the 428 phone views.
- **No console errors** or failed requests across the 856 views and 561 button clicks.
- **No banned styles:** no all-caps, letter-spacing, italics or serif type anywhere.
- **Arabic.** Every arrow and chevron is mirrored. No Arabic text appears in English mode, apart from the brand mark in the footer. Text left in English is limited to the "Sila" wordmark, foreign place names and data.
- **No markup defects:** no duplicate ids, images without alt text, or broken values ("undefined", "NaN").
- **False positives.** The overlaps flagged on the public FAQ are closed answers measured under their questions.

## 5. What works and should stay

- **One guide per file.** "Next step" says who acts, what and by when, and the steps underneath show the whole import. It is the strongest part of the product.
- **Documents grouped by action:** your turn, waiting on others, later, done. This answers "what do I do" without reading.
- **The customs workspace:** an overview first, sub-tabs for the rest, one row per file with its signal.
- **Request links.** The supplier, agent and bank pages are short, single-purpose and work on a phone.
- **Layout mirrors correctly in Arabic** across all 428 Arabic views.
