# Sila's API

Your own systems use Sila through an API key. A key acts as you, in the company seat you made it in, by the same rules
as the screens. It needs no sign-in while it lasts. What you sign stays in Sila: a key never signs (docs/adr/0027).

Base address: the Sila you sign in to (for the hosted one, `https://test.sila.example`).

## 1. Get a key

1. Sign in to Sila and choose the company seat the key is for (one key per seat; each party you test is its own seat).
2. Open **Account → API keys → Create a key**.
3. Name it, choose **Read and act** (or **Read only**), and how long it works: 90 days or one year.
4. Sign in again when asked. Back on the account page, Sila shows the key once: copy it then. Sila keeps only its hash.

A person has up to ten keys at once. A key stops when it is revoked (the bin icon beside it), when it runs out, or when
its person leaves the company.

## 2. Send it on every request

```
Authorization: Bearer sila_…
```

No cookie, no CSRF header. Without a key (or a sign-in, or a request link) the API answers `401 signed_out`, apart from
public look-ups such as `GET /api/health` and the tariff.

## 3. Endpoints

| Method and path | What it does |
| --- | --- |
| `GET /api/state` | Everything the seat sees: its files, documents, parties, requests, messages. `?files=SF-26-01033,…` adds older files; `?history=1` all of them. |
| `GET /api/events` | Server-sent events. `event: changed` means something the seat sees changed: read `/api/state` again. |
| `GET /api/commands` | Every command the seat may send: its arguments as JSON Schema, whether it takes a signature in Sila (`signed`), and which desks may send it. |
| `POST /api/commands/<name>` | Run a command. Body `{ "args": [ … ], "key": "<idempotency key>" }`. Answer `{ result, changed, replay }`. |
| `POST /api/blobs` | Upload a file: the raw bytes as the body, `Content-Type: application/pdf` (or `image/png`, `image/jpeg`, `image/tiff`, `image/webp`). Answer `{ sha256, size, mime }`. 25 MB at most. |
| `POST /api/blobs/pages` | Join 2–30 uploaded photos into one PDF: `{ "pages": [sha256, …] }`. |
| `GET /api/blobs/<sha256>` | Download a file the seat may see. |
| `POST /api/reader/read` | Autofill: what Sila reads from a file you uploaded, for its form. `{ "sha256": "…", "type": "INV" }`. Each field comes with its confidence; you confirm or correct it before submitting. |
| `GET /api/bank-sets/<id>/pdf` | A bank document set as one PDF. |
| `GET /api/files/<id>/package` | The broker's filing package as one PDF. |
| `GET /api/ref/tariff?q=milk` · `GET /api/ref/tariff/<code>` | The ТН ВЭД ЕАЭС tariff's lines. |

## 4. Commands

- **Arguments.** `args` is the command's argument list, in order, as `GET /api/commands` describes it. An argument
  left out in the middle is `null`.
- **Idempotency.** `key` (8–100 characters) names one intended act. Sending the same key again replays the first answer
  (`replay: true`) instead of acting twice, so a script can retry safely. Use a new key for each new act.
- **Uploaded files.** A command that carries a file names it by the `sha256` your upload returned, with the same key's
  person as uploader: `{ "name": "invoice.pdf", "size": 48211, "sha256": "…", "mime": "application/pdf" }`.

## 5. Acts you sign in Sila

Commands marked `signed: true` in the catalogue are binding acts: the person signs them in Sila, never through a key
(`403 sign_in_sila`). They are submitting and adding documents (`submitDocument`, `addDocument`), company papers
(`addPaper`, `renewPaper`, `giveKyb`), appointing a broker (`appointBroker`), approving a declaration
(`approveDeclaration`), a bank's acts (`presentBankSet`, `presentAsTheyAre`, `recordBankAct`, `answerAmendment`,
`answerWaiver`, `declineCredit`, and a credit's cancellation sent and recorded: `sendCreditCancel`,
`recordCreditCancel`), the beneficiary's answer to that cancellation (`answerCreditCancel`), releasing goods
(`releaseGoods`) and approving a post's rules (`approvePostRules`).

A run through the API does everything around them (opening the file, naming and inviting parties, asking for and
passing on documents, uploads and Autofill, messages, reading state); at each signed act, its person signs it in Sila,
and the run carries on from the state that follows.

## 6. Parties without an account

A supplier, shipping line, forwarder or bank without a Sila account acts through the request link Sila sent it: header
`x-sila-link: <token from the link>` in place of a key. Its signed acts are signed on the link page, with the code Sila
e-mails to the company.

## 7. Errors

Every error is JSON: `{ "error": "<code>", "message": "…" }`.

| Status | Code | Meaning |
| --- | --- | --- |
| 401 | `signed_out`, `key_not_valid` | No key, or a key that is revoked, run out or unknown. |
| 403 | `read_only_key` | A read-only key sent a write. |
| 403 | `seat_gone` | The key's person left the company or the account is closed. |
| 403 | `sign_in_sila` | A signed act: its person signs it in Sila. |
| 404 | `unknown_command` | No such command. |
| 403 | `not_for_this_workspace` | The seat's desk doesn't send this command (a customs command from a broker's key). |
| 409 | `refused` | The rules refused the act now. `refused` names the rule, `reason` says why in English and Russian. |
| 422 | `invalid`, `invalid_arguments` | The body or the arguments don't fit the command's schema; the message says which. |
| 429 | `too_many_attempts` | A limit: 600 commands a minute per person, 600 state reads per 5 minutes, 120 uploads and 60 Autofill reads an hour. |

## 8. Example

```sh
KEY=sila_…   BASE=https://test.sila.example
curl -s -H "Authorization: Bearer $KEY" $BASE/api/state | jq '.state.shipments[].id'
curl -s -H "Authorization: Bearer $KEY" $BASE/api/commands | jq '.commands[] | select(.name=="sendMessage")'
curl -s -X POST -H "Authorization: Bearer $KEY" -H "Content-Type: application/pdf" --data-binary @invoice.pdf $BASE/api/blobs
curl -s -X POST -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"args":["<company id>",{"en":"Invoice is in","ar":"الفاتورة مرفوعة"},"SF-26-01040"],"key":"run-0001-msg-1"}' \
  $BASE/api/commands/sendMessage
```
