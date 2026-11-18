import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { toEventSelector, toFunctionSelector, type AbiEvent, type AbiFunction } from "viem";
import { SILA_ANCHOR_ABI } from "../../web/src/lib/ledger/abi.ts";
import { BATCH_ANCHORED, SELECTORS } from "../../web/src/lib/ledger/chain.ts";
import { SILA_DOCUMENTS_ABI, SILA_TITLES_ABI } from "../../server/src/chain/abi.ts";

// The ABI the server anchors with and the verifier reads (web/src/lib/ledger/abi.ts) must be the compiled contract's.

type Param = { type: string; indexed?: boolean; components?: Param[] };
type Item = { type: string; name?: string; stateMutability?: string; inputs?: Param[]; outputs?: Param[] };
// tuples spelled out, so a struct's fields count too
const ty = (p: Param): string => (p.components ? `(${p.components.map(ty).join(",")})${p.type.slice(5)}` : p.type);
const full = (x: Item) => `${x.type} ${x.name}(${(x.inputs ?? []).map((i) => `${ty(i)}${i.indexed ? " indexed" : ""}`).join(",")})${x.stateMutability ? ` ${x.stateMutability}` : ""} -> (${(x.outputs ?? []).map(ty).join(",")})`;
const sig = (x: Item) => `${x.type} ${x.name}(${(x.inputs ?? []).map((i) => `${i.type}${i.indexed ? " indexed" : ""}`).join(",")})${x.stateMutability ? ` ${x.stateMutability}` : ""} -> (${(x.outputs ?? []).map((o) => o.type).join(",")})`;

describe("the shared SilaAnchor ABI", () => {
  it("is the compiled contract's, for every function and event it names", () => {
    const art = JSON.parse(readFileSync(new URL("../artifacts/contracts/SilaAnchor.sol/SilaAnchor.json", import.meta.url), "utf8")) as { abi: Item[] };
    const compiled = new Map(art.abi.filter((x) => x.name).map((x) => [`${x.type}:${x.name}`, sig(x)]));
    for (const x of SILA_ANCHOR_ABI as readonly Item[]) assert.equal(sig(x), compiled.get(`${x.type}:${x.name}`), `${x.type} ${x.name}`);
  });
  it("gives the verifier's raw selectors and event topic", () => {
    const art = JSON.parse(readFileSync(new URL("../artifacts/contracts/SilaAnchor.sol/SilaAnchor.json", import.meta.url), "utf8")) as { abi: (AbiFunction | AbiEvent)[] };
    for (const [name, sel] of Object.entries(SELECTORS)) assert.equal(toFunctionSelector(art.abi.find((x) => x.type === "function" && x.name === name) as AbiFunction), sel, name);
    assert.equal(toEventSelector(art.abi.find((x) => x.type === "event" && x.name === "BatchAnchored") as AbiEvent), BATCH_ANCHORED);
  });
});

describe("the server's SilaDocuments and SilaTitles ABIs", () => {
  for (const [name, abi] of [["SilaDocuments", SILA_DOCUMENTS_ABI], ["SilaTitles", SILA_TITLES_ABI]] as const) {
    it(`are ${name}'s, compiled, for every function, event and error they name`, () => {
      const art = JSON.parse(readFileSync(new URL(`../artifacts/contracts/${name}.sol/${name}.json`, import.meta.url), "utf8")) as { abi: Item[] };
      const compiled = new Map(art.abi.filter((x) => x.name).map((x) => [`${x.type}:${x.name}`, full(x)]));
      for (const x of abi as readonly Item[]) assert.equal(full(x), compiled.get(`${x.type}:${x.name}`), `${name} ${x.type} ${x.name}`);
    });
  }
});
