import { describe, expect, it } from "vitest";
import { accountLineCard, eblAccountCard } from "@core/party-cards";

// A link's party asked to work from an account (party-cards.ts): registering before the eBL reaches it, and working
// from an account instead of a link. A bank's account is opened by Sila's team; any other company registers itself.

const s = { id: "SH-1", exporter: "ningbo", importer: "gorizont", mode: "sea", billKind: "ebl", checklist: [] } as never;
const bank = { id: "sino", kind: "bank" } as never, company = { id: "tpartner", kind: "broker" } as never;

describe("a link's party and its account", () => {
  it("registers for the eBL itself, or as a bank gets in touch with Sila's team", () => {
    expect(eblAccountCard(s)).toBeUndefined();
    expect(eblAccountCard(s, bank)).toMatchObject({ data: { bank: true }, title: { en: "An account for the electronic bill of lading" } });
    expect(eblAccountCard(s, bank)?.after?.en).toBe(". Send your documents meanwhile.");
    expect(eblAccountCard(s, company)).toMatchObject({ data: { bank: false }, title: { en: "Register for the electronic bill of lading" }, after: undefined });
    expect(eblAccountCard(s, company)?.line.en).toMatch(/^This shipment's transport document is an electronic bill of lading \(eBL\)/);
  });

  it("works from an account, optional, a bank's opened by Sila's team", () => {
    expect(accountLineCard()).toBeUndefined();
    expect(accountLineCard(bank)).toMatchObject({ data: { bank: true }, title: { en: "Work from an account" } });
    expect(accountLineCard(company)).toMatchObject({ data: { bank: false }, title: { en: "Work from an account (optional)" } });
  });
});
