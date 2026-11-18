# 0010 · eBLs move between platforms over DCSA PINT 3.0, checked against DCSA's own schemas

**Context.** An importer's eBL is usually issued on the carrier's platform (CargoX, WAVE, essDOCS, IQAX and others),
and a bank or buyer may hold it on yet another. Sila can't ask every party to move to Sila first: it has to receive an
eBL from any platform, hand one on to any platform, and never let one title exist in two places. DCSA's Platform
Interoperability standard (PINT 3.0, with the Issuance and Surrender APIs 3.0.2) is the common protocol the
platforms have agreed on.

**Decision.**
- DCSA's published OpenAPI files (Apache 2.0) are vendored in `server/src/dcsa/spec/` and compiled once with Ajv;
  whatever Sila sends or accepts is checked against them, not against a copy of our own.
- A bill issued in Sila becomes a DCSA transport document only from what the bill and the companies' records hold;
  what DCSA requires and isn't there comes back as a list of what's missing for the holder, never a guess. It is
  frozen the first time the eBL leaves Sila (its checksum is kept on the eBL); an eBL that came in keeps the document
  and chain it came with.
- Receiving (`/api/dcsa/v3/…`, each platform with its own key): the envelope against the schema, the manifest and
  every transfer-chain entry against the keys registered for the platform that signed it, the checksums linking the
  chain to itself and to the document, the carrier's issuance manifest when the carrier's key is known. The recipient
  is a verified trading company on Sila by Sila's code. Answers are signed with Sila's key and follow the spec's codes:
  RECE, DUPE for the same envelope again, BSIG and BENV refusals, MDOC and INCD while documents are missing or wrong,
  and DISE when the envelope contradicts what Sila knows (an eBL Sila holds, or a chain that skips Sila's own last
  transfer of it). Documents are stored as their bytes say they are, not as the sender labels them.
- Sending: the holder checks the party with the other platform first (receiver validation), signs, and the eBL is
  "on its way" until the other platform's signed answer. A worker sends the envelope built once and kept, so a retry
  sends the same bytes and a platform that already took it answers DUPE. Without a signed answer Sila decides
  nothing: the eBL stays on its way (frozen for its holder) and the attempt is retried, then left for Sila to resolve.
- Sila's own signatures are JWS (RS256 by default), the key named by its JWK thumbprint; the key comes from
  `DCSA_SIGNING_KEY` today and from the HSM behind the same interface in production. Interop is off until Sila is
  given its platform code by DCSA (`DCSA_PLATFORM`); until then Sila's parties are named under the mutually defined
  code list (`ZZZ`, `SILA`).
- Other platforms are onboarded by hand with `npm run dcsa` (their keys, the key they call Sila with, the credential
  Sila calls them with, sealed with the app secret); credentials pass through owner-only files, never the terminal.
- Surrender and paper originals belong to the carrier, never to Sila. An eBL from another platform is surrendered to
  its carrier there over PINT (`SURRENDER_FOR_DELIVERY` to the carrier as its platform named it in the chain's
  `ISSUE`); a refusal comes back as `SREJ` and the eBL is the holder's again.
- A carrier connected to Sila directly issues into Sila over DCSA's Issuance API: the request is checked at once (the
  schema, the carrier's signature on its issuance manifest, the checksums, a transport document reference used once),
  the eBL is issued to the company the carrier names by Sila's code, and the carrier is told ISSU, BREQ or REFU.
  Surrenders and switches to paper go back to that carrier over DCSA's Surrender API; Sila records its one answer
  (SURR or SREJ). Sent on to another platform, such an eBL carries the carrier's own issuance manifest.

**Costs.** Onboarding is a business process per platform and per carrier (key exchange, credentials, DCSA's platform
code). A Control Tracking Registry is not used yet; DUPE and DISE rest on what Sila itself has seen. Issuing to a party
on another platform (issue here, then transfer) is refused with REFU for now.
