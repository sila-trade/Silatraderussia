// SilaAnchor's interface, as plain JSON ABI (contracts/contracts/SilaAnchor.sol): what the anchoring service sends and
// what any verifier reads. A test in contracts/ checks it against the compiled contract.

export const SILA_ANCHOR_ABI = [
  { type: "function", name: "anchor", stateMutability: "nonpayable", inputs: [{ name: "batch", type: "uint64" }, { name: "root", type: "bytes32" }, { name: "prevRoot", type: "bytes32" }, { name: "firstSeq", type: "uint64" }, { name: "lastSeq", type: "uint64" }, { name: "size", type: "uint32" }], outputs: [] },
  { type: "function", name: "lastBatch", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint64" }] },
  { type: "function", name: "lastRoot", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "bytes32" }] },
  { type: "function", name: "batchRoot", stateMutability: "view", inputs: [{ name: "batch", type: "uint64" }], outputs: [{ name: "root", type: "bytes32" }] },
  { type: "function", name: "isIssued", stateMutability: "view", inputs: [{ name: "document", type: "bytes32" }], outputs: [{ name: "", type: "bool" }] },
  { type: "function", name: "isRevoked", stateMutability: "view", inputs: [{ name: "document", type: "bytes32" }], outputs: [{ name: "", type: "bool" }] },
  { type: "function", name: "documentIssued", stateMutability: "view", inputs: [{ name: "root", type: "bytes32" }], outputs: [{ name: "blockNumber", type: "uint256" }] },
  { type: "event", name: "BatchAnchored", anonymous: false, inputs: [{ name: "batch", type: "uint64", indexed: true }, { name: "root", type: "bytes32", indexed: true }, { name: "prevRoot", type: "bytes32", indexed: false }, { name: "firstSeq", type: "uint64", indexed: false }, { name: "lastSeq", type: "uint64", indexed: false }, { name: "size", type: "uint32", indexed: false }] },
] as const;
